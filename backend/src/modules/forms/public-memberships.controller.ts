import { Body, Controller, Get, HttpCode, HttpStatus, Post, UploadedFiles, UseInterceptors } from "@nestjs/common";
import { FilesInterceptor } from "@nestjs/platform-express";
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { Public } from "../../common/decorators/auth.decorators";
import { LIMITE_STRICTE } from "../auth/auth.utils";
import { TAILLE_MAX } from "../uploads/uploads.constants";
import { ComplementMultipartDto, DepotMultipartDto, SuiviDemandeDto } from "./dto/public-memberships.dto";
import { PIECES_MAX } from "./public-memberships.constants";
import { PublicMembershipsService } from "./public-memberships.service";

const MULTIPART = {
    schema: {
        type: "object",
        properties: {
            donnees: { type: "string", description: "Formulaire en JSON (DemandeAdhesionPubliqueDto)" },
            typesPieces: { type: "string", description: "Liste JSON des types de pièces, dans l'ordre des fichiers" },
            pieces: { type: "array", items: { type: "string", format: "binary" } },
        },
    },
};

@ApiTags("Public · Adhésion")
@Public()
@Controller("public/membership-requests")
export class PublicMembershipsController {
    constructor(private readonly service: PublicMembershipsService) {}

    @ApiOperation({ summary: "Pièces à joindre, selon le type de demandeur" })
    @Get("requirements")
    exigences() {
        return this.service.exigences();
    }

    @ApiOperation({
        summary: "Déposer une demande d'adhésion",
        description: "multipart/form-data : donnees (JSON), pieces (fichiers, 10 max), typesPieces (JSON). Renvoie le n° de dossier.",
    })
    @ApiConsumes("multipart/form-data")
    @ApiBody(MULTIPART)
    @Throttle(LIMITE_STRICTE)
    @Post()
    @UseInterceptors(FilesInterceptor("pieces", PIECES_MAX, { limits: { fileSize: TAILLE_MAX } }))
    deposer(@Body() corps: DepotMultipartDto, @UploadedFiles() fichiers: Express.Multer.File[]) {
        return this.service.deposer(corps, fichiers);
    }

    @ApiOperation({ summary: "Suivre un dossier", description: "N° de dossier + e-mail indiqué dans la demande." })
    @Throttle(LIMITE_STRICTE)
    @Post("track")
    @HttpCode(HttpStatus.OK)
    suivre(@Body() dto: SuiviDemandeDto) {
        return this.service.suivre(dto);
    }

    @ApiOperation({
        summary: "Apporter un complément",
        description: "Quand la CAPH-CI a demandé un complément : nouvelles pièces et/ou message. Le dossier repasse en vérification.",
    })
    @ApiConsumes("multipart/form-data")
    @Throttle(LIMITE_STRICTE)
    @Post("complement")
    @HttpCode(HttpStatus.OK)
    @UseInterceptors(FilesInterceptor("pieces", PIECES_MAX, { limits: { fileSize: TAILLE_MAX } }))
    completer(@Body() dto: ComplementMultipartDto, @UploadedFiles() fichiers: Express.Multer.File[]) {
        return this.service.completer(dto, fichiers);
    }
}
