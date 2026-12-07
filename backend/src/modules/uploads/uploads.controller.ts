import { Controller, DefaultValuePipe, ParseBoolPipe, Post, Query, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ROLES_MEMBRES, ROLES_PERSONNEL } from "../../common/constants/roles";
import { Roles } from "../../common/decorators/auth.decorators";
import { TAILLE_MAX } from "./uploads.constants";
import { UploadsService } from "./uploads.service";

@ApiTags("Fichiers")
@ApiBearerAuth()
@Controller()
export class UploadsController {
    constructor(private readonly uploads: UploadsService) {}

    /** ?prive=true pour les documents à accès restreint (documents internes, pièces d'adhésion, rapports). */
    @ApiConsumes("multipart/form-data")
    @ApiBody({
        schema: {
            type: "object",
            required: ["file"],
            properties: { file: { type: "string", format: "binary" } },
        },
    })
    @ApiOperation({
        summary: "Envoyer un fichier (back-office)",
        description: "multipart/form-data, champ file. ?prive=true pour un document non public. Renvoie l'URL à enregistrer.",
    })
    @Post("admin/uploads")
    @Roles(...ROLES_PERSONNEL)
    @UseInterceptors(FileInterceptor("fichier", { limits: { fileSize: TAILLE_MAX } }))
    admin(@UploadedFile() fichier: Express.Multer.File, @Query("prive", new DefaultValuePipe(false), ParseBoolPipe) prive: boolean) {
        return this.uploads.enregistrer(fichier, prive);
    }

    /** Les membres déposent toujours en privé (rapports, pièces). Images d'actualités proposées : public. */
    @ApiConsumes("multipart/form-data")
    @ApiBody({
        schema: {
            type: "object",
            required: ["file"],
            properties: { file: { type: "string", format: "binary" } },
        },
    })
    @ApiOperation({
        summary: "Envoyer un fichier (espace membre)",
        description: "multipart/form-data, champ file. Rapports et pièces privées.",
    })
    @Post("member/uploads")
    @Roles(...ROLES_MEMBRES)
    @UseInterceptors(FileInterceptor("fichier", { limits: { fileSize: TAILLE_MAX } }))
    membre(@UploadedFile() fichier: Express.Multer.File, @Query("prive", new DefaultValuePipe(true), ParseBoolPipe) prive: boolean) {
        return this.uploads.enregistrer(fichier, prive);
    }
}
