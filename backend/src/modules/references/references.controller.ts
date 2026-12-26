import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Role } from "@prisma/client";
import { ROLES_PERSONNEL } from "../../common/constants/roles";
import { Roles, UtilisateurConnecte, UtilisateurCourant } from "../../common/decorators/auth.decorators";
import { AjoutReferentielDto, LibelleDto } from "./dto/references.dto";
import { ReferencesService } from "./references.service";

@ApiTags("Admin · Référentiels")
@ApiBearerAuth()
@Controller("admin/references")
@Roles(...ROLES_PERSONNEL)
export class ReferencesController {
    constructor(private readonly service: ReferencesService) {}

    @ApiOperation({
        summary: "Toutes les listes de choix",
        description: "Régions, types de handicap, catégories… actives et inactives.",
    })
    @Get()
    toutes() {
        return this.service.toutes();
    }

    @ApiOperation({ summary: "Ajouter une option" })
    @Post()
    @Roles(Role.ADMINISTRATEUR_GENERAL)
    ajouter(@Body() dto: AjoutReferentielDto, @UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.ajouter(dto.liste, dto.libelle, user);
    }

    @ApiOperation({ summary: "Renommer une option" })
    @Patch(":id")
    @Roles(Role.ADMINISTRATEUR_GENERAL)
    renommer(@Param("id", ParseIntPipe) id: number, @Body() dto: LibelleDto, @UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.renommer(id, dto.libelle, user);
    }

    @ApiOperation({
        summary: "Désactiver une option",
        description: "Jamais supprimée : les contenus existants la gardent.",
    })
    @Post(":id/deactivate")
    @Roles(Role.ADMINISTRATEUR_GENERAL)
    desactiver(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.changerEtat(id, false, user);
    }

    @ApiOperation({
        summary: "Supprimer une option",
        description: "Suppression définitive, réservée à l'Administrateur général. Refusée (400) si l'option est utilisée par un contenu (région, catégorie, type…) ou si c'est la dernière option active de la liste : il faut alors la désactiver.",
    })
    @Delete(":id")
    @HttpCode(HttpStatus.NO_CONTENT)
    @Roles(Role.ADMINISTRATEUR_GENERAL)
    supprimer(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.supprimer(id, user);
    }

    @ApiOperation({ summary: "Réactiver une option" })
    @Post(":id/reactivate")
    @Roles(Role.ADMINISTRATEUR_GENERAL)
    reactiver(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.changerEtat(id, true, user);
    }
}
