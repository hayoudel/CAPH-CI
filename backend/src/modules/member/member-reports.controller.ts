import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, Query, Res, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import { Roles, UtilisateurConnecte, UtilisateurCourant } from "../../common/decorators/auth.decorators";
import { TAILLE_MAX } from "../uploads/uploads.constants";
import { RapportMembreDto, RapportMembreMajDto, RapportsMembreQueryDto } from "./dto/member.dto";
import { MEMBRES } from "./member.constants";
import { MemberReportsService } from "./member-reports.service";

@ApiTags("Espace membres · Rapports")
@ApiBearerAuth()
@Controller("member/reports")
@Roles(...MEMBRES.rapports)
export class MemberReportsController {
    constructor(private readonly service: MemberReportsService) {}

    @ApiOperation({ summary: "Rapports de mon OPH", description: "Selon le rôle : rapports d'activité et/ou financiers." })
    @Get()
    liste(@Query() q: RapportsMembreQueryDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.liste(q, u);
    }

    @ApiOperation({ summary: "Détail d'un rapport" })
    @Get(":id")
    detail(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.detail(id, u);
    }

    @ApiOperation({ summary: "Déposer un rapport", description: "Fichier déposé au préalable avec POST /member/uploads (privé)." })
    @Post()
    creer(@Body() dto: RapportMembreDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.creer(dto, u);
    }

    @ApiOperation({ summary: "Modifier un rapport", description: "Avant sa lecture, ou pour répondre à une demande de complément." })
    @Patch(":id")
    modifier(@Param("id", ParseIntPipe) id: number, @Body() dto: RapportMembreMajDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.modifier(id, dto, u);
    }

    @ApiOperation({ summary: "Supprimer un rapport (statut « Soumis » uniquement)" })
    @Delete(":id")
    @HttpCode(HttpStatus.NO_CONTENT)
    supprimer(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.supprimer(id, u);
    }

    @ApiOperation({ summary: "Télécharger le fichier du rapport" })
    @Get(":id/download")
    telecharger(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte, @Res() res: Response) {
        return this.service.telecharger(id, u, res);
    }

    @ApiOperation({ summary: "Prévisualiser le fichier du rapport", description: "Affiche le fichier dans le navigateur (PDF et images uniquement, 415 sinon). Ne compte pas comme un téléchargement ; prévu pour une iframe ou une balise img." })
    @Get(":id/preview")
    previsualiser(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte, @Res() res: Response) {
        return this.service.telecharger(id, u, res, true);
    }

    @ApiOperation({ summary: "Ajouter une pièce jointe", description: "multipart/form-data, champ fichier. 10 maximum." })
    @ApiConsumes("multipart/form-data")
    @ApiBody({ schema: { type: "object", required: ["fichier"], properties: { fichier: { type: "string", format: "binary" } } } })
    @Post(":id/attachments")
    @UseInterceptors(FileInterceptor("fichier", { limits: { fileSize: TAILLE_MAX } }))
    ajouterPiece(@Param("id", ParseIntPipe) id: number, @UploadedFile() fichier: Express.Multer.File, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.ajouterPiece(id, fichier, u);
    }

    @ApiOperation({ summary: "Supprimer une pièce jointe" })
    @Delete(":id/attachments/:pieceId")
    @HttpCode(HttpStatus.NO_CONTENT)
    supprimerPiece(@Param("id", ParseIntPipe) id: number, @Param("pieceId", ParseIntPipe) pieceId: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.supprimerPiece(id, pieceId, u);
    }

    @ApiOperation({ summary: "Télécharger une pièce jointe" })
    @Get(":id/attachments/:pieceId/download")
    telechargerPiece(
        @Param("id", ParseIntPipe) id: number,
        @Param("pieceId", ParseIntPipe) pieceId: number,
        @UtilisateurCourant() u: UtilisateurConnecte,
        @Res() res: Response,
    ) {
        return this.service.telechargerPiece(id, pieceId, u, res);
    }

    @ApiOperation({ summary: "Prévisualiser une pièce jointe", description: "Affiche la pièce jointe dans le navigateur (PDF et images uniquement, 415 sinon)." })
    @Get(":id/attachments/:pieceId/preview")
    previsualiserPiece(
        @Param("id", ParseIntPipe) id: number,
        @Param("pieceId", ParseIntPipe) pieceId: number,
        @UtilisateurCourant() u: UtilisateurConnecte,
        @Res() res: Response,
    ) {
        return this.service.telechargerPiece(id, pieceId, u, res, true);
    }
}
