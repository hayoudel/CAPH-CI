import { BadRequestException, Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { UtilisateurConnecte } from "../../common/decorators/auth.decorators";
import { SEL } from "../../common/utils/content.helpers";
import { paginer, recherche, resultat } from "../../common/utils/pagination";
import { slugUnique } from "../../common/utils/slug";
import { PrismaService } from "../../prisma/prisma.service";
import { ActivityLogService } from "../activity-log/activity-log.service";
import { UploadsService } from "../uploads/uploads.service";
import { AlbumDto, AlbumMajDto, MediaDto, MediaMajDto, MediaQueryDto } from "./dto/media-library.dto";

@Injectable()
export class MediaLibraryService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly journal: ActivityLogService,
        private readonly uploads: UploadsService,
    ) {}

    async medias(q: MediaQueryDto) {
        const { skip, take, page, limit } = paginer(q);
        const where: Prisma.MediaWhereInput = { type: q.type, albumId: q.albumId, OR: recherche(q.q, ["titre", "legende", "texteAlternatif"]) };
        const [items, total] = await this.prisma.$transaction([
            this.prisma.media.findMany({
                where,
                include: { album: { select: { id: true, titre: true } }, projet: { select: { id: true, titre: true } }, auteur: SEL.personne },
                orderBy: { createdAt: "desc" },
                skip,
                take,
            }),
            this.prisma.media.count({ where }),
        ]);
        return resultat(items, total, page, limit);
    }

    async creerMedia(dto: MediaDto, user: UtilisateurConnecte) {
        this.verifierUrl(dto.url);
        const m = await this.prisma.media.create({ data: { ...dto, texteAlternatif: dto.texteAlternatif ?? "", auteurId: user.id } });
        await this.tracer(user, `Ajout ${dto.type === "PHOTO" ? "de la photo" : "de la vidéo"} « ${m.titre} »`, m.id);
        return m;
    }

    async modifierMedia(id: number, dto: MediaMajDto, user: UtilisateurConnecte) {
        if (dto.url) this.verifierUrl(dto.url);
        const m = await this.prisma.media.update({ where: { id }, data: dto });
        await this.tracer(user, `Modification du média « ${m.titre} »`, id);
        return m;
    }

    async supprimerMedia(id: number, user: UtilisateurConnecte) {
        const m = await this.prisma.media.delete({ where: { id } });
        if (m.url.startsWith("/uploads/")) await this.uploads.supprimer(m.url);
        await this.uploads.supprimer(m.sousTitresUrl);
        await this.tracer(user, `Suppression du média « ${m.titre} »`, id);
    }

    albums() {
        return this.prisma.album.findMany({
            include: { _count: { select: { medias: true } }, projet: { select: { id: true, titre: true } } },
            orderBy: [{ date: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
        });
    }

    async creerAlbum(dto: AlbumDto, user: UtilisateurConnecte) {
        const slug = await slugUnique(dto.titre, async (s) => !!(await this.prisma.album.findUnique({ where: { slug: s } })));
        const a = await this.prisma.album.create({ data: { ...dto, slug } });
        await this.tracer(user, `Création de la galerie « ${a.titre} »`, a.id);
        return a;
    }

    async modifierAlbum(id: number, dto: AlbumMajDto, user: UtilisateurConnecte) {
        const a = await this.prisma.album.update({ where: { id }, data: dto });
        await this.tracer(user, `Modification de la galerie « ${a.titre} »`, id);
        return a;
    }

    async supprimerAlbum(id: number, user: UtilisateurConnecte) {
        const a = await this.prisma.album.delete({ where: { id } }); // les médias restent, sans galerie
        await this.tracer(user, `Suppression de la galerie « ${a.titre} »`, id);
    }

    private verifierUrl(url: string) {
        if (!url.startsWith("/uploads/") && !/^https:\/\//.test(url)) throw new BadRequestException("Fichier ou lien invalide.");
    }

    private tracer(user: UtilisateurConnecte, action: string, id: number) {
        return this.journal.enregistrer({ userId: user.id, utilisateurNom: user.nomComplet, module: "Médiathèque", action, elementId: id });
    }
}
