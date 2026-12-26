import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ECRIRE, LIRE } from "../../common/constants/permissions";
import { Roles, UtilisateurConnecte, UtilisateurCourant } from "../../common/decorators/auth.decorators";
import { PubliciteDto, PubliciteMajDto, PubliciteQueryDto } from "./dto/publicites.dto";
import { PublicitesService } from "./publicites.service";

@ApiTags("Admin · Publicités")
@ApiBearerAuth()
@Controller("admin/ads")
@Roles(...LIRE.actualites)
export class PublicitesController {
    constructor(private readonly service: PublicitesService) {}

    @ApiOperation({ summary: "Liste des publicités", description: "Filtres : statut, type, mot-clé (q). Triées par ordre d'affichage." })
    @Get()
    liste(@Query() q: PubliciteQueryDto) {
        return this.service.liste(q);
    }

    @ApiOperation({ summary: "Détail d'une publicité" })
    @Get(":id")
    detail(@Param("id", ParseIntPipe) id: number) {
        return this.service.detail(id);
    }

    @ApiOperation({
        summary: "Créer une publicité",
        description: "Format IMAGE_TEXTE (image + bandeau de texte) ou IMAGE_SEULE (image sans texte). Brouillon par défaut.",
    })
    @Roles(...ECRIRE.actualites)
    @Post()
    creer(@Body() dto: PubliciteDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.creer(dto, u);
    }

    @ApiOperation({ summary: "Modifier une publicité" })
    @Roles(...ECRIRE.actualites)
    @Patch(":id")
    modifier(@Param("id", ParseIntPipe) id: number, @Body() dto: PubliciteMajDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.modifier(id, dto, u);
    }

    @ApiOperation({ summary: "Publier une publicité", description: "Elle s'affiche sur le site pendant sa période d'affichage." })
    @Roles(...ECRIRE.actualites)
    @Post(":id/publish")
    publier(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.statut(id, "PUBLIEE", u);
    }

    @ApiOperation({ summary: "Archiver une publicité" })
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

    @ApiOperation({ summary: "Supprimer une publicité" })
    @Roles(...ECRIRE.actualites)
    @Delete(":id")
    @HttpCode(204)
    supprimer(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.supprimer(id, u);
    }
}
