import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, Put, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ECRIRE, LIRE } from "../../common/constants/permissions";
import { Roles, UtilisateurConnecte, UtilisateurCourant } from "../../common/decorators/auth.decorators";
import { CabinetService } from "./cabinet.service";
import {
    CabinetInfosDto, DevisDto, DevisQueryDto, DevisTraitementDto, ExpertiseDto, ExpertiseMajDto,
    FormationDto, FormationMajDto, FormationQueryDto,
} from "./dto/cabinet.dto";

/** Espace CAPH-CI → Cabinet de conseil : services, formations, devis, informations. Le catalogue est un document (Documents & Ressources). */
@ApiTags("Admin · Cabinet de conseil")
@ApiBearerAuth()
@Controller("admin/consulting")
@Roles(...LIRE.cabinet)
export class CabinetController {
    constructor(private readonly service: CabinetService) {}

    // ─── Informations ───
    @ApiOperation({ summary: "Informations du cabinet", description: "Présentation, mission, coordonnées, horaires, image : affichées sur la page Cabinet du site." })
    @Get("infos")
    infos() {
        return this.service.infos();
    }
    @ApiOperation({ summary: "Enregistrer les informations du cabinet" })
    @Roles(...ECRIRE.cabinet)
    @Put("infos")
    enregistrerInfos(@Body() dto: CabinetInfosDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.enregistrerInfos(dto, u);
    }

    // ─── Services ───
    @ApiOperation({ summary: "Services du cabinet (expertises)" })
    @Get("services")
    expertises() {
        return this.service.expertises();
    }
    @ApiOperation({ summary: "Ajouter un service" })
    @Roles(...ECRIRE.cabinet)
    @Post("services")
    creerExpertise(@Body() dto: ExpertiseDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.creerExpertise(dto, u);
    }
    @ApiOperation({ summary: "Modifier un service" })
    @Roles(...ECRIRE.cabinet)
    @Patch("services/:id")
    modifierExpertise(@Param("id", ParseIntPipe) id: number, @Body() dto: ExpertiseMajDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.modifierExpertise(id, dto, u);
    }
    @ApiOperation({ summary: "Archiver un service", description: "Il n'est plus affiché sur le site ni proposé dans les formulaires." })
    @Roles(...ECRIRE.cabinet)
    @Post("services/:id/archive")
    archiverExpertise(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.activerExpertise(id, false, u);
    }
    @ApiOperation({ summary: "Réactiver un service" })
    @Roles(...ECRIRE.cabinet)
    @Post("services/:id/reactivate")
    reactiverExpertise(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.activerExpertise(id, true, u);
    }
    @ApiOperation({ summary: "Supprimer un service", description: "Refusé s'il est lié à des formations ou des devis : archivez-le plutôt." })
    @Roles(...ECRIRE.cabinet)
    @Delete("services/:id")
    @HttpCode(HttpStatus.NO_CONTENT)
    supprimerExpertise(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.supprimerExpertise(id, u);
    }

    // ─── Formations ───
    @ApiOperation({ summary: "Formations du cabinet" })
    @Get("trainings")
    formations(@Query() q: FormationQueryDto) {
        return this.service.formations(q);
    }
    @ApiOperation({ summary: "Détail d'une formation" })
    @Get("trainings/:id")
    formation(@Param("id", ParseIntPipe) id: number) {
        return this.service.formation(id);
    }
    @ApiOperation({ summary: "Ajouter une formation" })
    @Roles(...ECRIRE.cabinet)
    @Post("trainings")
    creerFormation(@Body() dto: FormationDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.creerFormation(dto, u);
    }
    @ApiOperation({ summary: "Modifier une formation", description: "Dont publication / archivage via le statut." })
    @Roles(...ECRIRE.cabinet)
    @Patch("trainings/:id")
    modifierFormation(@Param("id", ParseIntPipe) id: number, @Body() dto: FormationMajDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.modifierFormation(id, dto, u);
    }
    @ApiOperation({ summary: "Supprimer une formation", description: "Refusé s'il y a des inscriptions : archivez-la plutôt." })
    @Roles(...ECRIRE.cabinet)
    @Delete("trainings/:id")
    @HttpCode(HttpStatus.NO_CONTENT)
    supprimerFormation(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.supprimerFormation(id, u);
    }

    // ─── Devis ───
    @ApiOperation({ summary: "Demandes de devis" })
    @Get("quotes")
    devis(@Query() q: DevisQueryDto) {
        return this.service.devis(q);
    }
    @ApiOperation({ summary: "Détail d'une demande de devis" })
    @Get("quotes/:id")
    unDevis(@Param("id", ParseIntPipe) id: number) {
        return this.service.unDevis(id);
    }
    @ApiOperation({ summary: "Saisir une demande de devis", description: "Saisie manuelle (ex. demande reçue par téléphone)." })
    @Roles(...ECRIRE.cabinet)
    @Post("quotes")
    creerDevis(@Body() dto: DevisDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.creerDevis(dto, u);
    }
    @ApiOperation({ summary: "Traiter une demande de devis", description: "Statut et note interne." })
    @Roles(...ECRIRE.cabinet)
    @Patch("quotes/:id")
    traiterDevis(@Param("id", ParseIntPipe) id: number, @Body() dto: DevisTraitementDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.traiterDevis(id, dto, u);
    }
}
