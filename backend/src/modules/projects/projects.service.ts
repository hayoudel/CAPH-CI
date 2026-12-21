import { BadRequestException, Injectable } from "@nestjs/common";
import { Prisma, StatutPublication } from "@prisma/client";
import { UtilisateurConnecte } from "../../common/decorators/auth.decorators";
import { VISIBLE_CAPH, filtreOrganisation, verifierOrganisation, verifierPeriode } from "../../common/utils/content.helpers";
import { paginer, recherche, resultat } from "../../common/utils/pagination";
import { slugUnique } from "../../common/utils/slug";
import { PrismaService } from "../../prisma/prisma.service";
import { ActivityLogService } from "../activity-log/activity-log.service";
import { verifierDomaine } from "../references/domains.utils";
import { ReferencesService } from "../references/references.service";
import { ProjetDto, ProjetMajDto, ProjetQueryDto } from "./dto/projects.dto";
import { INCLUDE } from "./projects.constants";

@Injectable()
export class ProjectsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly referentiels: ReferencesService,
        private readonly journal: ActivityLogService,
    ) {}

    async liste(q: ProjetQueryDto) {
        const { skip, take, page, limit } = paginer(q);
        const where: Prisma.ProjetWhereInput = {
            ...VISIBLE_CAPH,
            ...filtreOrganisation(q.organisation),
            statutPublication: q.statut,
            statut: q.etat,
            domaineId: q.domaineId,
            regionId: q.regionId,
            publicCibleId: q.publicCibleId,
            partenaires: q.partenaireId ? { some: { partenaireId: q.partenaireId } } : undefined,
            // Un projet « actif » sur l'année : commencé avant la fin de l'année et pas terminé avant son début
            AND: q.annee
                ? [
                      { OR: [{ dateDebut: null }, { dateDebut: { lte: new Date(`${q.annee}-12-31`) } }] },
                      { OR: [{ dateFin: null }, { dateFin: { gte: new Date(`${q.annee}-01-01`) } }] },
                  ]
                : undefined,
            OR: recherche(q.q, ["titre", "resume", "zone"]),
        };
        const [items, total] = await this.prisma.$transaction([
            this.prisma.projet.findMany({ where, include: INCLUDE, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip, take }),
            this.prisma.projet.count({ where }),
        ]);
        return resultat(items, total, page, limit);
    }

    detail(id: number) {
        return this.prisma.projet.findUniqueOrThrow({
            where: { id },
            include: { ...INCLUDE, actualites: { select: { id: true, titre: true, statut: true } }, documents: { select: { id: true, titre: true } } },
        });
    }

    async creer(dto: ProjetDto, user: UtilisateurConnecte) {
        await this.verifier(dto);
        const { partenaireIds, ...data } = dto;
        const slug = await slugUnique(dto.titre, async (s) => !!(await this.prisma.projet.findUnique({ where: { slug: s } })));
        const projet = await this.prisma.projet.create({
            data: {
                ...data,
                slug,
                statutValidation: "VALIDEE",
                partenaires: partenaireIds?.length ? { create: partenaireIds.map((partenaireId) => ({ partenaireId })) } : undefined,
            },
            include: INCLUDE,
        });
        await this.tracer(user, `Création du projet « ${projet.titre} »`, projet.id);
        return projet;
    }

    async modifier(id: number, dto: ProjetMajDto, user: UtilisateurConnecte) {
        const actuel = await this.prisma.projet.findUniqueOrThrow({ where: { id } });
        await this.verifier(
            {
                ...dto,
                dateDebut: dto.dateDebut === undefined ? actuel.dateDebut : dto.dateDebut,
                dateFin: dto.dateFin === undefined ? actuel.dateFin : dto.dateFin,
            },
            actuel,
        );
        const { partenaireIds, ...data } = dto;
        const projet = await this.prisma.projet.update({
            where: { id },
            data: {
                ...data,
                partenaires: partenaireIds ? { deleteMany: {}, create: partenaireIds.map((partenaireId) => ({ partenaireId })) } : undefined,
            },
            include: INCLUDE,
        });
        await this.tracer(user, `Modification du projet « ${projet.titre} »`, id);
        return projet;
    }

    async publication(id: number, statutPublication: StatutPublication, user: UtilisateurConnecte) {
        const actuel = await this.prisma.projet.findUniqueOrThrow({ where: { id } });
        if (actuel.statutValidation !== "VALIDEE") throw new BadRequestException("Cette soumission doit d'abord être validée dans l'espace OPH.");
        const projet = await this.prisma.projet.update({ where: { id }, data: { statutPublication }, include: INCLUDE });
        const libelles = { PUBLIEE: "Publication", ARCHIVEE: "Archivage", BROUILLON: "Retour en brouillon", PLANIFIEE: "Planification" };
        await this.tracer(user, `${libelles[statutPublication]} du projet « ${projet.titre} »`, id);
        return projet;
    }

    async supprimer(id: number, user: UtilisateurConnecte) {
        const projet = await this.prisma.projet.delete({ where: { id } });
        await this.tracer(user, `Suppression du projet « ${projet.titre} »`, id);
    }

    private async verifier(dto: Partial<ProjetDto>, actuel?: { domaineId: number | null; regionId: number | null; publicCibleId: number | null }) {
        verifierPeriode(dto.dateDebut, dto.dateFin);
        await verifierDomaine(this.prisma, dto.domaineId, actuel?.domaineId);
        await this.referentiels.verifier(dto.regionId, "REGION", actuel?.regionId);
        await this.referentiels.verifier(dto.publicCibleId, "PUBLIC_CIBLE", actuel?.publicCibleId);
        await verifierOrganisation(this.prisma, dto.adherentId);
        if (dto.partenaireIds?.length) {
            const n = await this.prisma.partenaire.count({ where: { id: { in: dto.partenaireIds } } });
            if (n !== new Set(dto.partenaireIds).size) throw new BadRequestException("Un des partenaires sélectionnés n'existe pas.");
        }
    }

    private tracer(user: UtilisateurConnecte, action: string, id: number) {
        return this.journal.enregistrer({ userId: user.id, utilisateurNom: user.nomComplet, module: "Projets & Programmes", action, elementId: id });
    }
}
