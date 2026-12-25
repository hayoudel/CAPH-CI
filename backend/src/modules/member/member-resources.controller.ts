import { Controller, Get, Param, ParseIntPipe, Query, Res } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import { Roles, UtilisateurConnecte, UtilisateurCourant } from "../../common/decorators/auth.decorators";
import { DocumentsMembreQueryDto, EvenementsMembreQueryDto, OpportunitesMembreQueryDto } from "./dto/member.dto";
import { MEMBRES } from "./member.constants";
import { MemberResourcesService } from "./member-resources.service";

@ApiTags("Espace membres · Ressources")
@ApiBearerAuth()
@Controller("member")
@Roles(...MEMBRES.tous)
export class MemberResourcesController {
    constructor(private readonly service: MemberResourcesService) {}

    @ApiOperation({ summary: "Opportunités publiées", description: "Y compris les opportunités réservées aux membres." })
    @Get("opportunities")
    opportunites(@Query() q: OpportunitesMembreQueryDto) {
        return this.service.opportunites(q);
    }

    @ApiOperation({ summary: "Détail d'une opportunité publiée" })
    @Get("opportunities/:id")
    opportunite(@Param("id", ParseIntPipe) id: number) {
        return this.service.opportunite(id);
    }

    @ApiOperation({ summary: "Agenda", description: "Événements à venir (passes=true : événements passés)." })
    @Get("events")
    evenements(@Query() q: EvenementsMembreQueryDto) {
        return this.service.evenements(q);
    }

    @ApiOperation({ summary: "Détail d'un événement publié" })
    @Get("events/:id")
    evenement(@Param("id", ParseIntPipe) id: number) {
        return this.service.evenement(id);
    }

    @ApiOperation({ summary: "Documents & ressources", description: "Documents publics et documents réservés aux membres." })
    @Get("documents")
    documents(@Query() q: DocumentsMembreQueryDto) {
        return this.service.documents(q);
    }

    @ApiOperation({ summary: "Télécharger un document" })
    @Get("documents/:id/download")
    telecharger(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() user: UtilisateurConnecte, @Res() res: Response) {
        return this.service.telechargerDocument(id, user, res);
    }

    @ApiOperation({ summary: "Prévisualiser un document", description: "Affiche le fichier dans le navigateur (PDF et images uniquement, 415 sinon). Ne compte pas comme un téléchargement ; prévu pour une iframe ou une balise img." })
    @Get("documents/:id/preview")
    previsualiser(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() user: UtilisateurConnecte, @Res() res: Response) {
        return this.service.telechargerDocument(id, user, res, true);
    }
}
