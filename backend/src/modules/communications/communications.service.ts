import { BadRequestException, Injectable } from "@nestjs/common";
import { CommunicationInterne, Prisma } from "@prisma/client";
import { ROLES_MEMBRES } from "../../common/constants/roles";
import { UtilisateurConnecte } from "../../common/decorators/auth.decorators";
import { SEL } from "../../common/utils/content.helpers";
import { paginer, recherche, resultat } from "../../common/utils/pagination";
import { NotificationsService } from "../../mail/notifications.service";
import { PrismaService } from "../../prisma/prisma.service";
import { ActivityLogService } from "../activity-log/activity-log.service";
import { UploadsService } from "../uploads/uploads.service";
import { CommunicationDto, CommunicationMajDto, CommunicationQueryDto } from "./dto/communications.dto";

const INCLUDE = {
    delegation: SEL.delegation,
    adherent: SEL.adherent,
    adherents: { select: { adherent: SEL.adherent } },
    auteur: SEL.personne,
    _count: { select: { lectures: true } },
} satisfies Prisma.CommunicationInterneInclude;

/** Communications internes envoyées par la CAPH-CI aux comptes de l'espace membres. */
@Injectable()
export class CommunicationsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly journal: ActivityLogService,
        private readonly uploads: UploadsService,
        private readonly notifications: NotificationsService,
    ) {}

    async liste(q: CommunicationQueryDto) {
        const { skip, take, page, limit } = paginer(q);
        const where: Prisma.CommunicationInterneWhereInput = {
            archiveeLe: q.archivees ? { not: null } : null,
            cible: q.cible,
            OR: recherche(q.q, ["titre", "contenu"]),
        };
        const [items, total] = await this.prisma.$transaction([
            this.prisma.communicationInterne.findMany({ where, include: INCLUDE, orderBy: { publieeLe: "desc" }, skip, take }),
            this.prisma.communicationInterne.count({ where }),
        ]);
        return resultat(items, total, page, limit);
    }

    /** Derniers adhérents actifs (les plus récents d'abord) pour choisir les destinataires. */
    nouveauxMembres(q: string | undefined, limite: number) {
        const terme = q?.trim();
        return this.prisma.adherent.findMany({
            where: { statut: "ACTIF", ...(terme ? { OR: recherche(terme, ["denomination", "sigle", "nom", "prenoms", "numeroAdherent"]) } : {}) },
            select: { id: true, denomination: true, sigle: true, nom: true, prenoms: true, numeroAdherent: true, dateAdhesion: true, ville: true },
            orderBy: [{ dateAdhesion: "desc" }, { id: "desc" }],
            take: Math.min(Math.max(limite, 1), 100),
        });
    }

    /** Détail avec suivi de lecture : destinataires, lus, non lus. */
    async detail(id: number) {
        const c = await this.prisma.communicationInterne.findUniqueOrThrow({ where: { id }, include: INCLUDE });
        const destinataires = await this.prisma.user.findMany({
            where: { ...this.filtreDestinataires(c), statut: "ACTIF" },
            select: {
                id: true,
                nom: true,
                prenoms: true,
                role: true,
                adherent: SEL.adherent,
                lecturesCommunications: { where: { communicationId: id }, select: { lueLe: true } },
            },
            orderBy: [{ nom: "asc" }],
        });
        const lignes = destinataires.map(({ lecturesCommunications, ...u }) => ({ ...u, lueLe: lecturesCommunications[0]?.lueLe ?? null }));
        return {
            ...c,
            suivi: {
                destinataires: lignes.length,
                lus: lignes.filter((l) => l.lueLe).length,
                nonLus: lignes.filter((l) => !l.lueLe).length,
                comptes: lignes,
            },
        };
    }

    async creer(dto: CommunicationDto, user: UtilisateurConnecte) {
        const donnees = await this.verifier(dto);
        const c = await this.prisma.communicationInterne.create({
            data: { ...donnees.base, adherents: { create: donnees.adherentIds.map((adherentId) => ({ adherentId })) }, publieeLe: dto.publieeLe ?? new Date(), auteurId: user.id },
            include: INCLUDE,
        });
        await this.tracer(user, `Envoi de la communication « ${c.titre} »`, c.id);
        await this.prevenirMembres(c);
        return c;
    }

    async modifier(id: number, dto: CommunicationMajDto, user: UtilisateurConnecte) {
        const actuel = await this.prisma.communicationInterne.findUniqueOrThrow({ where: { id }, include: { adherents: true } });
        const actuels = actuel.adherents.map((x) => x.adherentId);
        const donnees = await this.verifier({ ...actuel, adherentIds: actuels, ...dto } as CommunicationDto);
        const c = await this.prisma.communicationInterne.update({
            where: { id },
            data: { ...donnees.base, adherents: { deleteMany: {}, create: donnees.adherentIds.map((adherentId) => ({ adherentId })) }, publieeLe: dto.publieeLe ?? actuel.publieeLe },
            include: INCLUDE,
        });
        if (dto.pieceJointeUrl !== undefined && actuel.pieceJointeUrl && dto.pieceJointeUrl !== actuel.pieceJointeUrl) {
            await this.uploads.supprimer(actuel.pieceJointeUrl);
        }
        await this.tracer(user, `Modification de la communication « ${c.titre} »`, id);
        return c;
    }

    async archiver(id: number, archivee: boolean, user: UtilisateurConnecte) {
        const c = await this.prisma.communicationInterne.update({ where: { id }, data: { archiveeLe: archivee ? new Date() : null }, include: INCLUDE });
        await this.tracer(user, `${archivee ? "Archivage" : "Restauration"} de la communication « ${c.titre} »`, id);
        return c;
    }

    async supprimer(id: number, user: UtilisateurConnecte) {
        const c = await this.prisma.communicationInterne.delete({ where: { id } });
        await this.uploads.supprimer(c.pieceJointeUrl);
        await this.tracer(user, `Suppression de la communication « ${c.titre} »`, id);
    }

    /** Cohérence des destinataires ; seuls les champs utiles à la cible sont conservés. */
    private async verifier(dto: CommunicationDto) {
        const { cible, delegationId, titre, contenu, pieceJointeUrl } = dto;
        const adherentIds = cible === "ADHERENT" ? [...new Set([...(dto.adherentIds ?? []), ...(dto.adherentIds?.length || !dto.adherentId ? [] : [dto.adherentId])])] : [];
        if (pieceJointeUrl) this.uploads.chemin(pieceJointeUrl);
        if (cible === "DELEGATION") {
            if (!delegationId || !(await this.prisma.delegation.findUnique({ where: { id: delegationId } }))) {
                throw new BadRequestException("Choisissez la délégation destinataire.");
            }
        }
        if (cible === "ADHERENT") {
            if (!adherentIds.length) throw new BadRequestException("Sélectionnez au moins un membre destinataire.");
            const trouves = await this.prisma.adherent.count({ where: { id: { in: adherentIds } } });
            if (trouves !== adherentIds.length) throw new BadRequestException("Un des membres sélectionnés n'existe pas.");
        }
        return {
            adherentIds,
            base: {
                titre,
                contenu,
                cible,
                pieceJointeUrl: pieceJointeUrl ?? null,
                delegationId: cible === "DELEGATION" ? delegationId : null,
                adherentId: null, // remplacé par la liste adherentIds (table communication_adherent)
            },
        };
    }

    /** Prévient par e-mail chaque compte membre destinataire (communication diffusée maintenant). */
    private async prevenirMembres(c: CommunicationInterne) {
        if (c.publieeLe > new Date()) return;
        const destinataires = await this.prisma.user.findMany({
            where: { ...this.filtreDestinataires(c), statut: "ACTIF" },
            select: { email: true, prenoms: true },
        });
        const extrait = c.contenu.length > 600 ? `${c.contenu.slice(0, 600)}…` : c.contenu;
        this.notifications.envoyer(destinataires, `Nouvelle communication de la CAPH-CI : ${c.titre}`, {
            apercu: c.titre,
            titre: c.titre,
            paragraphes: ["La CAPH-CI vous a adressé une nouvelle communication dans votre espace membres."],
            encadre: { ton: "info", texte: extrait },
            bouton: { libelle: "Lire la communication", url: this.notifications.lienEspaceMembres(`/espace/communications/${c.id}`) },
            note: c.pieceJointeUrl ? "Une pièce jointe est disponible dans votre espace membres." : undefined,
        });
    }

    /** Comptes membres concernés par une communication. */
    private filtreDestinataires(c: Pick<CommunicationInterne, "cible" | "delegationId" | "adherentId"> & { adherents?: { adherentId?: number; adherent?: { id: number } }[] }): Prisma.UserWhereInput {
        const base = { role: { in: ROLES_MEMBRES }, adherentId: { not: null } };
        if (c.cible === "DELEGATION") return { ...base, adherent: { delegationsOph: { some: { id: c.delegationId ?? -1 } } } };
        if (c.cible === "ADHERENT") {
            const ids = [...(c.adherents ?? []).map((x) => x.adherentId ?? x.adherent?.id ?? -1), ...(c.adherentId ? [c.adherentId] : [])];
            return { ...base, adherentId: { in: ids.length ? ids : [-1] } };
        }
        return base;
    }


    private tracer(user: UtilisateurConnecte, action: string, id: number) {
        return this.journal.enregistrer({ userId: user.id, utilisateurNom: user.nomComplet, module: "Communications internes", action, elementId: id });
    }
}
