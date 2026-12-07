import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma, StatutValidation } from "@prisma/client";
import bcrypt from "bcrypt";
import { randomBytes } from "node:crypto";
import { LIBELLES_ROLES } from "../../common/constants/roles";
import { UtilisateurConnecte } from "../../common/decorators/auth.decorators";
import { SEL } from "../../common/utils/content.helpers";
import { PrismaService } from "../../prisma/prisma.service";
import { ActivityLogService } from "../activity-log/activity-log.service";
import { InvitationsService } from "../auth/invitations.service";
import { SELECT_FICHE } from "../oph/oph.constants";
import { ReferencesService } from "../references/references.service";
import { UploadsService } from "../uploads/uploads.service";
import { InviterMembreDto, ModifierMembreDto, MonCompteDto, OrganisationMajDto, VisibiliteDto } from "./dto/member.dto";
import { MEMBRES, SELECT_MEMBRE_EQUIPE, aLeDroit } from "./member.constants";
import { adherentDuMembre, verifierImagePublique } from "./member.helpers";

const SELECT_COMPTE = {
    id: true,
    nom: true,
    prenoms: true,
    email: true,
    telephone: true,
    fonction: true,
    avatarUrl: true,
    role: true,
    statut: true,
    derniereConnexion: true,
    adherent: { select: { id: true, numeroAdherent: true, type: true, statut: true, denomination: true, sigle: true, nom: true, prenoms: true, logoUrl: true } },
} satisfies Prisma.UserSelect;

@Injectable()
export class MemberOrganizationService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly journal: ActivityLogService,
        private readonly invitations: InvitationsService,
        private readonly referentiels: ReferencesService,
        private readonly uploads: UploadsService,
    ) {}

    // ─── Mon compte ───

    async compte(user: UtilisateurConnecte) {
        const compte = await this.prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: SELECT_COMPTE });
        return { ...compte, roleLibelle: LIBELLES_ROLES[compte.role] };
    }

    async modifierCompte(dto: MonCompteDto, user: UtilisateurConnecte) {
        verifierImagePublique(dto.avatarUrl);
        const actuel = await this.prisma.user.findUniqueOrThrow({ where: { id: user.id } });
        const compte = await this.prisma.user.update({ where: { id: user.id }, data: dto, select: SELECT_COMPTE });
        if (dto.avatarUrl !== undefined && actuel.avatarUrl && dto.avatarUrl !== actuel.avatarUrl) await this.uploads.supprimer(actuel.avatarUrl);
        await this.tracer(user, "Mise à jour de son profil", user.id);
        return { ...compte, roleLibelle: LIBELLES_ROLES[compte.role] };
    }

    // ─── Mon OPH ───

    async organisation(user: UtilisateurConnecte) {
        const adherent = await adherentDuMembre(this.prisma, user, { oph: true });
        const [fiche, equipe] = await Promise.all([
            this.prisma.adherent.findUniqueOrThrow({ where: { id: adherent.id }, select: SELECT_FICHE }),
            this.prisma.user.count({ where: { adherentId: adherent.id, statut: { not: "SUSPENDU" } } }),
        ]);
        return { ...fiche, nombreComptes: equipe, peutModifier: aLeDroit(user.role, MEMBRES.gestion) };
    }

    async modifierOrganisation(dto: OrganisationMajDto, user: UtilisateurConnecte) {
        const adherent = await adherentDuMembre(this.prisma, user, { oph: true, ecriture: true });
        verifierImagePublique(dto.logoUrl);
        const { typeHandicapIds, ...donnees } = dto;
        if (typeHandicapIds) {
            const actuels = await this.prisma.adherentTypeHandicap.findMany({ where: { adherentId: adherent.id } });
            await this.referentiels.verifierPlusieurs(
                typeHandicapIds,
                "TYPE_HANDICAP",
                actuels.map((t) => t.typeHandicapId),
            );
        }
        const fiche = await this.prisma.adherent.update({
            where: { id: adherent.id },
            data: {
                ...donnees,
                ...(typeHandicapIds && {
                    typesHandicap: { deleteMany: {}, create: [...new Set(typeHandicapIds)].map((typeHandicapId) => ({ typeHandicapId })) },
                }),
            },
            select: SELECT_FICHE,
        });
        if (dto.logoUrl !== undefined && adherent.logoUrl && dto.logoUrl !== adherent.logoUrl) await this.uploads.supprimer(adherent.logoUrl);
        await this.tracer(user, `Mise à jour du profil de l'OPH « ${fiche.denomination ?? fiche.numeroAdherent} »`, adherent.id);
        return fiche;
    }

    async visibilite(user: UtilisateurConnecte) {
        const a = await adherentDuMembre(this.prisma, user, { oph: true });
        return { publierTelephone: a.publierTelephone, publierEmail: a.publierEmail, publierAdresse: a.publierAdresse };
    }

    async modifierVisibilite(dto: VisibiliteDto, user: UtilisateurConnecte) {
        const a = await adherentDuMembre(this.prisma, user, { oph: true, ecriture: true });
        const maj = await this.prisma.adherent.update({
            where: { id: a.id },
            data: dto,
            select: { publierTelephone: true, publierEmail: true, publierAdresse: true },
        });
        await this.tracer(user, "Modification de la visibilité de l'OPH dans l'annuaire", a.id);
        return maj;
    }

    // ─── Équipe de l'OPH ───

    async equipe(user: UtilisateurConnecte) {
        const a = await adherentDuMembre(this.prisma, user, { oph: true });
        const comptes = await this.prisma.user.findMany({
            where: { adherentId: a.id },
            select: SELECT_MEMBRE_EQUIPE,
            orderBy: [{ statut: "asc" }, { nom: "asc" }],
        });
        return comptes.map((c) => ({ ...c, roleLibelle: LIBELLES_ROLES[c.role], estMoi: c.id === user.id }));
    }

    async inviter(dto: InviterMembreDto, user: UtilisateurConnecte) {
        const a = await adherentDuMembre(this.prisma, user, { oph: true, ecriture: true });
        if (await this.prisma.user.findUnique({ where: { email: dto.email } })) throw new ConflictException("Un compte existe déjà avec cette adresse e-mail.");
        const compte = await this.prisma.user.create({
            data: {
                ...dto,
                adherentId: a.id,
                statut: "INVITE",
                motDePasse: await bcrypt.hash(randomBytes(24).toString("hex"), 10),
            },
            select: SELECT_MEMBRE_EQUIPE,
        });
        await this.invitations.inviter(
            { id: compte.id, email: compte.email, prenoms: compte.prenoms, role: compte.role },
            `${user.nomComplet} vous invite à rejoindre l'espace membres de ${a.denomination ?? "votre OPH"}.`,
        );
        await this.tracer(user, `Invitation de ${compte.prenoms} ${compte.nom} (${LIBELLES_ROLES[compte.role]})`, compte.id);
        return { ...compte, roleLibelle: LIBELLES_ROLES[compte.role] };
    }

    async modifierMembre(id: number, dto: ModifierMembreDto, user: UtilisateurConnecte) {
        const cible = await this.membreModifiable(id, user);
        const compte = await this.prisma.user.update({ where: { id: cible.id }, data: dto, select: SELECT_MEMBRE_EQUIPE });
        if (dto.role && dto.role !== cible.role) {
            await this.prisma.session.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
            await this.tracer(user, `Compte ${compte.prenoms} ${compte.nom} : rôle ${LIBELLES_ROLES[cible.role]} → ${LIBELLES_ROLES[dto.role]}`, id);
        } else {
            await this.tracer(user, `Compte ${compte.prenoms} ${compte.nom} : informations modifiées`, id);
        }
        return { ...compte, roleLibelle: LIBELLES_ROLES[compte.role] };
    }

    /** Retirer un compte de l'équipe : il est suspendu (l'historique de ses propositions est conservé). */
    async retirerMembre(id: number, user: UtilisateurConnecte) {
        const cible = await this.membreModifiable(id, user);
        await this.prisma.$transaction([
            this.prisma.user.update({ where: { id }, data: { statut: "SUSPENDU" } }),
            this.prisma.session.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } }),
        ]);
        await this.tracer(user, `Retrait du compte ${cible.prenoms} ${cible.nom} de l'équipe`, id);
    }

    async renvoyerInvitation(id: number, user: UtilisateurConnecte) {
        const cible = await this.membreModifiable(id, user);
        if (cible.statut !== "INVITE") throw new BadRequestException("Ce compte est déjà activé.");
        await this.invitations.inviter(cible);
        await this.tracer(user, `Nouvel envoi de l'invitation à ${cible.prenoms} ${cible.nom}`, id);
    }

    /** Le Représentant habilité gère les autres comptes de son OPH, sauf le sien et ceux des autres représentants. */
    private async membreModifiable(id: number, user: UtilisateurConnecte) {
        const a = await adherentDuMembre(this.prisma, user, { oph: true, ecriture: true });
        const cible = await this.prisma.user.findFirst({ where: { id, adherentId: a.id } });
        if (!cible) throw new NotFoundException("Compte introuvable dans votre équipe.");
        if (cible.id === user.id) throw new BadRequestException("Utilisez « Mon compte » pour modifier votre propre profil.");
        if (cible.role === "REPRESENTANT_HABILITE") {
            throw new ForbiddenException("Le compte d'un Représentant habilité est géré par la CAPH-CI.");
        }
        if (cible.statut === "SUSPENDU") throw new BadRequestException("Ce compte a été retiré de l'équipe.");
        return cible;
    }

    // ─── Tableau de bord ───

    async tableauDeBord(user: UtilisateurConnecte) {
        const a = await adherentDuMembre(this.prisma, user);
        const maintenant = new Date();
        const propositions = { adherentId: a.id, soumisParId: { not: null } };
        const compter = (lignes: { statutValidation: StatutValidation; _count: { _all: number } }[]) =>
            Object.fromEntries(lignes.map((l) => [l.statutValidation, l._count._all])) as Partial<Record<StatutValidation, number>>;

        const [actualites, projets, opportunites, evenements, documents, rapports, nonLues, prochainsEvenements, opportunitesOuvertes, cotisation] =
            await Promise.all([
                this.prisma.actualite.groupBy({ by: ["statutValidation"], where: propositions, _count: { _all: true } }),
                this.prisma.projet.groupBy({ by: ["statutValidation"], where: propositions, _count: { _all: true } }),
                this.prisma.opportunite.groupBy({ by: ["statutValidation"], where: propositions, _count: { _all: true } }),
                this.prisma.evenement.groupBy({ by: ["statutValidation"], where: propositions, _count: { _all: true } }),
                this.prisma.document.groupBy({ by: ["statutValidation"], where: propositions, _count: { _all: true } }),
                this.prisma.rapport.groupBy({ by: ["statut"], where: { adherentId: a.id }, _count: { _all: true } }),
                this.prisma.communicationInterne.count({ where: { ...filtreCommunications(a), lectures: { none: { userId: user.id } } } }),
                this.prisma.evenement.findMany({
                    where: { statut: "PUBLIEE", statutValidation: "VALIDEE", dateDebut: { gte: maintenant } },
                    include: { type: SEL.option },
                    orderBy: { dateDebut: "asc" },
                    take: 5,
                }),
                this.prisma.opportunite.findMany({
                    where: { statut: "PUBLIEE", statutValidation: "VALIDEE", OR: [{ dateLimite: null }, { dateLimite: { gte: maintenant } }] },
                    include: { type: SEL.option },
                    orderBy: [{ dateLimite: "asc" }],
                    take: 5,
                }),
                this.prisma.cotisation.findUnique({ where: { adherentId_annee: { adherentId: a.id, annee: maintenant.getFullYear() } } }),
            ]);

        return {
            adherent: {
                id: a.id,
                numeroAdherent: a.numeroAdherent,
                type: a.type,
                statut: a.statut,
                denomination: a.denomination,
                sigle: a.sigle,
                logoUrl: a.logoUrl,
                nom: a.nom,
                prenoms: a.prenoms,
            },
            propositions: {
                news: compter(actualites),
                projects: compter(projets),
                opportunities: compter(opportunites),
                events: compter(evenements),
                documents: compter(documents),
            },
            rapports: Object.fromEntries(rapports.map((r) => [r.statut, r._count._all])),
            communicationsNonLues: nonLues,
            prochainsEvenements,
            opportunitesOuvertes,
            cotisationAnneeEnCours: cotisation ? { annee: cotisation.annee, montant: cotisation.montant, statut: cotisation.statut } : null,
        };
    }

    // ─── Cotisations ───

    async cotisations(user: UtilisateurConnecte) {
        const a = await adherentDuMembre(this.prisma, user);
        return this.prisma.cotisation.findMany({
            where: { adherentId: a.id },
            select: { id: true, annee: true, montant: true, statut: true, moyenPaiement: true, referencePaiement: true, datePaiement: true },
            orderBy: { annee: "desc" },
        });
    }

    private tracer(user: UtilisateurConnecte, action: string, id: number) {
        return this.journal.enregistrer({ userId: user.id, utilisateurNom: user.nomComplet, module: "Espace membres", action, elementId: id });
    }
}

/** Communications destinées à un adhérent : à tous, à sa délégation ou à lui seul. Les archivées sont masquées. */
export function filtreCommunications(a: { id: number; delegationId: number | null }): Prisma.CommunicationInterneWhereInput {
    return {
        archiveeLe: null,
        publieeLe: { lte: new Date() },
        OR: [
            { cible: "TOUS" },
            ...(a.delegationId ? [{ cible: "DELEGATION" as const, delegationId: a.delegationId }] : []),
            { cible: "ADHERENT", adherentId: a.id },
        ],
    };
}
