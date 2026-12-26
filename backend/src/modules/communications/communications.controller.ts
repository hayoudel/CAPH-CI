import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ECRIRE, LIRE } from "../../common/constants/permissions";
import { Roles, UtilisateurConnecte, UtilisateurCourant } from "../../common/decorators/auth.decorators";
import { CommunicationsService } from "./communications.service";
import { CommunicationDto, CommunicationMajDto, CommunicationQueryDto } from "./dto/communications.dto";

@ApiTags("Admin · Communications")
@ApiBearerAuth()
@Controller("admin/communications")
@Roles(...LIRE.communications)
export class CommunicationsController {
    constructor(private readonly service: CommunicationsService) {}

    @ApiOperation({ summary: "Communications internes", description: "archivees=true : communications archivées." })
    @Get()
    liste(@Query() q: CommunicationQueryDto) {
        return this.service.liste(q);
    }

    @ApiOperation({
        summary: "Nouveaux membres (destinataires possibles)",
        description: "Derniers OPH actifs (personnes morales uniquement), du plus récent au plus ancien (30 par défaut, 100 maximum), pour cibler une communication. `q` recherche par dénomination, sigle ou numéro d'adhérent.",
    })
    @Get("nouveaux-membres")
    nouveauxMembres(@Query("q") q?: string, @Query("limite") limite?: string) {
        return this.service.nouveauxMembres(q, Number(limite) || 30);
    }

    @ApiOperation({ summary: "Détail et suivi de lecture", description: "Comptes destinataires, lus et non lus." })
    @Get(":id")
    detail(@Param("id", ParseIntPipe) id: number) {
        return this.service.detail(id);
    }

    @ApiOperation({ summary: "Envoyer une communication", description: "À tous les membres, à une délégation ou à un adhérent." })
    @Roles(...ECRIRE.communications)
    @Post()
    creer(@Body() dto: CommunicationDto, @UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.creer(dto, user);
    }

    @ApiOperation({ summary: "Modifier une communication" })
    @Roles(...ECRIRE.communications)
    @Patch(":id")
    modifier(@Param("id", ParseIntPipe) id: number, @Body() dto: CommunicationMajDto, @UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.modifier(id, dto, user);
    }

    @ApiOperation({ summary: "Archiver (masquée dans l'espace membres)" })
    @Roles(...ECRIRE.communications)
    @Post(":id/archive")
    @HttpCode(HttpStatus.OK)
    archiver(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.archiver(id, true, user);
    }

    @ApiOperation({ summary: "Restaurer une communication archivée" })
    @Roles(...ECRIRE.communications)
    @Post(":id/restore")
    @HttpCode(HttpStatus.OK)
    restaurer(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.archiver(id, false, user);
    }

    @ApiOperation({ summary: "Supprimer une communication" })
    @Roles(...ECRIRE.communications)
    @Delete(":id")
    @HttpCode(HttpStatus.NO_CONTENT)
    supprimer(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.supprimer(id, user);
    }
}
