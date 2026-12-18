import { BadRequestException, Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Role } from "@prisma/client";
import { ROLES_PERSONNEL } from "../../common/constants/roles";
import { Roles, UtilisateurConnecte, UtilisateurCourant } from "../../common/decorators/auth.decorators";
import { slugUnique } from "../../common/utils/slug";
import { PrismaService } from "../../prisma/prisma.service";
import { ActivityLogService } from "../activity-log/activity-log.service";
import { DomaineDto, DomaineMajDto } from "./dto/domains.dto";

/** Les 8 domaines d'intervention, administrables comme un référentiel. */
@ApiTags("Admin · Référentiels")
@ApiBearerAuth()
@Controller("admin/domains")
@Roles(...ROLES_PERSONNEL)
export class DomainsController {
    constructor(
        private readonly prisma: PrismaService,
        private readonly journal: ActivityLogService,
    ) {}

    @ApiOperation({ summary: "Domaines d'intervention" })
    @Get()
    liste() {
        return this.prisma.domaineIntervention.findMany({
            orderBy: [{ ordre: "asc" }, { titre: "asc" }],
        });
    }

    @ApiOperation({ summary: "Ajouter un domaine d'intervention" })
    @Post()
    @Roles(Role.ADMINISTRATEUR_GENERAL)
    async ajouter(@Body() dto: DomaineDto, @UtilisateurCourant() user: UtilisateurConnecte) {
        const titre = dto.titre.trim();
        await this.verifierDoublon(titre);
        const dernier = await this.prisma.domaineIntervention.aggregate({
            _max: { ordre: true },
        });
        const slug = await slugUnique(
            titre,
            async (s) =>
                !!(await this.prisma.domaineIntervention.findUnique({
                    where: { slug: s },
                })),
        );
        const domaine = await this.prisma.domaineIntervention.create({
            data: { ...dto, titre, slug, ordre: (dernier._max.ordre ?? 0) + 1 },
        });
        await this.tracer(user, `Ajout du domaine « ${titre} »`, domaine.id);
        return domaine;
    }

    @ApiOperation({
        summary: "Modifier un domaine d'intervention",
        description: "Titre, résumé, contenu de la page, icône, ordre.",
    })
    @Patch(":id")
    @Roles(Role.ADMINISTRATEUR_GENERAL)
    async modifier(@Param("id", ParseIntPipe) id: number, @Body() dto: DomaineMajDto, @UtilisateurCourant() user: UtilisateurConnecte) {
        const titre = dto.titre?.trim();
        if (titre) await this.verifierDoublon(titre, id);
        const domaine = await this.prisma.domaineIntervention.update({
            where: { id },
            data: { ...dto, ...(titre ? { titre } : {}) },
        });
        await this.tracer(user, `Modification du domaine « ${domaine.titre} »`, id);
        return domaine;
    }

    @ApiOperation({
        summary: "Désactiver un domaine",
        description: "Il reste sur les contenus existants mais n'est plus proposé.",
    })
    @Post(":id/deactivate")
    @Roles(Role.ADMINISTRATEUR_GENERAL)
    async desactiver(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() user: UtilisateurConnecte) {
        const actifs = await this.prisma.domaineIntervention.count({
            where: { actif: true },
        });
        const domaine = await this.prisma.domaineIntervention.findUniqueOrThrow({
            where: { id },
        });
        if (domaine.actif && actifs <= 1) throw new BadRequestException("Au moins un domaine doit rester actif.");
        const maj = await this.prisma.domaineIntervention.update({
            where: { id },
            data: { actif: false },
        });
        await this.tracer(user, `Désactivation du domaine « ${domaine.titre} »`, id);
        return maj;
    }

    @ApiOperation({ summary: "Réactiver un domaine" })
    @Post(":id/reactivate")
    @Roles(Role.ADMINISTRATEUR_GENERAL)
    async reactiver(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() user: UtilisateurConnecte) {
        const maj = await this.prisma.domaineIntervention.update({
            where: { id },
            data: { actif: true },
        });
        await this.tracer(user, `Réactivation du domaine « ${maj.titre} »`, id);
        return maj;
    }

    @ApiOperation({
        summary: "Supprimer un domaine",
        description: "Refusé si des actualités ou des projets y sont rattachés : archivez-le plutôt (désactivation).",
    })
    @Delete(":id")
    @HttpCode(HttpStatus.NO_CONTENT)
    @Roles(Role.ADMINISTRATEUR_GENERAL)
    async supprimer(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() user: UtilisateurConnecte) {
        const domaine = await this.prisma.domaineIntervention.findUniqueOrThrow({
            where: { id },
            include: { _count: { select: { actualites: true, projets: true } } },
        });
        const { actualites, projets } = domaine._count;
        if (actualites + projets > 0) {
            throw new BadRequestException(
                `Ce domaine est utilisé par ${actualites} actualité(s) et ${projets} projet(s) : archivez-le plutôt que de le supprimer.`,
            );
        }
        if (domaine.actif && (await this.prisma.domaineIntervention.count({ where: { actif: true } })) <= 1) {
            throw new BadRequestException("Au moins un domaine doit rester actif.");
        }
        await this.prisma.domaineIntervention.delete({ where: { id } });
        await this.tracer(user, `Suppression du domaine « ${domaine.titre} »`, id);
    }

    private async verifierDoublon(titre: string, saufId?: number) {
        const existant = await this.prisma.domaineIntervention.findFirst({
            where: {
                titre: { equals: titre, mode: "insensitive" },
                NOT: saufId ? { id: saufId } : undefined,
            },
        });
        if (existant) throw new BadRequestException(`Le domaine « ${titre} » existe déjà.`);
    }

    private tracer(user: UtilisateurConnecte, action: string, id: number) {
        return this.journal.enregistrer({
            userId: user.id,
            utilisateurNom: user.nomComplet,
            module: "Référentiels",
            action,
            elementId: id,
        });
    }
}
