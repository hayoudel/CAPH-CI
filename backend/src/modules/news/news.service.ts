import { BadRequestException, Injectable } from "@nestjs/common";
import { Prisma, StatutPublication } from "@prisma/client";
import { UtilisateurConnecte } from "../../common/decorators/auth.decorators";
import { VISIBLE_CAPH, filtreOrganisation, verifierOrganisation } from "../../common/utils/content.helpers";
import { paginer, recherche, resultat } from "../../common/utils/pagination";
import { slugUnique } from "../../common/utils/slug";
import { PrismaService } from "../../prisma/prisma.service";
import { ActivityLogService } from "../activity-log/activity-log.service";
import { verifierDomaine } from "../references/domains.utils";
import { ReferencesService } from "../references/references.service";
import { ActualiteDto, ActualiteQueryDto } from "./dto/news.dto";
import { INCLUDE } from "./news.constants";

@Injectable()
export class NewsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly referentiels: ReferencesService,
        private readonly journal: ActivityLogService,
    ) {}

    async liste(q: ActualiteQueryDto) {
        const { skip, take, page, limit } = paginer(q);
        const where: Prisma.ActualiteWhereInput = {
            ...VISIBLE_CAPH,
            ...filtreOrganisation(q.organisation),
            statut: q.statut,
            categorieId: q.categorieId,
            OR: recherche(q.q, ["titre", "resume"]),
        };
        const [items, total] = await this.prisma.$transaction([
            this.prisma.actualite.findMany({ where, include: INCLUDE, orderBy: { updatedAt: "desc" }, skip, take }),
            this.prisma.actualite.count({ where }),
        ]);
        return resultat(items, total, page, limit);
    }

    detail(id: number) {
        return this.prisma.actualite.findUniqueOrThrow({ where: { id }, include: INCLUDE });
    }

    async creer(dto: ActualiteDto, user: UtilisateurConnecte) {
        await this.verifier(dto);
        const statut = dto.statut ?? (dto.datePlanifiee ? "PLANIFIEE" : "BROUILLON");
        const slug = await slugUnique(dto.titre, async (s) => !!(await this.prisma.actualite.findUnique({ where: { slug: s } })));
        const actu = await this.prisma.actualite.create({
            data: {
                ...dto,
                slug,
                statut,
                datePublication: statut === "PUBLIEE" ? (dto.datePublication ?? new Date().toISOString()) : dto.datePublication,
                statutValidation: "VALIDEE",
            },
            include: INCLUDE,
        });
        await this.tracer(user, `Création de l'actualité « ${actu.titre} »`, actu.id);
        return actu;
    }

    async modifier(id: number, dto: Partial<ActualiteDto>, user: UtilisateurConnecte) {
        const actuel = await this.prisma.actualite.findUniqueOrThrow({ where: { id } });
        await this.verifier(dto, actuel);
        const actu = await this.prisma.actualite.update({ where: { id }, data: dto, include: INCLUDE });
        await this.tracer(user, `Modification de l'actualité « ${actu.titre} »`, id);
        return actu;
    }

    async statut(id: number, statut: StatutPublication, user: UtilisateurConnecte) {
        const actuel = await this.prisma.actualite.findUniqueOrThrow({ where: { id } });
        if (actuel.statutValidation !== "VALIDEE") throw new BadRequestException("Cette soumission doit d'abord être validée dans l'espace OPH.");
        const actu = await this.prisma.actualite.update({
            where: { id },
            data: { statut, datePublication: statut === "PUBLIEE" ? (actuel.datePublication ?? new Date()) : actuel.datePublication },
            include: INCLUDE,
        });
        const libelles = { PUBLIEE: "Publication", ARCHIVEE: "Archivage", BROUILLON: "Retour en brouillon", PLANIFIEE: "Planification" };
        await this.tracer(user, `${libelles[statut]} de l'actualité « ${actu.titre} »`, id);
        return actu;
    }

    async supprimer(id: number, user: UtilisateurConnecte) {
        const actu = await this.prisma.actualite.delete({ where: { id } });
        await this.tracer(user, `Suppression de l'actualité « ${actu.titre} »`, id);
    }

    private async verifier(dto: Partial<ActualiteDto>, actuel?: { categorieId: number; domaineId: number | null }) {
        if (dto.categorieId !== undefined) await this.referentiels.verifier(dto.categorieId, "CATEGORIE_ACTUALITE", actuel?.categorieId);
        await verifierDomaine(this.prisma, dto.domaineId, actuel?.domaineId);
        await verifierOrganisation(this.prisma, dto.adherentId);
        if (dto.statut === "PLANIFIEE" && !dto.datePlanifiee) {
            throw new BadRequestException("Indiquez la date de publication programmée.");
        }
    }

    private tracer(user: UtilisateurConnecte, action: string, id: number) {
        return this.journal.enregistrer({ userId: user.id, utilisateurNom: user.nomComplet, module: "Actualités", action, elementId: id });
    }
}
