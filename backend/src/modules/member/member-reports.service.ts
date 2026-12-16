import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { Adherent, Prisma, Rapport, Role, TypeRapport } from "@prisma/client";
import type { Response } from "express";
import { UtilisateurConnecte } from "../../common/decorators/auth.decorators";
import { paginer, recherche, resultat } from "../../common/utils/pagination";
import { NotificationsService } from "../../mail/notifications.service";
import { PrismaService } from "../../prisma/prisma.service";
import { ActivityLogService } from "../activity-log/activity-log.service";
import { UploadsService } from "../uploads/uploads.service";
import { RapportMembreDto, RapportMembreMajDto, RapportsMembreQueryDto } from "./dto/member.dto";
import { SELECT_PIECE, SELECT_RAPPORT, STATUTS_RAPPORT_MODIFIABLES, typesRapport } from "./member.constants";
import { adherentDuMembre, verifierFichierPrive } from "./member.helpers";

const LIBELLES_TYPE: Record<TypeRapport, string> = { ACTIVITE: "rapport d'activité", FINANCIER: "rapport financier" };

/** Rapports de l'OPH : d'activité (Secrétaire général), financiers (Trésorier) ; le Représentant habilité voit les deux. */
@Injectable()
export class MemberReportsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly journal: ActivityLogService,
        private readonly uploads: UploadsService,
        private readonly notifications: NotificationsService,
    ) {}

    async liste(q: RapportsMembreQueryDto, user: UtilisateurConnecte) {
        const a = await adherentDuMembre(this.prisma, user, { oph: true });
        const types = typesRapport(user.role);
        const { skip, take, page, limit } = paginer(q);
        const where: Prisma.RapportWhereInput = {
            adherentId: a.id,
            type: q.type && types.includes(q.type) ? q.type : { in: types },
            statut: q.statut,
            OR: recherche(q.q, ["titre", "periode"]),
        };
        const [items, total] = await this.prisma.$transaction([
            this.prisma.rapport.findMany({ where, select: SELECT_RAPPORT, orderBy: { createdAt: "desc" }, skip, take }),
            this.prisma.rapport.count({ where }),
        ]);
        return resultat(items, total, page, limit);
    }

    async detail(id: number, user: UtilisateurConnecte) {
        await this.trouver(id, user);
        return this.prisma.rapport.findUniqueOrThrow({ where: { id }, select: SELECT_RAPPORT });
    }

    async creer(dto: RapportMembreDto, user: UtilisateurConnecte) {
        const a = await adherentDuMembre(this.prisma, user, { oph: true, ecriture: true });
        if (!typesRapport(user.role).includes(dto.type)) {
            throw new ForbiddenException(`Votre rôle ne permet pas de déposer un ${LIBELLES_TYPE[dto.type]}.`);
        }
        this.verifierFichier(dto.fichierUrl);
        const rapport = await this.prisma.rapport.create({
            data: { ...dto, adherentId: a.id, soumisParId: user.id, statut: "SOUMIS" },
            select: SELECT_RAPPORT,
        });
        await this.tracer(user, `Dépôt du ${LIBELLES_TYPE[dto.type]} « ${rapport.titre} » (${rapport.periode})`, rapport.id);
        await this.alerter(a, { ...rapport, type: dto.type }, user, false);
        return rapport;
    }

    /** Modification avant lecture, ou pour répondre à une demande de complément (le rapport repasse alors « Soumis »). */
    async modifier(id: number, dto: RapportMembreMajDto, user: UtilisateurConnecte) {
        const a = await adherentDuMembre(this.prisma, user, { oph: true, ecriture: true });
        const actuel = await this.modifiable(id, user);
        if (dto.fichierUrl && dto.fichierUrl !== actuel.fichierUrl) this.verifierFichier(dto.fichierUrl);
        const rapport = await this.prisma.rapport.update({
            where: { id },
            data: { ...dto, statut: "SOUMIS", soumisParId: user.id },
            select: SELECT_RAPPORT,
        });
        if (dto.fichierUrl && dto.fichierUrl !== actuel.fichierUrl) await this.uploads.supprimer(actuel.fichierUrl);
        await this.tracer(
            user,
            actuel.statut === "A_COMPLETER" ? `Complément apporté au rapport « ${rapport.titre} »` : `Modification du rapport « ${rapport.titre} »`,
            id,
        );
        if (actuel.statut === "A_COMPLETER") await this.alerter(a, rapport, user, true);
        else if (actuel.statut === "EN_LECTURE" || actuel.statut === "VALIDE") await this.alerter(a, rapport, user, true, true);
        return rapport;
    }

    async supprimer(id: number, user: UtilisateurConnecte) {
        await adherentDuMembre(this.prisma, user, { oph: true, ecriture: true });
        const actuel = await this.modifiable(id, user);
        if (actuel.statut !== "SOUMIS") throw new BadRequestException("Un rapport en cours de traitement ne peut plus être supprimé.");
        const pieces = await this.prisma.pieceJointe.findMany({ where: { rapportId: id } });
        await this.prisma.rapport.delete({ where: { id } });
        for (const url of [actuel.fichierUrl, ...pieces.map((p) => p.fichierUrl)]) await this.uploads.supprimer(url);
        await this.tracer(user, `Suppression du rapport « ${actuel.titre} »`, id);
    }

    async telecharger(id: number, user: UtilisateurConnecte, res: Response) {
        const rapport = await this.trouver(id, user);
        res.download(this.uploads.chemin(rapport.fichierUrl), rapport.nomFichier);
    }

    // ─── Pièces jointes complémentaires ───

    async ajouterPiece(id: number, fichier: Express.Multer.File | undefined, user: UtilisateurConnecte) {
        await adherentDuMembre(this.prisma, user, { oph: true, ecriture: true });
        await this.modifiable(id, user);
        if ((await this.prisma.pieceJointe.count({ where: { rapportId: id } })) >= 10) throw new BadRequestException("10 pièces jointes maximum.");
        const f = await this.uploads.enregistrer(fichier, true);
        return this.prisma.pieceJointe.create({
            data: { rapportId: id, nomFichier: f.nomFichier, fichierUrl: f.url, mimeType: f.mimeType, taille: f.taille, ajouteeParId: user.id },
            select: SELECT_PIECE,
        });
    }

    async supprimerPiece(id: number, pieceId: number, user: UtilisateurConnecte) {
        await adherentDuMembre(this.prisma, user, { oph: true, ecriture: true });
        await this.modifiable(id, user);
        const piece = await this.prisma.pieceJointe.findFirst({ where: { id: pieceId, rapportId: id } });
        if (!piece) throw new NotFoundException("Pièce jointe introuvable.");
        await this.prisma.pieceJointe.delete({ where: { id: pieceId } });
        await this.uploads.supprimer(piece.fichierUrl);
    }

    async telechargerPiece(id: number, pieceId: number, user: UtilisateurConnecte, res: Response) {
        await this.trouver(id, user);
        const piece = await this.prisma.pieceJointe.findFirst({ where: { id: pieceId, rapportId: id } });
        if (!piece) throw new NotFoundException("Pièce jointe introuvable.");
        res.download(this.uploads.chemin(piece.fichierUrl), piece.nomFichier);
    }

    // ─── Interne ───

    /** Prévient la CAPH-CI (Paramètres → Notifications « Espace OPH ») et le responsable de la délégation de l'OPH. */
    private async alerter(a: Adherent, r: Pick<Rapport, "id" | "titre" | "periode" | "type">, user: UtilisateurConnecte, complement: boolean, modifie = false) {
        const oph = a.sigle ?? a.denomination ?? "Une OPH";
        this.notifications.service(
            "espace_oph",
            modifie ? `Rapport modifié : « ${r.titre} » (${oph})` : complement ? `Rapport complété : « ${r.titre} » (${oph})` : `Nouveau rapport reçu : « ${r.titre} » (${oph})`,
            {
                apercu: modifie ? `${oph} a modifié son rapport « ${r.titre} ».` : complement ? `${oph} a complété son rapport « ${r.titre} ».` : `${oph} a transmis un ${LIBELLES_TYPE[r.type]}.`,
                titre: modifie ? "Rapport modifié" : complement ? "Rapport complété" : "Nouveau rapport reçu",
                paragraphes: [
                    modifie
                        ? `${oph} a modifié son rapport déjà lu ou validé. Le rapport est de nouveau « Soumis » et attend votre lecture.`
                        : complement
                        ? `${oph} a répondu à votre demande de complément. Le rapport est de nouveau « Soumis » et attend votre lecture.`
                        : `${oph} a transmis un ${LIBELLES_TYPE[r.type]}. Il attend votre lecture dans le back-office.`,
                ],
                details: [
                    ["Organisation", a.denomination ?? oph],
                    ["Rapport", r.titre],
                    ["Type", LIBELLES_TYPE[r.type]],
                    ["Période", r.periode],
                    ["Transmis par", user.nomComplet],
                ],
                bouton: { libelle: "Ouvrir le back-office", url: this.notifications.lienBackoffice() },
            },
            {
                aussi: await this.prisma.user.findMany({
                    where: { statut: "ACTIF", role: Role.RESPONSABLE_DE_DELEGATION, delegation: { ophId: a.id } },
                    select: { email: true, prenoms: true },
                }),
                secours: await this.notifications.personnel([Role.DIRECTION]),
            },
        );
    }

    private async trouver(id: number, user: UtilisateurConnecte) {
        if (!user.adherentId) throw new ForbiddenException("Votre compte n'est rattaché à aucun adhérent.");
        const rapport = await this.prisma.rapport.findFirst({ where: { id, adherentId: user.adherentId, type: { in: typesRapport(user.role) } } });
        if (!rapport) throw new NotFoundException("Rapport introuvable.");
        return rapport;
    }

    private async modifiable(id: number, user: UtilisateurConnecte) {
        const rapport = await this.trouver(id, user);
        if (!(STATUTS_RAPPORT_MODIFIABLES as readonly string[]).includes(rapport.statut)) {
            throw new BadRequestException("Ce rapport ne peut pas être modifié.");
        }
        return rapport;
    }

    private verifierFichier(url: string) {
        verifierFichierPrive(url);
        this.uploads.chemin(url);
    }

    private tracer(user: UtilisateurConnecte, action: string, id: number) {
        return this.journal.enregistrer({ userId: user.id, utilisateurNom: user.nomComplet, module: "Espace membres · Rapports", action, elementId: id });
    }
}
