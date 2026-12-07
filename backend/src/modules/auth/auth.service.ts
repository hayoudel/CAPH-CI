import { BadRequestException, ForbiddenException, HttpException, HttpStatus, Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { Role, User } from "@prisma/client";
import bcrypt from "bcrypt";
import { createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { permissionsDe, validationsDe } from "../../common/constants/permissions";
import { LIBELLES_ROLES, estMembre, estPersonnel } from "../../common/constants/roles";
import { MailService } from "../../mail/mail.service";
import { urlEspaceMembres } from "../../common/utils/urls";
import { PrismaService } from "../../prisma/prisma.service";
import { ActivityLogService } from "../activity-log/activity-log.service";
import {
    COUT_BCRYPT,
    ContexteRequete,
    HASH_FACTICE,
    MESSAGE_IDENTIFIANTS,
    MESSAGE_PERSONNEL_ESPACE_MEMBRES,
    ResultatConnexion,
    SessionOuverte,
    masquerEmail,
    sha256,
} from "./auth.utils";

@Injectable()
export class AuthService {
    private readonly codeMinutes: number;
    private readonly maxTentatives: number;
    private readonly delaiRenvoi: number;
    private readonly refreshDays: number;
    private readonly secretCode: string;

    constructor(
        private readonly prisma: PrismaService,
        private readonly jwt: JwtService,
        private readonly mail: MailService,
        private readonly journal: ActivityLogService,
        private readonly config: ConfigService,
    ) {
        this.codeMinutes = Number(config.get("TWO_FACTOR_CODE_MINUTES") ?? 10);
        this.maxTentatives = Number(config.get("TWO_FACTOR_MAX_TENTATIVES") ?? 5);
        this.delaiRenvoi = Number(config.get("TWO_FACTOR_DELAI_RENVOI_SECONDES") ?? 60);
        this.refreshDays = Number(config.get("REFRESH_TOKEN_DAYS") ?? 7);
        this.secretCode = config.getOrThrow<string>("TWO_FACTOR_SECRET");
    }

    // ─────────────────────────────────────────────
    // Connexion
    // ─────────────────────────────────────────────

    /**
     * Étape 1. Administrateur général : un code à 6 chiffres est envoyé par e-mail.
     * Autres comptes du personnel et membres : la session est ouverte directement.
     */
    async connexion(email: string, motDePasse: string, ctx: ContexteRequete, espaceMembres = false): Promise<ResultatConnexion> {
        const user = await this.prisma.user.findUnique({ where: { email } });
        const motDePasseValide = await bcrypt.compare(motDePasse, user?.motDePasse ?? HASH_FACTICE);
        if (!user || !motDePasseValide) throw new UnauthorizedException(MESSAGE_IDENTIFIANTS);

        if (user.statut === "SUSPENDU") throw new ForbiddenException("Ce compte est suspendu. Contactez l'administrateur.");
        if (user.statut === "INVITE") {
            throw new ForbiddenException("Ce compte n'est pas encore activé. Utilisez le lien reçu par e-mail.");
        }
        // Espace membres : un compte du personnel est refusé avant toute session ou tout code.
        if (espaceMembres && !estMembre(user.role)) throw new ForbiddenException(MESSAGE_PERSONNEL_ESPACE_MEMBRES);

        // Double authentification (code par e-mail) réservée à l'Administrateur général
        if (user.role === Role.ADMINISTRATEUR_GENERAL) {
            const challengeId = await this.envoyerCode(user, ctx);
            return {
                etape: "CODE_REQUIS",
                challengeId,
                emailMasque: masquerEmail(user.email),
                expireDans: this.codeMinutes * 60,
            };
        }

        return { etape: "CONNECTE", session: await this.ouvrirSession(user, ctx) };
    }

    /** Étape 2 : vérification du code reçu par e-mail. */
    async verifierCode(challengeId: string, code: string, ctx: ContexteRequete): Promise<SessionOuverte> {
        const challenge = await this.prisma.twoFactorCode.findUnique({
            where: { id: challengeId },
            include: { user: true },
        });

        if (!challenge || challenge.usedAt || challenge.expiresAt < new Date()) {
            throw new BadRequestException("Ce code a expiré. Veuillez vous reconnecter.");
        }
        if (challenge.tentatives >= this.maxTentatives) {
            await this.prisma.twoFactorCode.update({ where: { id: challenge.id }, data: { usedAt: new Date() } });
            throw new HttpException("Trop de tentatives. Veuillez vous reconnecter.", HttpStatus.TOO_MANY_REQUESTS);
        }

        const attendu = Buffer.from(challenge.codeHash, "hex");
        const recu = Buffer.from(this.hacherCode(challenge.id, code), "hex");
        if (attendu.length !== recu.length || !timingSafeEqual(attendu, recu)) {
            const tentatives = challenge.tentatives + 1;
            await this.prisma.twoFactorCode.update({ where: { id: challenge.id }, data: { tentatives } });
            const restantes = this.maxTentatives - tentatives;
            throw new BadRequestException(
                restantes > 0
                    ? `Code incorrect. Il vous reste ${restantes} tentative${restantes > 1 ? "s" : ""}.`
                    : "Code incorrect. Veuillez vous reconnecter.",
            );
        }

        // Consommation atomique : un code ne peut ouvrir qu'une seule session.
        const { count } = await this.prisma.twoFactorCode.updateMany({
            where: { id: challenge.id, usedAt: null },
            data: { usedAt: new Date() },
        });
        if (count !== 1) throw new BadRequestException("Ce code a déjà été utilisé. Veuillez vous reconnecter.");

        if (challenge.user.statut !== "ACTIF") throw new ForbiddenException("Compte inactif.");
        return this.ouvrirSession(challenge.user, ctx);
    }

    /** Renvoie un nouveau code (l'ancien est invalidé). */
    async renvoyerCode(challengeId: string, ctx: ContexteRequete) {
        const challenge = await this.prisma.twoFactorCode.findUnique({
            where: { id: challengeId },
            include: { user: true },
        });
        if (!challenge || challenge.usedAt || challenge.expiresAt < new Date()) {
            throw new BadRequestException("Cette demande a expiré. Veuillez vous reconnecter.");
        }

        const ecoule = (Date.now() - challenge.createdAt.getTime()) / 1000;
        if (ecoule < this.delaiRenvoi) {
            const attente = Math.ceil(this.delaiRenvoi - ecoule);
            throw new HttpException(`Patientez ${attente} seconde${attente > 1 ? "s" : ""} avant de demander un nouveau code.`, HttpStatus.TOO_MANY_REQUESTS);
        }

        const nouveauId = await this.envoyerCode(challenge.user, ctx);
        return {
            etape: "CODE_REQUIS" as const,
            challengeId: nouveauId,
            emailMasque: masquerEmail(challenge.user.email),
            expireDans: this.codeMinutes * 60,
        };
    }

    // ─────────────────────────────────────────────
    // Sessions (refresh token en cookie httpOnly, rotation à chaque usage)
    // ─────────────────────────────────────────────

    async rafraichir(refreshToken: string | undefined, ctx: ContexteRequete): Promise<SessionOuverte> {
        if (!refreshToken) throw new UnauthorizedException("Session expirée. Veuillez vous reconnecter.");

        const session = await this.prisma.session.findUnique({
            where: { refreshTokenHash: sha256(refreshToken) },
            include: { user: true },
        });
        if (!session) throw new UnauthorizedException("Session expirée. Veuillez vous reconnecter.");

        // Jeton déjà utilisé : possible vol → on ferme toutes les sessions du compte.
        if (session.revokedAt) {
            await this.prisma.session.updateMany({
                where: { userId: session.userId, revokedAt: null },
                data: { revokedAt: new Date() },
            });
            throw new UnauthorizedException("Session invalide. Veuillez vous reconnecter.");
        }
        if (session.expiresAt < new Date() || session.user.statut !== "ACTIF") {
            throw new UnauthorizedException("Session expirée. Veuillez vous reconnecter.");
        }

        await this.prisma.session.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
        return this.ouvrirSession(session.user, ctx, false);
    }

    async deconnexion(refreshToken: string | undefined, userId?: number, nomComplet?: string) {
        if (refreshToken) {
            await this.prisma.session.updateMany({
                where: { refreshTokenHash: sha256(refreshToken), revokedAt: null },
                data: { revokedAt: new Date() },
            });
        }
        if (userId) {
            await this.journal.enregistrer({
                userId,
                utilisateurNom: nomComplet ?? "",
                module: "Authentification",
                action: "Déconnexion",
            });
        }
    }

    // ─────────────────────────────────────────────
    // Mot de passe
    // ─────────────────────────────────────────────

    /** Réponse identique que l'e-mail existe ou non. */
    async motDePasseOublie(email: string): Promise<void> {
        const user = await this.prisma.user.findUnique({ where: { email } });
        if (!user || user.statut === "SUSPENDU") return;

        const token = randomBytes(32).toString("hex");
        await this.prisma.$transaction([
            this.prisma.passwordResetToken.updateMany({
                where: { userId: user.id, usedAt: null },
                data: { usedAt: new Date() },
            }),
            this.prisma.passwordResetToken.create({
                data: { userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + 60 * 60 * 1000) },
            }),
        ]);

        const base = estPersonnel(user.role) ? this.config.get<string>("BACKOFFICE_URL") : urlEspaceMembres(this.config);
        const lien = `${base}/reinitialiser-mot-de-passe?token=${token}`;

        await this.mail.notifier({
            to: user.email,
            subject: "Réinitialisation de votre mot de passe CAPH-CI",
            contenu: {
                apercu: "Choisissez un nouveau mot de passe (lien valable 1 heure).",
                titre: "Réinitialisez votre mot de passe",
                salutation: `Bonjour ${user.prenoms},`,
                paragraphes: [
                    "Vous avez demandé à changer le mot de passe de votre compte CAPH-CI. Cliquez sur le bouton ci-dessous pour en choisir un nouveau.",
                ],
                bouton: { libelle: "Choisir un nouveau mot de passe", url: lien },
                note: "Ce lien est valable 1 heure. Si vous n'êtes pas à l'origine de cette demande, ignorez ce message : votre mot de passe reste inchangé.",
            },
        });
    }

    async reinitialiserMotDePasse(token: string, nouveauMotDePasse: string): Promise<void> {
        const jeton = await this.prisma.passwordResetToken.findUnique({
            where: { tokenHash: sha256(token) },
            include: { user: true },
        });
        if (!jeton || jeton.usedAt || jeton.expiresAt < new Date()) {
            throw new BadRequestException("Ce lien n'est plus valable. Faites une nouvelle demande.");
        }

        const hash = await bcrypt.hash(nouveauMotDePasse, COUT_BCRYPT);
        await this.prisma.$transaction([
            this.prisma.passwordResetToken.update({ where: { id: jeton.id }, data: { usedAt: new Date() } }),
            // Un compte invité devient actif en choisissant son mot de passe.
            this.prisma.user.update({
                where: { id: jeton.userId },
                data: { motDePasse: hash, statut: jeton.user.statut === "INVITE" ? "ACTIF" : jeton.user.statut },
            }),
            this.prisma.session.updateMany({
                where: { userId: jeton.userId, revokedAt: null },
                data: { revokedAt: new Date() },
            }),
        ]);

        await this.journal.enregistrer({
            userId: jeton.userId,
            utilisateurNom: `${jeton.user.prenoms} ${jeton.user.nom}`,
            module: "Authentification",
            action: "Réinitialisation du mot de passe",
        });
        // Une invitation acceptée active le compte : pas d'alerte « mot de passe modifié » dans ce cas.
        if (jeton.user.statut !== "INVITE") await this.confirmerChangementMotDePasse(jeton.user);
    }

    async changerMotDePasse(userId: number, actuel: string, nouveau: string): Promise<void> {
        const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
        if (!(await bcrypt.compare(actuel, user.motDePasse))) {
            throw new BadRequestException("Le mot de passe actuel est incorrect.");
        }
        await this.prisma.user.update({
            where: { id: userId },
            data: { motDePasse: await bcrypt.hash(nouveau, COUT_BCRYPT) },
        });
        await this.journal.enregistrer({
            userId,
            utilisateurNom: `${user.prenoms} ${user.nom}`,
            module: "Authentification",
            action: "Changement du mot de passe",
        });
        await this.confirmerChangementMotDePasse(user);
    }

    /** Alerte de sécurité : si la personne n'est pas à l'origine du changement, elle le sait tout de suite. */
    private async confirmerChangementMotDePasse(user: Pick<User, "email" | "prenoms" | "role">) {
        const base = estPersonnel(user.role) ? this.config.get<string>("BACKOFFICE_URL") : urlEspaceMembres(this.config);
        await this.mail.notifier({
            to: user.email,
            subject: "Votre mot de passe CAPH-CI a été modifié",
            contenu: {
                apercu: "Le mot de passe de votre compte CAPH-CI vient d'être modifié.",
                titre: "Mot de passe modifié",
                salutation: `Bonjour ${user.prenoms},`,
                paragraphes: [
                    "Le mot de passe de votre compte CAPH-CI vient d'être modifié. Toutes vos autres sessions ont été fermées.",
                    "Si vous êtes à l'origine de ce changement, vous n'avez rien à faire.",
                ],
                encadre: {
                    ton: "alerte",
                    titre: "Ce n'est pas vous ?",
                    texte: "Réinitialisez immédiatement votre mot de passe avec « Mot de passe oublié », puis prévenez la CAPH-CI.",
                },
                details: [["Compte", user.email]],
                bouton: { libelle: "Réinitialiser mon mot de passe", url: `${base}/mot-de-passe-oublie` },
            },
        });
    }

    async moi(userId: number) {
        const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
        return this.profil(user);
    }

    profil(user: User) {
        return {
            id: user.id,
            nom: user.nom,
            prenoms: user.prenoms,
            email: user.email,
            telephone: user.telephone,
            fonction: user.fonction,
            avatarUrl: user.avatarUrl,
            role: user.role,
            roleLibelle: LIBELLES_ROLES[user.role],
            espace: estPersonnel(user.role) ? ("BACKOFFICE" as const) : ("MEMBRES" as const),
            adherentId: user.adherentId,
            delegationId: user.delegationId,
            derniereConnexion: user.derniereConnexion,
            // Back-office : droits par module (lecture | ecriture | null) et soumissions OPH que le rôle valide
            permissions: estPersonnel(user.role) ? permissionsDe(user.role) : null,
            validations: estPersonnel(user.role) ? validationsDe(user.role) : [],
        };
    }

    // ─────────────────────────────────────────────
    // Interne
    // ─────────────────────────────────────────────

    private async envoyerCode(user: User, ctx: ContexteRequete): Promise<string> {
        // Limite anti-abus : 5 codes maximum par tranche de 15 minutes.
        const recents = await this.prisma.twoFactorCode.count({
            where: { userId: user.id, createdAt: { gt: new Date(Date.now() - 15 * 60 * 1000) } },
        });
        if (recents >= 5) {
            throw new HttpException("Trop de codes demandés. Réessayez dans quelques minutes.", HttpStatus.TOO_MANY_REQUESTS);
        }

        const code = randomInt(0, 1_000_000).toString().padStart(6, "0");

        const challenge = await this.prisma.$transaction(async (tx) => {
            await tx.twoFactorCode.updateMany({
                where: { userId: user.id, usedAt: null },
                data: { usedAt: new Date() },
            });
            const cree = await tx.twoFactorCode.create({
                data: {
                    userId: user.id,
                    codeHash: "",
                    expiresAt: new Date(Date.now() + this.codeMinutes * 60 * 1000),
                    ipAddress: ctx.ip,
                },
            });
            return tx.twoFactorCode.update({
                where: { id: cree.id },
                data: { codeHash: this.hacherCode(cree.id, code) },
            });
        });

        await this.mail.envoyer({
            to: user.email,
            subject: `${code} est votre code de connexion CAPH-CI`,
            contenu: {
                apercu: `Votre code de connexion au back-office : ${code}`,
                titre: "Votre code de connexion",
                salutation: `Bonjour ${user.prenoms},`,
                paragraphes: ["Saisissez ce code pour terminer votre connexion au back-office de la CAPH-CI."],
                code,
                note:
                    `Ce code est valable ${this.codeMinutes} minutes et ne peut servir qu'une fois. ` +
                    "Si vous n'avez pas essayé de vous connecter, changez votre mot de passe et prévenez l'administrateur.",
            },
        });

        return challenge.id;
    }

    private async ouvrirSession(user: User, ctx: ContexteRequete, journaliser = true): Promise<SessionOuverte> {
        const refreshToken = randomBytes(48).toString("hex");
        const refreshExpiresAt = new Date(Date.now() + this.refreshDays * 24 * 60 * 60 * 1000);

        await this.prisma.session.create({
            data: {
                userId: user.id,
                refreshTokenHash: sha256(refreshToken),
                userAgent: ctx.userAgent?.slice(0, 500),
                ipAddress: ctx.ip,
                expiresAt: refreshExpiresAt,
            },
        });

        const accessToken = await this.jwt.signAsync({ sub: user.id, role: user.role });

        if (journaliser) {
            const majUser = await this.prisma.user.update({
                where: { id: user.id },
                data: { derniereConnexion: new Date() },
            });
            await this.journal.enregistrer({
                userId: user.id,
                utilisateurNom: `${user.prenoms} ${user.nom}`,
                module: "Authentification",
                action: "Connexion",
            });
            return { accessToken, refreshToken, refreshExpiresAt, user: this.profil(majUser) };
        }

        return { accessToken, refreshToken, refreshExpiresAt, user: this.profil(user) };
    }

    private hacherCode(challengeId: string, code: string): string {
        return createHmac("sha256", this.secretCode).update(`${challengeId}:${code}`).digest("hex");
    }
}
