import { ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from "class-validator";

export class ListeQueryDto {
    @ApiPropertyOptional({ description: "Numéro de page", minimum: 1, default: 1, type: Number })
    @IsOptional() @Type(() => Number) @IsInt() @Min(1)
    page?: number = 1;

    @ApiPropertyOptional({ description: "Éléments par page", minimum: 1, maximum: 100, default: 20, type: Number })
    @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100)
    limit?: number = 20;

    @ApiPropertyOptional({ description: "Recherche par mot-clé (insensible à la casse)", maxLength: 200, type: String })
    @IsOptional() @IsString() @MaxLength(200)
    q?: string;
}

export interface Paginee<T> {
    items: T[];
    meta: { page: number; limit: number; total: number; totalPages: number };
}

export function paginer(query: { page?: number; limit?: number }) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    return { skip: (page - 1) * limit, take: limit, page, limit };
}

export function resultat<T>(items: T[], total: number, page: number, limit: number): Paginee<T> {
    return { items, meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } };
}

/** Recherche insensible à la casse sur plusieurs champs texte. */
export function recherche(q: string | undefined, champs: string[]) {
    const terme = q?.trim();
    if (!terme) return undefined;
    return champs.map((c) => ({ [c]: { contains: terme, mode: "insensitive" as const } }));
}
