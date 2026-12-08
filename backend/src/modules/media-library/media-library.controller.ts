import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ECRIRE, LIRE } from "../../common/constants/permissions";
import { Roles, UtilisateurConnecte, UtilisateurCourant } from "../../common/decorators/auth.decorators";
import { AlbumDto, AlbumMajDto, MediaDto, MediaMajDto, MediaQueryDto } from "./dto/media-library.dto";
import { MediaLibraryService } from "./media-library.service";

@ApiTags("Admin · Médiathèque")
@ApiBearerAuth()
@Controller("admin/media-library")
@Roles(...LIRE.mediatheque)
export class MediaLibraryController {
    constructor(private readonly service: MediaLibraryService) {}
    @ApiOperation({ summary: "Liste des médias" })
    @Get("media")
    medias(@Query() q: MediaQueryDto) {
        return this.service.medias(q);
    }
    @ApiOperation({
        summary: "Ajouter un média",
        description: "Photo, vidéo ou audio (texte alternatif obligatoire pour les images).",
    })
    @Roles(...ECRIRE.mediatheque)
    @Post("media")
    creerMedia(@Body() dto: MediaDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.creerMedia(dto, u);
    }
    @ApiOperation({ summary: "Modifier un média" })
    @Roles(...ECRIRE.mediatheque)
    @Patch("media/:id")
    modifierMedia(@Param("id", ParseIntPipe) id: number, @Body() dto: MediaMajDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.modifierMedia(id, dto, u);
    }
    @ApiOperation({ summary: "Supprimer un média" })
    @Roles(...ECRIRE.mediatheque)
    @Delete("media/:id")
    @HttpCode(204)
    supprimerMedia(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.supprimerMedia(id, u);
    }
    @ApiOperation({ summary: "Liste des galeries" })
    @Get("albums")
    albums() {
        return this.service.albums();
    }
    @ApiOperation({ summary: "Créer une galerie" })
    @Roles(...ECRIRE.mediatheque)
    @Post("albums")
    creerAlbum(@Body() dto: AlbumDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.creerAlbum(dto, u);
    }
    @ApiOperation({ summary: "Modifier une galerie" })
    @Roles(...ECRIRE.mediatheque)
    @Patch("albums/:id")
    modifierAlbum(@Param("id", ParseIntPipe) id: number, @Body() dto: AlbumMajDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.modifierAlbum(id, dto, u);
    }
    @ApiOperation({ summary: "Supprimer une galerie" })
    @Roles(...ECRIRE.mediatheque)
    @Delete("albums/:id")
    @HttpCode(204)
    supprimerAlbum(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.supprimerAlbum(id, u);
    }
}
