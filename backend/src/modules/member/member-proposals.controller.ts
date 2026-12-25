import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, Query, Res, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiParam, ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import { Roles, UtilisateurConnecte, UtilisateurCourant } from "../../common/decorators/auth.decorators";
import { TAILLE_MAX } from "../uploads/uploads.constants";
import {
    ActualiteMembreDto,
    ActualiteMembreMajDto,
    DocumentMembreDto,
    DocumentMembreMajDto,
    EvenementMembreDto,
    EvenementMembreMajDto,
    OpportuniteMembreDto,
    OpportuniteMembreMajDto,
    ProjetMembreDto,
    ProjetMembreMajDto,
    PropositionQueryDto,
} from "./dto/member.dto";
import { MEMBRES, TYPES_PROPOSITION } from "./member.constants";
import { MemberProposalsService } from "./member-proposals.service";

const TYPE = { name: "type", enum: TYPES_PROPOSITION as unknown as string[], description: "news | projects | opportunities | events | documents" };
const FICHIER = { schema: { type: "object", required: ["fichier"], properties: { fichier: { type: "string", format: "binary" } } } };

/**
 * Propositions de l'OPH : brouillon → soumise (EN_ATTENTE) → validée et publiée, ou refusée (modifiable puis re-soumise).
 * La validation se fait dans l'espace OPH du back-office (/admin/submissions/...).
 */
@ApiTags("Espace membres · Propositions")
@ApiBearerAuth()
@Controller("member/proposals")
@Roles(...MEMBRES.redaction, ...MEMBRES.propositions)
export class MemberProposalsController {
    constructor(private readonly service: MemberProposalsService) {}

    // ─── Création et modification (un DTO par type) ───

    @ApiOperation({ summary: "Proposer une actualité (brouillon)" })
    @Roles(...MEMBRES.redaction)
    @Post("news")
    creerActualite(@Body() dto: ActualiteMembreDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.creer("news", dto, u);
    }

    @ApiOperation({ summary: "Modifier une actualité proposée" })
    @Roles(...MEMBRES.redaction)
    @Patch("news/:id")
    modifierActualite(@Param("id", ParseIntPipe) id: number, @Body() dto: ActualiteMembreMajDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.modifier("news", id, dto, u);
    }

    @ApiOperation({ summary: "Proposer un projet (brouillon)" })
    @Roles(...MEMBRES.propositions)
    @Post("projects")
    creerProjet(@Body() dto: ProjetMembreDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.creer("projects", dto, u);
    }

    @ApiOperation({ summary: "Modifier un projet proposé" })
    @Roles(...MEMBRES.propositions)
    @Patch("projects/:id")
    modifierProjet(@Param("id", ParseIntPipe) id: number, @Body() dto: ProjetMembreMajDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.modifier("projects", id, dto, u);
    }

    @ApiOperation({ summary: "Proposer une opportunité (brouillon)" })
    @Roles(...MEMBRES.propositions)
    @Post("opportunities")
    creerOpportunite(@Body() dto: OpportuniteMembreDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.creer("opportunities", dto, u);
    }

    @ApiOperation({ summary: "Modifier une opportunité proposée" })
    @Roles(...MEMBRES.propositions)
    @Patch("opportunities/:id")
    modifierOpportunite(@Param("id", ParseIntPipe) id: number, @Body() dto: OpportuniteMembreMajDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.modifier("opportunities", id, dto, u);
    }

    @ApiOperation({ summary: "Proposer un événement pour l'agenda (brouillon)" })
    @Roles(...MEMBRES.redaction)
    @Post("events")
    creerEvenement(@Body() dto: EvenementMembreDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.creer("events", dto, u);
    }

    @ApiOperation({ summary: "Modifier un événement proposé" })
    @Roles(...MEMBRES.redaction)
    @Patch("events/:id")
    modifierEvenement(@Param("id", ParseIntPipe) id: number, @Body() dto: EvenementMembreMajDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.modifier("events", id, dto, u);
    }

    @ApiOperation({ summary: "Proposer un document (brouillon)", description: "Fichier déposé au préalable avec POST /member/uploads (privé)." })
    @Roles(...MEMBRES.propositions)
    @Post("documents")
    creerDocument(@Body() dto: DocumentMembreDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.creer("documents", dto, u);
    }

    @ApiOperation({ summary: "Modifier un document proposé" })
    @Roles(...MEMBRES.propositions)
    @Patch("documents/:id")
    modifierDocument(@Param("id", ParseIntPipe) id: number, @Body() dto: DocumentMembreMajDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.modifier("documents", id, dto, u);
    }

    @ApiOperation({ summary: "Télécharger un document proposé par mon OPH" })
    @Roles(...MEMBRES.propositions)
    @Get("documents/:id/download")
    telechargerDocument(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte, @Res() res: Response) {
        return this.service.telechargerDocument(id, u, res);
    }

    @ApiOperation({ summary: "Prévisualiser un document proposé par mon OPH", description: "Affiche le fichier dans le navigateur (PDF et images uniquement, 415 sinon). Ne compte pas comme un téléchargement ; prévu pour une iframe ou une balise img." })
    @Roles(...MEMBRES.propositions)
    @Get("documents/:id/preview")
    previsualiserDocument(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte, @Res() res: Response) {
        return this.service.telechargerDocument(id, u, res, true);
    }

    // ─── Routes communes à tous les types ───

    @ApiOperation({ summary: "Mes propositions", description: "Filtre statutValidation : BROUILLON, EN_ATTENTE, VALIDEE, REFUSEE." })
    @ApiParam(TYPE)
    @Get(":type")
    liste(@Param("type") type: string, @Query() q: PropositionQueryDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.liste(type, q, u);
    }

    @ApiOperation({ summary: "Détail d'une proposition" })
    @ApiParam(TYPE)
    @Get(":type/:id")
    detail(@Param("type") type: string, @Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.detail(type, id, u);
    }

    @ApiOperation({ summary: "Soumettre à la CAPH-CI pour validation", description: "Depuis un brouillon ou après un refus." })
    @ApiParam(TYPE)
    @Post(":type/:id/submit")
    @HttpCode(HttpStatus.OK)
    soumettre(@Param("type") type: string, @Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.soumettre(type, id, u);
    }

    @ApiOperation({ summary: "Supprimer une proposition", description: "Uniquement un brouillon ou une proposition refusée." })
    @ApiParam(TYPE)
    @Delete(":type/:id")
    @HttpCode(HttpStatus.NO_CONTENT)
    supprimer(@Param("type") type: string, @Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.supprimer(type, id, u);
    }

    // ─── Pièces jointes (news, projects) ───

    @ApiOperation({ summary: "Ajouter une pièce jointe (actualités et projets)", description: "multipart/form-data, champ fichier. 10 maximum." })
    @ApiConsumes("multipart/form-data")
    @ApiBody(FICHIER)
    @Post(":type/:id/attachments")
    @UseInterceptors(FileInterceptor("fichier", { limits: { fileSize: TAILLE_MAX } }))
    ajouterPiece(
        @Param("type") type: string,
        @Param("id", ParseIntPipe) id: number,
        @UploadedFile() fichier: Express.Multer.File,
        @UtilisateurCourant() u: UtilisateurConnecte,
    ) {
        return this.service.ajouterPiece(type, id, fichier, u);
    }

    @ApiOperation({ summary: "Supprimer une pièce jointe" })
    @Delete(":type/:id/attachments/:pieceId")
    @HttpCode(HttpStatus.NO_CONTENT)
    supprimerPiece(
        @Param("type") type: string,
        @Param("id", ParseIntPipe) id: number,
        @Param("pieceId", ParseIntPipe) pieceId: number,
        @UtilisateurCourant() u: UtilisateurConnecte,
    ) {
        return this.service.supprimerPiece(type, id, pieceId, u);
    }

    @ApiOperation({ summary: "Télécharger une pièce jointe" })
    @Get(":type/:id/attachments/:pieceId/download")
    telechargerPiece(
        @Param("type") type: string,
        @Param("id", ParseIntPipe) id: number,
        @Param("pieceId", ParseIntPipe) pieceId: number,
        @UtilisateurCourant() u: UtilisateurConnecte,
        @Res() res: Response,
    ) {
        return this.service.telechargerPiece(type, id, pieceId, u, res);
    }

    @ApiOperation({ summary: "Prévisualiser une pièce jointe", description: "Affiche la pièce jointe dans le navigateur (PDF et images uniquement, 415 sinon)." })
    @Get(":type/:id/attachments/:pieceId/preview")
    previsualiserPiece(
        @Param("type") type: string,
        @Param("id", ParseIntPipe) id: number,
        @Param("pieceId", ParseIntPipe) pieceId: number,
        @UtilisateurCourant() u: UtilisateurConnecte,
        @Res() res: Response,
    ) {
        return this.service.telechargerPiece(type, id, pieceId, u, res, true);
    }
}
