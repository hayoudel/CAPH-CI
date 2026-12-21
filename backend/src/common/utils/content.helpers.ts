import { applyDecorators, BadRequestException } from "@nestjs/common";
import { ApiPropertyOptional } from "@nestjs/swagger";
import { StatutPublication } from "@prisma/client";
import { Transform, Type } from "class-transformer";
import { IsDate, IsEnum, IsInt, IsOptional } from "class-validator";
import { PrismaService } from "../../prisma/prisma.service";
import { ListeQueryDto } from "./pagination";

export const vide = ({ value }: { value: unknown }) => (value === "" ? null : value);

/** Sélections réutilisées dans les réponses. */
export const SEL = {
    option: { select: { id: true, libelle: true, actif: true } },
    domaine: { select: { id: true, titre: true, actif: true } },
    adherent: { select: { id: true, denomination: true, sigle: true } },
    delegation: { select: { id: true, nom: true } },
    personne: { select: { id: true, nom: true, prenoms: true } },
} as const;

/** Uniquement les contenus CAPH-CI et les soumissions OPH déjà validées. */
export const VISIBLE_CAPH = { statutValidation: "VALIDEE" as const };

export class ContenuQueryDto extends ListeQueryDto {
    @ApiPropertyOptional({ enum: StatutPublication, description: "Statut de publication" })
    @IsOptional() @IsEnum(StatutPublication)
    statut?: StatutPublication;

    /** "caph" = contenus CAPH-CI uniquement ; sinon id d'un adhérent */
    @ApiPropertyOptional({ description: "« caph » = contenus CAPH-CI uniquement ; sinon id d'un adhérent", type: String })
    @IsOptional()
    organisation?: string;
}

export function filtreOrganisation(organisation?: string) {
    if (!organisation) return {};
    if (organisation === "caph") return { adherentId: null };
    const id = Number(organisation);
    if (!Number.isInteger(id)) throw new BadRequestException("Organisation invalide.");
    return { adherentId: id };
}

export class OrganisationDto {
    /** null = CAPH-CI */
    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt()
    adherentId?: number | null;
}

export async function verifierOrganisation(prisma: PrismaService, adherentId?: number | null) {
    if (adherentId == null) return;
    const a = await prisma.adherent.findUnique({ where: { id: adherentId } });
    if (!a || a.type !== "PERSONNE_MORALE") throw new BadRequestException("Organisation inconnue.");
}

export function verifierPeriode(debut?: string | Date | null, fin?: string | Date | null) {
    if (debut && fin && new Date(fin) < new Date(debut)) {
        throw new BadRequestException("La date de fin ne peut pas être antérieure à la date de début.");
    }
}


/** Date ISO (« 2026-05-01 » ou « 2026-05-01T09:00:00Z ») convertie en Date ; vide → null. */
export function ChampDate(options: { obligatoire?: boolean; message?: string } = {}) {
    const message = options.message ?? "Date invalide.";
    const decorateurs = [
        Transform(({ value }) => {
            if (value === "" || value === null || value === undefined) return value === "" ? null : value;
            if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}/.test(value)) return new Date(NaN);
            return new Date(value);
        }),
        IsDate({ message }),
    ];
    if (!options.obligatoire) decorateurs.unshift(IsOptional());
    return applyDecorators(...decorateurs);
}
