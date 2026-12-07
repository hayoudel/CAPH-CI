import { BadRequestException, Injectable } from "@nestjs/common";
import { Prisma, StatutPublication } from "@prisma/client";
import { UtilisateurConnecte } from "../../common/decorators/auth.decorators";
import { VISIBLE_CAPH, filtreOrganisation, verifierOrganisation } from "../../common/utils/content.helpers";
import { paginer, recherche, resultat } from "../../common/utils/pagination";
import { slugUnique } from "../../common/utils/slug";
import { PrismaService } from "../../prisma/prisma.service";
import { ActivityLogService } from "../activity-log/activity-log.service";
import { ReferencesService } from "../references/references.service";
import { OpportuniteDto, OpportuniteMajDto, OpportuniteQueryDto } from "./dto/opportunities.dto";
import { INCLUDE } from "./opportunities.constants";

@Injectable()
export class OpportunitiesService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly referentiels: ReferencesService,
        private readonly journal: ActivityLogService,
    ) {}

    async liste(q: OpportuniteQueryDto) {
        const { skip, take, page, limit } = paginer(q);
        const maintenant = new Date();
        const dans7j = new Date(Date.now() + 7 * 86_400_000);
        const echeance: Prisma.OpportuniteWhereInput =
            q.echeance === "ouvertes"
                ? { OR: [{ dateLimite: null }, { dateLimite: { gte: maintenant } }] }
                : q.echeance === "bientot"
                  ? { dateLimite: { gte: maintenant, lte: dans7j } }
                  : q.echeance === "expirees"
                    ? { dateLimite: { lt: maintenant } }
                    : {};
        const where: Prisma.OpportuniteWhereInput = {
            ...VISIBLE_CAPH,
            ...filtreOrganisation(q.organisation),
            statut: q.statut,
            typeId: q.typeId,
            secteurId: q.secteurId,
            regionId: q.regionId,
            AND: [echeance, { OR: recherche(q.q, ["titre", "organisme", "description"]) }],
        };
        const [items, total] = await this.prisma.$transaction([
            this.prisma.opportunite.findMany({
                where,
                include: INCLUDE,
                orderBy: [{ dateLimite: { sort: "asc", nulls: "last" } }, { updatedAt: "desc" }],
                skip,
                take,
            }),
            this.prisma.opportunite.count({ where }),
        ]);
        return resultat(items, total, page, limit);
    }

    detail(id: number) {
        return this.prisma.opportunite.findUniqueOrThrow({ where: { id }, include: INCLUDE });
    }

    async creer(dto: OpportuniteDto, user: UtilisateurConnecte) {
        await this.verifier(dto);
        const slug = await slugUnique(dto.titre, async (s) => !!(await this.prisma.opportunite.findUnique({ where: { slug: s } })));
        const statut = dto.statut ?? "BROUILLON";
        const opp = await this.prisma.opportunite.create({
            data: { ...dto, slug, statut, statutValidation: "VALIDEE", datePublication: statut === "PUBLIEE" ? new Date() : null },
            include: INCLUDE,
        });
        await this.tracer(user, `Création de l'opportunité « ${opp.titre} »`, opp.id);
        return opp;
    }

    async modifier(id: number, dto: OpportuniteMajDto, user: UtilisateurConnecte) {
        const actuel = await this.prisma.opportunite.findUniqueOrThrow({ where: { id } });
        await this.verifier(dto, actuel);
        const opp = await this.prisma.opportunite.update({ where: { id }, data: dto, include: INCLUDE });
        await this.tracer(user, `Modification de l'opportunité « ${opp.titre} »`, id);
        return opp;
    }

    async statut(id: number, statut: StatutPublication, user: UtilisateurConnecte) {
        const actuel = await this.prisma.opportunite.findUniqueOrThrow({ where: { id } });
        if (actuel.statutValidation !== "VALIDEE") throw new BadRequestException("Cette soumission doit d'abord être validée dans l'espace OPH.");
        const opp = await this.prisma.opportunite.update({
            where: { id },
            data: { statut, datePublication: statut === "PUBLIEE" ? (actuel.datePublication ?? new Date()) : actuel.datePublication },
            include: INCLUDE,
        });
        const libelles = { PUBLIEE: "Publication", ARCHIVEE: "Archivage", BROUILLON: "Retour en brouillon", PLANIFIEE: "Planification" };
        await this.tracer(user, `${libelles[statut]} de l'opportunité « ${opp.titre} »`, id);
        return opp;
    }

    async supprimer(id: number, user: UtilisateurConnecte) {
        const opp = await this.prisma.opportunite.delete({ where: { id } });
        await this.tracer(user, `Suppression de l'opportunité « ${opp.titre} »`, id);
    }

    private async verifier(dto: Partial<OpportuniteDto>, actuel?: { typeId: number; secteurId: number | null; regionId: number | null }) {
        if (dto.typeId !== undefined) await this.referentiels.verifier(dto.typeId, "TYPE_OPPORTUNITE", actuel?.typeId);
        await this.referentiels.verifier(dto.secteurId, "SECTEUR", actuel?.secteurId);
        await this.referentiels.verifier(dto.regionId, "REGION", actuel?.regionId);
        await verifierOrganisation(this.prisma, dto.adherentId);
    }

    private tracer(user: UtilisateurConnecte, action: string, id: number) {
        return this.journal.enregistrer({ userId: user.id, utilisateurNom: user.nomComplet, module: "Opportunités", action, elementId: id });
    }
}
