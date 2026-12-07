import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ECRIRE, LIRE } from "../../common/constants/permissions";
import { Roles, UtilisateurConnecte, UtilisateurCourant } from "../../common/decorators/auth.decorators";
import { ActualiteDto, ActualiteMajDto, ActualiteQueryDto } from "./dto/news.dto";
import { NewsService } from "./news.service";

@ApiTags("Admin · Actualités")
@ApiBearerAuth()
@Controller("admin/news")
@Roles(...LIRE.actualites)
export class NewsController {
    constructor(private readonly service: NewsService) {}

    @ApiOperation({
        summary: "Liste des actualités",
        description: "Créées par la CAPH-CI ou soumises par les OPH et validées.",
    })
    @Get()
    liste(@Query() q: ActualiteQueryDto) {
        return this.service.liste(q);
    }
    @ApiOperation({ summary: "Détail d'une actualité" })
    @Get(":id")
    detail(@Param("id", ParseIntPipe) id: number) {
        return this.service.detail(id);
    }
    @ApiOperation({
        summary: "Créer une actualité",
        description: "Brouillon, publiée ou programmée (datePlanifiee).",
    })
    @Roles(...ECRIRE.actualites)
    @Post()
    creer(@Body() dto: ActualiteDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.creer(dto, u);
    }
    @ApiOperation({ summary: "Modifier une actualité" })
    @Roles(...ECRIRE.actualites)
    @Patch(":id")
    modifier(@Param("id", ParseIntPipe) id: number, @Body() dto: ActualiteMajDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.modifier(id, dto, u);
    }
    @ApiOperation({ summary: "Publier une actualité" })
    @Roles(...ECRIRE.actualites)
    @Post(":id/publish")
    publier(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.statut(id, "PUBLIEE", u);
    }
    @ApiOperation({ summary: "Archiver une actualité" })
    @Roles(...ECRIRE.actualites)
    @Post(":id/archive")
    archiver(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.statut(id, "ARCHIVEE", u);
    }
    @ApiOperation({ summary: "Repasser en brouillon" })
    @Roles(...ECRIRE.actualites)
    @Post(":id/draft")
    brouillon(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.statut(id, "BROUILLON", u);
    }
    @ApiOperation({ summary: "Supprimer une actualité" })
    @Roles(...ECRIRE.actualites)
    @Delete(":id")
    @HttpCode(204)
    supprimer(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.supprimer(id, u);
    }
}
