import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ECRIRE, LIRE } from "../../common/constants/permissions";
import { Roles, UtilisateurConnecte, UtilisateurCourant } from "../../common/decorators/auth.decorators";
import { OpportuniteDto, OpportuniteMajDto, OpportuniteQueryDto } from "./dto/opportunities.dto";
import { OpportunitiesService } from "./opportunities.service";

@ApiTags("Admin · Opportunités")
@ApiBearerAuth()
@Controller("admin/opportunities")
@Roles(...LIRE.opportunites)
export class OpportunitiesController {
    constructor(private readonly service: OpportunitiesService) {}

    @ApiOperation({ summary: "Liste des opportunités" })
    @Get()
    liste(@Query() q: OpportuniteQueryDto) {
        return this.service.liste(q);
    }
    @ApiOperation({ summary: "Détail d'une opportunité" })
    @Get(":id")
    detail(@Param("id", ParseIntPipe) id: number) {
        return this.service.detail(id);
    }
    @ApiOperation({
        summary: "Créer une opportunité",
        description: "Peut être réservée aux membres.",
    })
    @Roles(...ECRIRE.opportunites)
    @Post()
    creer(@Body() dto: OpportuniteDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.creer(dto, u);
    }
    @ApiOperation({ summary: "Modifier une opportunité" })
    @Roles(...ECRIRE.opportunites)
    @Patch(":id")
    modifier(@Param("id", ParseIntPipe) id: number, @Body() dto: OpportuniteMajDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.modifier(id, dto, u);
    }
    @ApiOperation({ summary: "Publier une opportunité" })
    @Roles(...ECRIRE.opportunites)
    @Post(":id/publish")
    publier(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.statut(id, "PUBLIEE", u);
    }
    @ApiOperation({ summary: "Archiver une opportunité" })
    @Roles(...ECRIRE.opportunites)
    @Post(":id/archive")
    archiver(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.statut(id, "ARCHIVEE", u);
    }
    @ApiOperation({ summary: "Supprimer une opportunité" })
    @Roles(...ECRIRE.opportunites)
    @Delete(":id")
    @HttpCode(204)
    supprimer(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.supprimer(id, u);
    }
}
