import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Post, Query, Res } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import { ECRIRE, LIRE } from "../../common/constants/permissions";
import { Roles, UtilisateurConnecte, UtilisateurCourant } from "../../common/decorators/auth.decorators";
import { RapportQueryDto, TraitementRapportDto } from "./dto/reports.dto";
import { ReportsService } from "./reports.service";

@ApiTags("Admin · Rapports des OPH")
@ApiBearerAuth()
@Controller("admin/reports")
@Roles(...LIRE.rapports)
export class ReportsController {
    constructor(private readonly service: ReportsService) {}

    @ApiOperation({ summary: "Rapports déposés par les OPH", description: "Responsable de délégation : uniquement les OPH de sa délégation." })
    @Get()
    liste(@Query() q: RapportQueryDto, @UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.liste(q, user);
    }

    @ApiOperation({ summary: "Détail d'un rapport" })
    @Get(":id")
    detail(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.detail(id, user);
    }

    @ApiOperation({ summary: "Traiter un rapport", description: "EN_LECTURE, VALIDE, ou A_COMPLETER avec commentaire. L'OPH est notifiée par e-mail." })
    @Roles(...ECRIRE.rapports)
    @Post(":id/review")
    @HttpCode(HttpStatus.OK)
    traiter(@Param("id", ParseIntPipe) id: number, @Body() dto: TraitementRapportDto, @UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.traiter(id, dto, user);
    }

    @ApiOperation({ summary: "Télécharger le fichier du rapport" })
    @Get(":id/download")
    telecharger(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() user: UtilisateurConnecte, @Res() res: Response) {
        return this.service.telecharger(id, user, res);
    }

    @ApiOperation({ summary: "Télécharger une pièce jointe du rapport" })
    @Get(":id/attachments/:pieceId/download")
    telechargerPiece(
        @Param("id", ParseIntPipe) id: number,
        @Param("pieceId", ParseIntPipe) pieceId: number,
        @UtilisateurCourant() user: UtilisateurConnecte,
        @Res() res: Response,
    ) {
        return this.service.telechargerPiece(id, pieceId, user, res);
    }
}
