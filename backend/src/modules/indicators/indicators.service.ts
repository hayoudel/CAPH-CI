import { ConflictException, Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { UtilisateurConnecte } from "../../common/decorators/auth.decorators";
import { slugifier } from "../../common/utils/slug";
import { PrismaService } from "../../prisma/prisma.service";
import { ActivityLogService } from "../activity-log/activity-log.service";
import { IndicateurDto, IndicateurMajDto } from "./dto/indicators.dto";
import { versNombre } from "./indicators.constants";

@Injectable()
export class IndicatorsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly journal: ActivityLogService,
    ) {}

    async liste() {
        const items = await this.prisma.indicateur.findMany({
            include: { historique: { orderBy: { createdAt: "asc" }, take: 24 } },
            orderBy: [{ ordre: "asc" }, { id: "asc" }],
        });
        return items.map(versNombre);
    }

    async creer(dto: IndicateurDto, user: UtilisateurConnecte) {
        const { periode, source, ...data } = dto;
        const libelle = data.libelle.trim();
        await this.verifierLibelle(libelle);
        const dernier = await this.prisma.indicateur.aggregate({ _max: { ordre: true } });
        const ind = await this.prisma.indicateur.create({
            data: {
                ...data,
                libelle,
                code: `${slugifier(libelle).toUpperCase().replace(/-/g, "_").slice(0, 40)}_${Date.now().toString(36).toUpperCase()}`,
                ordre: (dernier._max.ordre ?? 0) + 1,
                historique: { create: { valeur: data.valeur, periode: periode ?? String(new Date().getFullYear()), source, saisiParId: user.id } },
            },
            include: { historique: true },
        });
        await this.tracer(user, `Ajout du KPI « ${libelle} »`, ind.id);
        return versNombre(ind);
    }

    async modifier(id: number, dto: IndicateurMajDto, user: UtilisateurConnecte) {
        const actuel = await this.prisma.indicateur.findUniqueOrThrow({ where: { id } });
        const { periode, source, ...data } = dto;
        if (data.libelle) {
            data.libelle = data.libelle.trim();
            await this.verifierLibelle(data.libelle, id);
        }
        const valeurChangee = data.valeur !== undefined && !new Prisma.Decimal(data.valeur).equals(actuel.valeur);
        const ind = await this.prisma.indicateur.update({
            where: { id },
            data: {
                ...data,
                historique: valeurChangee
                    ? { create: { valeur: data.valeur!, periode: periode ?? new Date().toISOString().slice(0, 10), source, saisiParId: user.id } }
                    : undefined,
            },
            include: { historique: { orderBy: { createdAt: "asc" }, take: 24 } },
        });
        await this.tracer(
            user,
            valeurChangee ? `Mise à jour du KPI « ${ind.libelle} » : ${Number(actuel.valeur)} → ${data.valeur}` : `Modification du KPI « ${ind.libelle} »`,
            id,
        );
        return versNombre(ind);
    }

    async supprimer(id: number, user: UtilisateurConnecte) {
        const ind = await this.prisma.indicateur.delete({ where: { id } });
        await this.tracer(user, `Suppression du KPI « ${ind.libelle} »`, id);
    }

    private async verifierLibelle(libelle: string, saufId?: number) {
        const existe = await this.prisma.indicateur.findFirst({
            where: { libelle: { equals: libelle, mode: "insensitive" }, NOT: saufId ? { id: saufId } : undefined },
        });
        if (existe) throw new ConflictException(`Un KPI « ${libelle} » existe déjà.`);
    }

    private tracer(user: UtilisateurConnecte, action: string, id: number) {
        return this.journal.enregistrer({ userId: user.id, utilisateurNom: user.nomComplet, module: "Chiffres clés & Impact", action, elementId: id });
    }
}
