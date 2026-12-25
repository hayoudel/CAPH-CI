import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import type { Response } from "express";
import { UtilisateurConnecte } from "../../common/decorators/auth.decorators";
import { paginer, recherche, resultat } from "../../common/utils/pagination";
import { PrismaService } from "../../prisma/prisma.service";
import { lienApercu, UploadsService } from "../uploads/uploads.service";
import { DocumentsMembreQueryDto, EvenementsMembreQueryDto, OpportunitesMembreQueryDto } from "./dto/member.dto";
import { INCLUDE_EVENEMENT, INCLUDE_OPPORTUNITE, SELECT_DOCUMENT } from "./member.constants";
import { adherentDuMembre } from "./member.helpers";

/** Contenus publiés consultés depuis l'espace membres (y compris ceux réservés aux membres). */
@Injectable()
export class MemberResourcesService {
    private readonly opportunitePubliee: Prisma.OpportuniteWhereInput = { statut: "PUBLIEE", statutValidation: "VALIDEE" };
    private readonly evenementPublie: Prisma.EvenementWhereInput = { statut: "PUBLIEE", statutValidation: "VALIDEE" };
    private readonly documentVisible: Prisma.DocumentWhereInput = {
        statut: "PUBLIEE",
        statutValidation: "VALIDEE",
        visibilite: { in: ["PUBLIC", "MEMBRES"] },
    };

    constructor(
        private readonly prisma: PrismaService,
        private readonly uploads: UploadsService,
    ) {}

    async opportunites(q: OpportunitesMembreQueryDto) {
        const { skip, take, page, limit } = paginer(q);
        const maintenant = new Date();
        const where: Prisma.OpportuniteWhereInput = {
            ...this.opportunitePubliee,
            typeId: q.typeId,
            secteurId: q.secteurId,
            regionId: q.regionId,
            reserveeMembres: q.reservees ? true : undefined,
            AND: [
                ...(q.expirees ? [] : [{ OR: [{ dateLimite: null }, { dateLimite: { gte: maintenant } }] }]),
                ...(q.q ? [{ OR: recherche(q.q, ["titre", "description", "organisme"]) }] : []),
            ],
        };
        const [items, total] = await this.prisma.$transaction([
            this.prisma.opportunite.findMany({ where, include: INCLUDE_OPPORTUNITE, orderBy: [{ dateLimite: "asc" }, { datePublication: "desc" }], skip, take }),
            this.prisma.opportunite.count({ where }),
        ]);
        return resultat(items, total, page, limit);
    }

    async opportunite(id: number) {
        const o = await this.prisma.opportunite.findFirst({ where: { id, ...this.opportunitePubliee }, include: INCLUDE_OPPORTUNITE });
        if (!o) throw new NotFoundException("Opportunité introuvable.");
        return o;
    }

    async evenements(q: EvenementsMembreQueryDto) {
        const { skip, take, page, limit } = paginer(q);
        const maintenant = new Date();
        const where: Prisma.EvenementWhereInput = {
            ...this.evenementPublie,
            typeId: q.typeId,
            dateDebut: q.passes ? { lt: maintenant } : { gte: new Date(maintenant.toDateString()) },
            OR: recherche(q.q, ["titre", "lieu", "description"]),
        };
        const [items, total] = await this.prisma.$transaction([
            this.prisma.evenement.findMany({ where, include: INCLUDE_EVENEMENT, orderBy: { dateDebut: q.passes ? "desc" : "asc" }, skip, take }),
            this.prisma.evenement.count({ where }),
        ]);
        return resultat(items, total, page, limit);
    }

    async evenement(id: number) {
        const e = await this.prisma.evenement.findFirst({ where: { id, ...this.evenementPublie }, include: INCLUDE_EVENEMENT });
        if (!e) throw new NotFoundException("Événement introuvable.");
        return e;
    }

    async documents(q: DocumentsMembreQueryDto) {
        const { skip, take, page, limit } = paginer(q);
        const where: Prisma.DocumentWhereInput = {
            ...this.documentVisible,
            categorieId: q.categorieId,
            annee: q.annee,
            OR: recherche(q.q, ["titre", "description"]),
        };
        const [items, total] = await this.prisma.$transaction([
            this.prisma.document.findMany({ where, select: SELECT_DOCUMENT, orderBy: { updatedAt: "desc" }, skip, take }),
            this.prisma.document.count({ where }),
        ]);
        return resultat(items.map((d) => ({ ...d, ...lienApercu(d.id, d.mimeType, "/api/member/documents") })), total, page, limit);
    }

    async telechargerDocument(id: number, user: UtilisateurConnecte, res: Response, apercu = false) {
        await adherentDuMembre(this.prisma, user);
        const doc = await this.prisma.document.findFirst({ where: { id, ...this.documentVisible } });
        if (!doc) throw new NotFoundException("Document introuvable.");
        if (!apercu) {
            await this.prisma.document.update({ where: { id }, data: { telechargements: { increment: 1 } } });
        }
        this.uploads.envoyer(res, doc.fichierUrl, doc.nomFichier, apercu);
    }
}
