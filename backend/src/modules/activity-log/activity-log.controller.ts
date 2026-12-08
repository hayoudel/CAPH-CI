import { Controller, Get, Query, Res } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Prisma } from "@prisma/client";
import type { Response } from "express";
import { LIRE } from "../../common/constants/permissions";
import { Roles } from "../../common/decorators/auth.decorators";
import { paginer, resultat } from "../../common/utils/pagination";
import { PrismaService } from "../../prisma/prisma.service";
import { LIMITE_EXPORT } from "./activity-log.constants";
import { JournalQueryDto } from "./dto/activity-log.dto";

@ApiTags("Admin · Journal d'activité")
@ApiBearerAuth()
@Controller("admin/activity-log")
@Roles(...LIRE.journal)
export class ActivityLogController {
    constructor(private readonly prisma: PrismaService) {}

    private where(q: JournalQueryDto): Prisma.JournalActiviteWhereInput {
        // « au » inclut toute la journée
        const au = q.au ? new Date(new Date(q.au).getTime() + (q.au.length <= 10 ? 86_400_000 : 0)) : undefined;
        return {
            userId: q.userId,
            module: q.module,
            action: q.action ? { contains: q.action, mode: "insensitive" } : undefined,
            horodatage: q.du || au ? { gte: q.du ? new Date(q.du) : undefined, lt: au } : undefined,
            OR: q.q ? [{ action: { contains: q.q, mode: "insensitive" } }, { utilisateurNom: { contains: q.q, mode: "insensitive" } }] : undefined,
        };
    }

    @ApiOperation({
        summary: "Journal d'activité",
        description: "Actions tracées (qui, quoi, quand), paginées et filtrables par utilisateur, module, action et période.",
    })
    @Get()
    async liste(@Query() q: JournalQueryDto) {
        const { skip, take, page, limit } = paginer(q);
        const where = this.where(q);
        const [items, total] = await this.prisma.$transaction([
            this.prisma.journalActivite.findMany({
                where,
                orderBy: { id: "desc" },
                skip,
                take,
                select: {
                    id: true,
                    horodatage: true,
                    userId: true,
                    utilisateurNom: true,
                    module: true,
                    action: true,
                },
            }),
            this.prisma.journalActivite.count({ where }),
        ]);
        return resultat(items, total, page, limit);
    }

    /** Valeurs proposées dans les filtres. */
    @ApiOperation({
        summary: "Valeurs des filtres du journal",
        description: "Utilisateurs, modules et actions présents dans le journal.",
    })
    @Get("filters")
    async filtres() {
        const [modules, utilisateurs] = await Promise.all([
            this.prisma.journalActivite.findMany({
                distinct: ["module"],
                select: { module: true },
                orderBy: { module: "asc" },
            }),
            this.prisma.journalActivite.findMany({
                where: { userId: { not: null } },
                distinct: ["userId"],
                select: { userId: true, utilisateurNom: true },
                orderBy: { utilisateurNom: "asc" },
            }),
        ]);
        return {
            modules: modules.map((m) => m.module),
            utilisateurs: utilisateurs.map((u) => ({
                id: u.userId!,
                nom: u.utilisateurNom,
            })),
        };
    }

    /** Export CSV de TOUS les résultats filtrés (pas seulement la page affichée). */
    @ApiOperation({
        summary: "Exporter le journal en CSV",
        description: "Mêmes filtres que la liste, fichier CSV (séparateur ;).",
    })
    @Get("export")
    async export(@Query() q: JournalQueryDto, @Res() res: Response) {
        const lignes = await this.prisma.journalActivite.findMany({
            where: this.where(q),
            orderBy: { id: "desc" },
            take: LIMITE_EXPORT,
        });
        const cellule = (v: unknown) => {
            let s = String(v ?? "");
            if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // neutralise les formules (injection CSV)
            return `"${s.replace(/"/g, '""')}"`;
        };
        const csv = [
            ["ID", "Horodatage", "Utilisateur", "Module", "Action"].map(cellule).join(";"),
            ...lignes.map((l) => [l.id, l.horodatage.toISOString(), l.utilisateurNom, l.module, l.action].map(cellule).join(";")),
        ].join("\r\n");
        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader("Content-Disposition", `attachment; filename="journal-activite-${new Date().toISOString().slice(0, 10)}.csv"`);
        res.send("﻿" + csv); // BOM : accents corrects dans Excel
    }
}
