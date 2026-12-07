import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ECRIRE, LIRE } from "../../common/constants/permissions";
import { Roles, UtilisateurConnecte, UtilisateurCourant } from "../../common/decorators/auth.decorators";
import { ProjetDto, ProjetMajDto, ProjetQueryDto } from "./dto/projects.dto";
import { ProjectsService } from "./projects.service";

@ApiTags("Admin · Projets")
@ApiBearerAuth()
@Controller("admin/projects")
@Roles(...LIRE.projets)
export class ProjectsController {
    constructor(private readonly service: ProjectsService) {}

    @ApiOperation({ summary: "Liste des projets" })
    @Get()
    liste(@Query() q: ProjetQueryDto) {
        return this.service.liste(q);
    }
    @ApiOperation({ summary: "Détail d'un projet" })
    @Get(":id")
    detail(@Param("id", ParseIntPipe) id: number) {
        return this.service.detail(id);
    }
    @ApiOperation({ summary: "Créer un projet" })
    @Roles(...ECRIRE.projets)
    @Post()
    creer(@Body() dto: ProjetDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.creer(dto, u);
    }
    @ApiOperation({ summary: "Modifier un projet" })
    @Roles(...ECRIRE.projets)
    @Patch(":id")
    modifier(@Param("id", ParseIntPipe) id: number, @Body() dto: ProjetMajDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.modifier(id, dto, u);
    }
    @ApiOperation({ summary: "Publier un projet" })
    @Roles(...ECRIRE.projets)
    @Post(":id/publish")
    publier(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.publication(id, "PUBLIEE", u);
    }
    @ApiOperation({ summary: "Archiver un projet" })
    @Roles(...ECRIRE.projets)
    @Post(":id/archive")
    archiver(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.publication(id, "ARCHIVEE", u);
    }
    @ApiOperation({ summary: "Repasser en brouillon" })
    @Roles(...ECRIRE.projets)
    @Post(":id/draft")
    brouillon(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.publication(id, "BROUILLON", u);
    }
    @ApiOperation({ summary: "Supprimer un projet" })
    @Roles(...ECRIRE.projets)
    @Delete(":id")
    @HttpCode(204)
    supprimer(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.supprimer(id, u);
    }
}
