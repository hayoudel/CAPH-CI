import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, Res } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import { ECRIRE, LIRE } from "../../common/constants/permissions";
import { Roles, UtilisateurConnecte, UtilisateurCourant } from "../../common/decorators/auth.decorators";
import { AdhesionQueryDto, DecisionDto, EtapeDto } from "./dto/memberships.dto";
import { MembershipsService } from "./memberships.service";

/** Données sensibles : réservé au Gestionnaire des adhésions (et à l'Administrateur général par héritage). */
@ApiTags("Admin · Demandes d'adhésion")
@ApiBearerAuth()
@Controller("admin/forms/memberships")
@Roles(...LIRE.adhesions)
export class MembershipsController {
    constructor(private readonly service: MembershipsService) {}
    @ApiOperation({
        summary: "Demandes d'adhésion",
        description: "Personnes physiques et morales, filtrables par statut et étape.",
    })
    @Get()
    liste(@Query() q: AdhesionQueryDto) {
        return this.service.liste(q);
    }
    @ApiOperation({
        summary: "Détail d'une demande d'adhésion",
        description: "Bulletin, pièces jointes et historique des étapes.",
    })
    @Get(":id")
    detail(@Param("id", ParseIntPipe) id: number) {
        return this.service.detail(id);
    }
    @ApiOperation({ summary: "Télécharger / visualiser une pièce jointe" })
    @Get(":id/attachments/:pieceId")
    piece(
        @Param("id", ParseIntPipe) id: number,
        @Param("pieceId", ParseIntPipe) pieceId: number,
        @Query("download") download: string | undefined,
        @Res() res: Response,
    ) {
        return this.service.piece(id, pieceId, res, download === "1");
    }
    @ApiOperation({
        summary: "Faire avancer la demande",
        description: "Étapes du circuit de validation (réception, vérification, examen…).",
    })
    @Roles(...ECRIRE.adhesions)
    @Post(":id/step")
    etape(@Param("id", ParseIntPipe) id: number, @Body() dto: EtapeDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.etape(id, dto, u);
    }
    @ApiOperation({
        summary: "Décision sur la demande",
        description: "Acceptation (crée l'adhérent et le compte, envoie l'invitation) ou refus motivé.",
    })
    @Roles(...ECRIRE.adhesions)
    @Post(":id/decision")
    decision(@Param("id", ParseIntPipe) id: number, @Body() dto: DecisionDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.decider(id, dto, u);
    }
}
