import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma, TypeRapport } from "@prisma/client";
import type { Response } from "express";
import { filtreOphDelegation } from "../../common/constants/permissions";
import { UtilisateurConnecte } from "../../common/decorators/auth.decorators";
import { SEL } from "../../common/utils/content.helpers";
import { paginer, recherche, resultat } from "../../common/utils/pagination";
import { MailService } from "../../mail/mail.service";
import { PrismaService } from "../../prisma/prisma.service";
import { ActivityLogService } from "../activity-log/activity-log.service";
import { UploadsService } from "../uploads/uploads.service";
import { RapportQueryDto, TraitementRapportDto } from "./dto/reports.dto";

const LIBELLES_TYPE: Record<TypeRapport, string> = { ACTIVITE: "Rapport d'activité", FINANCIER: "Rapport financier" };
const LIBELLES_STATUT = { EN_LECTURE: "En lecture", VALIDE: "Validé", A_COMPLETER: "À compléter" } as const;

const SELECT = {
    id: true,
    type: true,
    titre: true,
    periode: true,
    description: true,
    nomFichier: true,
    mimeType: true,
    taille: true,
    statut: true,
    commentaire: true,
    traiteLe: true,
    createdAt: true,
    updatedAt: true,
    adherent: { select: { id: true, denomination: true, sigle: true, delegationsOph: { select: { id: true, nom: true }, orderBy: { nom: "asc" } } } },
    soumisPar: SEL.personne,
    traitePar: SEL.personne,
    piecesJointes: { select: { id: true, nomFichier: true, mimeType: true, taille: true, createdAt: true } },
} satisfies Prisma.RapportSelect;

/** Rapports déposés par les OPH. Le Responsable de délégation ne voit que les OPH de sa délégation. */
@Injectable()
export class ReportsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly journal: ActivityLogService,
        private readonly mail: MailService,
        private readonly uploads: UploadsService,
    ) {}

    private perimetre(user: UtilisateurConnecte, delegationId?: number): Prisma.RapportWhereInput {
        // Responsable de délégation : l'OPH à qui appartient sa délégation ; filtre facultatif par délégation
        const filtres: Prisma.AdherentWhereInput[] = [filtreOphDelegation(user), ...(delegationId ? [{ delegationsOph: { some: { id: delegationId } } }] : [])];
        return { adherent: { AND: filtres } };
    }

    async liste(q: RapportQueryDto, user: UtilisateurConnecte) {
        const { skip, take, page, limit } = paginer(q);
        const where: Prisma.RapportWhereInput = {
            ...this.perimetre(user, q.delegationId),
            type: q.type,
            statut: q.statut,
            adherentId: q.adherentId,
            OR: recherche(q.q, ["titre", "periode"]),
        };
        const [items, total] = await this.prisma.$transaction([
            this.prisma.rapport.findMany({ where, select: SELECT, orderBy: { createdAt: "desc" }, skip, take }),
            this.prisma.rapport.count({ where }),
        ]);
        return resultat(items, total, page, limit);
    }

    async detail(id: number, user: UtilisateurConnecte) {
        const r = await this.prisma.rapport.findFirst({ where: { id, ...this.perimetre(user) }, select: SELECT });
        if (!r) throw new NotFoundException("Rapport introuvable.");
        return r;
    }

    async traiter(id: number, dto: TraitementRapportDto, user: UtilisateurConnecte) {
        const actuel = await this.prisma.rapport.findFirst({
            where: { id, ...this.perimetre(user) },
            include: { soumisPar: { select: { email: true, prenoms: true } }, adherent: { select: { denomination: true, sigle: true } } },
        });
        if (!actuel) throw new NotFoundException("Rapport introuvable.");
        if (actuel.statut === "VALIDE") throw new BadRequestException("Ce rapport est déjà validé.");
        if (actuel.statut === dto.statut) throw new BadRequestException(`Ce rapport est déjà « ${LIBELLES_STATUT[dto.statut]} ».`);

        const rapport = await this.prisma.rapport.update({
            where: { id },
            data: { statut: dto.statut, commentaire: dto.commentaire ?? actuel.commentaire, traiteParId: user.id, traiteLe: new Date() },
            select: SELECT,
        });
        await this.journal.enregistrer({
            userId: user.id,
            utilisateurNom: user.nomComplet,
            module: "Rapports des OPH",
            action: `${LIBELLES_TYPE[rapport.type]} « ${rapport.titre} » (${actuel.adherent.sigle ?? actuel.adherent.denomination ?? "OPH"}) : ${LIBELLES_STATUT[dto.statut]}`,
            elementId: id,
        });

        if (dto.statut !== "EN_LECTURE" && actuel.soumisPar?.email) {
            const valide = dto.statut === "VALIDE";
            await this.mail.notifier({
                to: actuel.soumisPar.email,
                subject: valide ? `Votre rapport « ${rapport.titre} » est validé` : `Votre rapport « ${rapport.titre} » est à compléter`,
                contenu: {
                    apercu: valide ? "La CAPH-CI a validé votre rapport." : "La CAPH-CI vous demande de compléter votre rapport.",
                    titre: valide ? "Rapport validé" : "Rapport à compléter",
                    salutation: `Bonjour ${actuel.soumisPar.prenoms},`,
                    paragraphes: [
                        valide
                            ? "Votre rapport a été examiné et validé par la CAPH-CI. Merci pour votre transmission."
                            : "Votre rapport a été examiné par la CAPH-CI. Merci de le compléter depuis votre espace membres.",
                    ],
                    details: [
                        ["Rapport", rapport.titre],
                        ["Type", LIBELLES_TYPE[rapport.type]],
                        ["Période", rapport.periode],
                    ],
                    encadre: !valide && dto.commentaire ? { ton: "alerte", titre: "À compléter", texte: dto.commentaire } : undefined,
                },
            });
        }
        return rapport;
    }

    async telecharger(id: number, user: UtilisateurConnecte, res: Response, apercu = false) {
        const r = await this.prisma.rapport.findFirst({ where: { id, ...this.perimetre(user) } });
        if (!r) throw new NotFoundException("Rapport introuvable.");
        this.uploads.envoyer(res, r.fichierUrl, r.nomFichier, apercu);
    }

    async telechargerPiece(id: number, pieceId: number, user: UtilisateurConnecte, res: Response, apercu = false) {
        const piece = await this.prisma.pieceJointe.findFirst({ where: { id: pieceId, rapportId: id, rapport: this.perimetre(user) } });
        if (!piece) throw new NotFoundException("Pièce jointe introuvable.");
        this.uploads.envoyer(res, piece.fichierUrl, piece.nomFichier, apercu);
    }
}
