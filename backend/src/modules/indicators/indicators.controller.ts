import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ECRIRE, LIRE } from "../../common/constants/permissions";
import { Roles, UtilisateurConnecte, UtilisateurCourant } from "../../common/decorators/auth.decorators";
import { IndicateurDto, IndicateurMajDto } from "./dto/indicators.dto";
import { IndicatorsService } from "./indicators.service";

@ApiTags("Admin · Chiffres clés")
@ApiBearerAuth()
@Controller("admin/indicators")
@Roles(...LIRE.indicateurs)
export class IndicatorsController {
    constructor(private readonly service: IndicatorsService) {}
    @ApiOperation({ summary: "Liste des indicateurs" })
    @Get()
    liste() {
        return this.service.liste();
    }
    @ApiOperation({ summary: "Créer un indicateur" })
    @Roles(...ECRIRE.indicateurs)
    @Post()
    creer(@Body() dto: IndicateurDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.creer(dto, u);
    }
    @ApiOperation({
        summary: "Modifier un indicateur",
        description: "Une nouvelle valeur est ajoutée à l'historique.",
    })
    @Roles(...ECRIRE.indicateurs)
    @Patch(":id")
    modifier(@Param("id", ParseIntPipe) id: number, @Body() dto: IndicateurMajDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.modifier(id, dto, u);
    }
    @ApiOperation({ summary: "Supprimer un indicateur" })
    @Roles(...ECRIRE.indicateurs)
    @Delete(":id")
    @HttpCode(204)
    supprimer(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.supprimer(id, u);
    }
}
