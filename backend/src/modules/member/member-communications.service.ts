import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import type { Response } from "express";
import { UtilisateurConnecte } from "../../common/decorators/auth.decorators";
import { SEL } from "../../common/utils/content.helpers";
import { paginer, recherche, resultat } from "../../common/utils/pagination";
import { PrismaService } from "../../prisma/prisma.service";
import { UploadsService } from "../uploads/uploads.service";
import { CommunicationsMembreQueryDto } from "./dto/member.dto";
import { adherentDuMembre } from "./member.helpers";
import { filtreCommunications } from "./member-organization.service";

/** Communications internes reçues par l'adhérent, avec accusé de lecture par compte. */
@Injectable()
export class MemberCommunicationsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly uploads: UploadsService,
    ) {}

    private select(userId: number) {
        return {
            id: true,
            titre: true,
            contenu: true,
            cible: true,
            publieeLe: true,
            pieceJointeUrl: true,
            delegation: SEL.delegation,
            auteur: SEL.personne,
            lectures: { where: { userId }, select: { lueLe: true } },
        } satisfies Prisma.CommunicationInterneSelect;
    }

    /** lue / lueLe à la place de la liste des lectures ; pièce jointe privée remplacée par un indicateur. */
    private formater<T extends { lectures: { lueLe: Date }[]; pieceJointeUrl: string | null }>(c: T) {
        const { lectures, pieceJointeUrl, ...reste } = c;
        return {
            ...reste,
            lue: lectures.length > 0,
            lueLe: lectures[0]?.lueLe ?? null,
            pieceJointe: pieceJointeUrl ? (pieceJointeUrl.startsWith("prive/") ? { protegee: true } : { protegee: false, url: pieceJointeUrl }) : null,
        };
    }

    async liste(q: CommunicationsMembreQueryDto, user: UtilisateurConnecte) {
        const a = await adherentDuMembre(this.prisma, user);
        const { skip, take, page, limit } = paginer(q);
        const where: Prisma.CommunicationInterneWhereInput = {
            AND: [
                filtreCommunications(a),
                ...(q.nonLues ? [{ lectures: { none: { userId: user.id } } }] : []),
                ...(q.q ? [{ OR: recherche(q.q, ["titre", "contenu"]) }] : []),
            ],
        };
        const [items, total] = await this.prisma.$transaction([
            this.prisma.communicationInterne.findMany({ where, select: this.select(user.id), orderBy: { publieeLe: "desc" }, skip, take }),
            this.prisma.communicationInterne.count({ where }),
        ]);
        return resultat(
            items.map((c) => this.formater(c)),
            total,
            page,
            limit,
        );
    }

    async nonLues(user: UtilisateurConnecte) {
        const a = await adherentDuMembre(this.prisma, user);
        const total = await this.prisma.communicationInterne.count({ where: { ...filtreCommunications(a), lectures: { none: { userId: user.id } } } });
        return { total };
    }

    /** Ouvrir une communication la marque comme lue. */
    async detail(id: number, user: UtilisateurConnecte) {
        await this.marquerLue(id, user);
        const c = await this.prisma.communicationInterne.findUniqueOrThrow({ where: { id }, select: this.select(user.id) });
        return this.formater(c);
    }

    async marquerLue(id: number, user: UtilisateurConnecte) {
        await this.trouver(id, user);
        await this.prisma.communicationLecture.upsert({
            where: { communicationId_userId: { communicationId: id, userId: user.id } },
            create: { communicationId: id, userId: user.id },
            update: {},
        });
        return { lue: true };
    }

    async pieceJointe(id: number, user: UtilisateurConnecte, res: Response) {
        const c = await this.trouver(id, user);
        if (!c.pieceJointeUrl) throw new NotFoundException("Cette communication n'a pas de pièce jointe.");
        const chemin = this.uploads.chemin(c.pieceJointeUrl);
        res.download(chemin, `piece-jointe-${id}${chemin.slice(chemin.lastIndexOf("."))}`);
    }

    private async trouver(id: number, user: UtilisateurConnecte) {
        const a = await adherentDuMembre(this.prisma, user);
        const c = await this.prisma.communicationInterne.findFirst({ where: { id, ...filtreCommunications(a) } });
        if (!c) throw new NotFoundException("Communication introuvable.");
        return c;
    }
}
