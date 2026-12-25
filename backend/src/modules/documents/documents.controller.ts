import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query, Res } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import { ECRIRE, LIRE } from "../../common/constants/permissions";
import { Roles, UtilisateurConnecte, UtilisateurCourant } from "../../common/decorators/auth.decorators";
import { DocumentsService } from "./documents.service";
import { DocumentDto, DocumentMajDto, DocumentQueryDto } from "./dto/documents.dto";

@ApiTags("Admin · Documents")
@ApiBearerAuth()
@Controller("admin/documents")
@Roles(...LIRE.documents)
export class DocumentsController {
    constructor(private readonly service: DocumentsService) {}
    @ApiOperation({
        summary: "Liste des documents",
        description: "Documents publics, réservés aux membres ou internes.",
    })
    @Get()
    liste(@Query() q: DocumentQueryDto) {
        return this.service.liste(q);
    }
    @ApiOperation({ summary: "Détail d'un document" })
    @Get(":id")
    detail(@Param("id", ParseIntPipe) id: number) {
        return this.service.detail(id);
    }
    @ApiOperation({
        summary: "Télécharger un document",
        description: "Quelle que soit sa visibilité.",
    })
    @Get(":id/download")
    telecharger(@Param("id", ParseIntPipe) id: number, @Res() res: Response) {
        return this.service.telecharger(id, res);
    }

    @ApiOperation({ summary: "Prévisualiser un document", description: "Affiche le fichier dans le navigateur (PDF et images uniquement, 415 sinon). Ne compte pas comme un téléchargement ; prévu pour une iframe ou une balise img." })
    @Get(":id/preview")
    previsualiser(@Param("id", ParseIntPipe) id: number, @Res() res: Response) {
        return this.service.telecharger(id, res, true);
    }
    @ApiOperation({
        summary: "Ajouter un document",
        description: "Le fichier est envoyé avant via POST /admin/uploads?prive=true.",
    })
    @Roles(...ECRIRE.documents)
    @Post()
    creer(@Body() dto: DocumentDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.creer(dto, u);
    }
    @ApiOperation({ summary: "Modifier un document" })
    @Roles(...ECRIRE.documents)
    @Patch(":id")
    modifier(@Param("id", ParseIntPipe) id: number, @Body() dto: DocumentMajDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.modifier(id, dto, u);
    }
    @ApiOperation({
        summary: "Supprimer un document",
        description: "Supprime aussi le fichier.",
    })
    @Roles(...ECRIRE.documents)
    @Delete(":id")
    @HttpCode(204)
    supprimer(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.supprimer(id, u);
    }
}
