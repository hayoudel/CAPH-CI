import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, Res } from "@nestjs/common";
import type { Response } from "express";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { LIRE } from "../../common/constants/permissions";
import { ROLES_PERSONNEL } from "../../common/constants/roles";
import { Roles, UtilisateurConnecte, UtilisateurCourant } from "../../common/decorators/auth.decorators";
import { MotifDto } from "../../common/dto/commun.dto";
import { AnnuaireQueryDto, SoumissionsQueryDto } from "./dto/oph.dto";
import { ModuleSoumission } from "./oph.constants";
import { OphService } from "./oph.service";

@ApiTags("Admin · OPH")
@ApiBearerAuth()
@Controller("admin")
@Roles(...LIRE.oph)
export class OphController {
    constructor(private readonly service: OphService) {}

    @ApiOperation({
        summary: "Liste des OPH membres",
        description: "Cartes avec nombre de soumissions en attente.",
    })
    @Get("oph")
    cartes(@UtilisateurCourant() user: UtilisateurConnecte, @Query("q") q?: string) {
        return this.service.cartes(user, q);
    }

    @ApiOperation({ summary: "OPH (liste de choix)" })
    @Roles(...ROLES_PERSONNEL)
    @Get("oph/options")
    options() {
        return this.service.options();
    }

    @ApiOperation({
        summary: "Fiche complète d'une OPH",
        description: "Toutes les coordonnées, membres du bureau, cotisations et statistiques.",
    })
    @Get("oph/:id")
    fiche(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.fiche(id, user);
    }

    @ApiOperation({
        summary: "Soumissions d'une OPH",
        description: "Contenus proposés par l'OPH pour un module (news, projects, opportunities, events, documents).",
    })
    @Get("oph/:id/submissions")
    soumissions(@Param("id", ParseIntPipe) id: number, @Query() q: SoumissionsQueryDto, @UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.soumissions(id, q, user);
    }

    @ApiOperation({ summary: "Détail d'une soumission" })
    @Get("submissions/:module/:id")
    detail(@Param("module") module: ModuleSoumission, @Param("id", ParseIntPipe) id: number, @UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.detailSoumission(module, id, user);
    }

    @ApiOperation({
        summary: "Télécharger un fichier d'une soumission",
        description: "Pièce jointe d'une actualité ou d'un projet proposé ; pour un document proposé, pieceId vaut 0.",
    })
    @Get("submissions/:module/:id/files/:pieceId")
    telechargerPiece(
        @Param("module") module: ModuleSoumission,
        @Param("id", ParseIntPipe) id: number,
        @Param("pieceId", ParseIntPipe) pieceId: number,
        @UtilisateurCourant() user: UtilisateurConnecte,
        @Res() res: Response,
    ) {
        return this.service.telechargerPiece(module, id, pieceId, user, res);
    }

    @ApiOperation({
        summary: "Prévisualiser un fichier d'une soumission",
        description: "Affiche le fichier dans le navigateur (PDF et images uniquement, 415 sinon). Pour un document proposé, pieceId vaut 0.",
    })
    @Get("submissions/:module/:id/previews/:pieceId")
    previsualiserPiece(
        @Param("module") module: ModuleSoumission,
        @Param("id", ParseIntPipe) id: number,
        @Param("pieceId", ParseIntPipe) pieceId: number,
        @UtilisateurCourant() user: UtilisateurConnecte,
        @Res() res: Response,
    ) {
        return this.service.telechargerPiece(module, id, pieceId, user, res, true);
    }

    @ApiOperation({
        summary: "Valider une soumission",
        description: "Le contenu devient visible dans le module CAPH-CI. Notifie l'OPH par email.",
    })
    @Post("submissions/:module/:id/approve")
    valider(@Param("module") module: ModuleSoumission, @Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.decider(module, id, "VALIDEE", u);
    }

    @ApiOperation({
        summary: "Refuser une soumission",
        description: "Motif obligatoire, envoyé à l'OPH par email.",
    })
    @Post("submissions/:module/:id/reject")
    refuser(
        @Param("module") module: ModuleSoumission,
        @Param("id", ParseIntPipe) id: number,
        @Body() dto: MotifDto,
        @UtilisateurCourant() u: UtilisateurConnecte,
    ) {
        return this.service.decider(module, id, "REFUSEE", u, dto.motif);
    }

    /** Annuaire OPH : consultation uniquement, aucune route de modification. */
    @ApiOperation({
        summary: "Annuaire (back-office)",
        description: "Adhérents (personnes morales et physiques) avec filtres.",
    })
    @Roles(...LIRE.annuaire)
    @Get("directory")
    annuaire(@Query() q: AnnuaireQueryDto, @UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.annuaire(q, user);
    }

    @ApiOperation({ summary: "Fiche annuaire d'un adhérent" })
    @Roles(...LIRE.annuaire)
    @Get("directory/:id")
    ficheAnnuaire(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.fiche(id, user);
    }
}
