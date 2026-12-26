import { BadRequestException, Injectable } from "@nestjs/common";
import { Prisma, StatutPublication } from "@prisma/client";
import { UtilisateurConnecte } from "../../common/decorators/auth.decorators";
import { paginer, recherche, resultat } from "../../common/utils/pagination";
import { PrismaService } from "../../prisma/prisma.service";
import { ActivityLogService } from "../activity-log/activity-log.service";
import { PubliciteDto, PubliciteQueryDto } from "./dto/publicites.dto";

/** Champs exposés aux visiteurs du site (route publique). */
export const SELECT_POPUP = {
    id: true,
    type: true,
    imageUrl: true,
    texteAlternatif: true,
    texte: true,
    lienUrl: true,
    libelleLien: true,
    ordre: true,
    updatedAt: true,
} satisfies Prisma.PubliciteSelect;

@Injectable()
export class PublicitesService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly journal: ActivityLogService,
    ) {}

    async liste(q: PubliciteQueryDto) {
        const { skip, take, page, limit } = paginer(q);
        const where: Prisma.PubliciteWhereInput = { statut: q.statut, type: q.type, OR: recherche(q.q, ["titre", "texte"]) };
        const [items, total] = await this.prisma.$transaction([
            this.prisma.publicite.findMany({ where, orderBy: [{ ordre: "asc" }, { updatedAt: "desc" }], skip, take }),
            this.prisma.publicite.count({ where }),
        ]);
        return resultat(items, total, page, limit);
    }

    detail(id: number) {
        return this.prisma.publicite.findUniqueOrThrow({ where: { id } });
    }

    async creer(dto: PubliciteDto, user: UtilisateurConnecte) {
        const donnees = this.verifier(dto);
        const pub = await this.prisma.publicite.create({ data: { ...donnees, statut: dto.statut ?? "BROUILLON" } });
        await this.tracer(user, `Création de la publicité « ${pub.titre} »`, pub.id);
        return pub;
    }

    async modifier(id: number, dto: Partial<PubliciteDto>, user: UtilisateurConnecte) {
        const actuel = await this.prisma.publicite.findUniqueOrThrow({ where: { id } });
        const donnees = this.verifier({ ...actuel, ...dto } as PubliciteDto);
        const pub = await this.prisma.publicite.update({ where: { id }, data: { ...donnees, statut: dto.statut ?? actuel.statut } });
        await this.tracer(user, `Modification de la publicité « ${pub.titre} »`, id);
        return pub;
    }

    async statut(id: number, statut: StatutPublication, user: UtilisateurConnecte) {
        const pub = await this.prisma.publicite.update({ where: { id }, data: { statut } });
        const libelles: Record<string, string> = { PUBLIEE: "Publication", ARCHIVEE: "Archivage", BROUILLON: "Retour en brouillon" };
        await this.tracer(user, `${libelles[statut]} de la publicité « ${pub.titre} »`, id);
        return pub;
    }

    async supprimer(id: number, user: UtilisateurConnecte) {
        const pub = await this.prisma.publicite.delete({ where: { id } });
        await this.tracer(user, `Suppression de la publicité « ${pub.titre} »`, id);
    }

    /** Publicités à afficher maintenant : publiées et dans leur période d'affichage. */
    popupsActifs() {
        const maintenant = new Date();
        return this.prisma.publicite.findMany({
            where: {
                statut: "PUBLIEE",
                AND: [{ OR: [{ dateDebut: null }, { dateDebut: { lte: maintenant } }] }, { OR: [{ dateFin: null }, { dateFin: { gte: maintenant } }] }],
            },
            select: SELECT_POPUP,
            orderBy: [{ ordre: "asc" }, { updatedAt: "desc" }],
        });
    }

    /** Règles métier ; renvoie les champs à enregistrer (texte vidé pour IMAGE_SEULE). */
    private verifier(dto: PubliciteDto) {
        const texte = dto.texte?.trim() || null;
        const lienUrl = dto.lienUrl?.trim() || null;
        if (!dto.imageUrl.startsWith("/uploads/")) throw new BadRequestException("L'image doit être téléversée depuis le back-office.");
        if (dto.type === "IMAGE_SEULE" && texte) throw new BadRequestException("Une publicité « image seule » ne peut pas contenir de texte.");
        if (dto.type === "IMAGE_TEXTE" && !texte) throw new BadRequestException("Le texte est obligatoire pour une publicité « image et texte ».");
        if (lienUrl && !/^(https?:\/\/\S+|\/(?!\/)\S*)$/i.test(lienUrl)) throw new BadRequestException("Le lien doit être une adresse http(s) ou un chemin du site commençant par /.");
        if (dto.statut === "PLANIFIEE") throw new BadRequestException("Pour programmer une publicité, publiez-la avec une date de début.");
        if (dto.dateDebut && dto.dateFin && new Date(dto.dateFin) <= new Date(dto.dateDebut)) {
            throw new BadRequestException("La date de fin doit être postérieure à la date de début.");
        }
        const { statut: _statut, ...reste } = dto;
        return { ...reste, texte: dto.type === "IMAGE_SEULE" ? null : texte, lienUrl, libelleLien: lienUrl ? dto.libelleLien?.trim() || null : null };
    }

    private tracer(user: UtilisateurConnecte, action: string, id: number) {
        return this.journal.enregistrer({ userId: user.id, utilisateurNom: user.nomComplet, module: "Publicités", action, elementId: id });
    }
}
