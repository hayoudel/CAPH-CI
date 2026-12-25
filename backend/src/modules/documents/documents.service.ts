import { BadRequestException, Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import type { Response } from "express";
import { UtilisateurConnecte } from "../../common/decorators/auth.decorators";
import { paginer, recherche, resultat } from "../../common/utils/pagination";
import { PrismaService } from "../../prisma/prisma.service";
import { ActivityLogService } from "../activity-log/activity-log.service";
import { ReferencesService } from "../references/references.service";
import { UploadsService } from "../uploads/uploads.service";
import { INCLUDE } from "./documents.constants";
import { DocumentDto, DocumentMajDto, DocumentQueryDto } from "./dto/documents.dto";

@Injectable()
export class DocumentsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly referentiels: ReferencesService,
        private readonly journal: ActivityLogService,
        private readonly uploads: UploadsService,
    ) {}

    async liste(q: DocumentQueryDto) {
        const { skip, take, page, limit } = paginer(q);
        const where: Prisma.DocumentWhereInput = {
            // Documents CAPH-CI et documents proposés par les OPH déjà validés (les autres sont dans l'espace OPH)
            statutValidation: "VALIDEE",
            categorieId: q.categorieId,
            visibilite: q.visibilite,
            statut: q.statut,
            OR: recherche(q.q, ["titre", "description", "nomFichier"]),
        };
        const [items, total] = await this.prisma.$transaction([
            this.prisma.document.findMany({ where, include: INCLUDE, orderBy: { updatedAt: "desc" }, skip, take }),
            this.prisma.document.count({ where }),
        ]);
        return resultat(items, total, page, limit);
    }

    detail(id: number) {
        return this.prisma.document.findUniqueOrThrow({ where: { id }, include: INCLUDE });
    }

    async creer(dto: DocumentDto, user: UtilisateurConnecte) {
        this.verifierFichier(dto.fichierUrl);
        await this.referentiels.verifier(dto.categorieId, "CATEGORIE_DOCUMENT");
        const doc = await this.prisma.document.create({ data: { ...dto, auteurId: user.id }, include: INCLUDE });
        await this.tracer(user, `Ajout du document « ${doc.titre} »`, doc.id);
        return doc;
    }

    async modifier(id: number, dto: DocumentMajDto, user: UtilisateurConnecte) {
        const actuel = await this.prisma.document.findUniqueOrThrow({ where: { id } });
        if (dto.categorieId !== undefined) await this.referentiels.verifier(dto.categorieId, "CATEGORIE_DOCUMENT", actuel.categorieId);
        if (dto.fichierUrl && dto.fichierUrl !== actuel.fichierUrl) this.verifierFichier(dto.fichierUrl);
        const doc = await this.prisma.document.update({ where: { id }, data: dto, include: INCLUDE });
        if (dto.fichierUrl && dto.fichierUrl !== actuel.fichierUrl) await this.uploads.supprimer(actuel.fichierUrl);
        await this.tracer(user, `Modification du document « ${doc.titre} »`, id);
        return doc;
    }

    async supprimer(id: number, user: UtilisateurConnecte) {
        const doc = await this.prisma.document.delete({ where: { id } });
        await this.uploads.supprimer(doc.fichierUrl);
        await this.tracer(user, `Suppression du document « ${doc.titre} »`, id);
    }

    async telecharger(id: number, res: Response, apercu = false) {
        const doc = await this.prisma.document.findUniqueOrThrow({ where: { id } });
        this.uploads.envoyer(res, doc.fichierUrl, doc.nomFichier, apercu);
    }

    /** Tous les documents sont stockés hors du dossier public : l'accès passe par une route qui vérifie les droits. */
    private verifierFichier(url: string) {
        if (!url.startsWith("prive/")) throw new BadRequestException("Le fichier doit être déposé avec l'option privée.");
        this.uploads.chemin(url);
    }

    private tracer(user: UtilisateurConnecte, action: string, id: number) {
        return this.journal.enregistrer({ userId: user.id, utilisateurNom: user.nomComplet, module: "Documents & Ressources", action, elementId: id });
    }
}
