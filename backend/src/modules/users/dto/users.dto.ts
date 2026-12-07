import { Role, StatutCompte } from "@prisma/client";
import { Transform, Type } from "class-transformer";
import { IsEmail, IsEnum, IsIn, IsInt, IsOptional, IsString, MaxLength, MinLength } from "class-validator";
import { vide } from "../../../common/utils/content.helpers";
import { ListeQueryDto } from "../../../common/utils/pagination";

export class UtilisateurQueryDto extends ListeQueryDto {
    @IsOptional() @IsEnum(Role) role?: Role;
    @IsOptional() @IsEnum(StatutCompte) statut?: StatutCompte;
    @IsOptional() @IsIn(["personnel", "membres"]) espace?: "personnel" | "membres";
}

export class CreerUtilisateurDto {
    @IsString() @MinLength(1, { message: "Le nom est obligatoire." }) @MaxLength(80) nom: string;
    @IsString() @MinLength(1, { message: "Les prénoms sont obligatoires." }) @MaxLength(120) prenoms: string;
    @Transform(({ value }) => (typeof value === "string" ? value.trim().toLowerCase() : value))
    @IsEmail({}, { message: "Adresse e-mail invalide." }) email: string;
    @IsOptional() @IsString() @MaxLength(40) telephone?: string;
    @IsOptional() @IsString() @MaxLength(120) fonction?: string;
    @IsEnum(Role, { message: "Rôle invalide." }) role: Role;
    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() adherentId?: number | null;
    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() delegationId?: number | null;
}

export class ModifierUtilisateurDto {
    @IsOptional() @IsString() @MinLength(1) @MaxLength(80) nom?: string;
    @IsOptional() @IsString() @MinLength(1) @MaxLength(120) prenoms?: string;
    @IsOptional() @IsString() @MaxLength(40) telephone?: string;
    @IsOptional() @IsString() @MaxLength(120) fonction?: string;
    @IsOptional() @IsEnum(Role) role?: Role;
    @IsOptional() @IsIn(["ACTIF", "SUSPENDU"], { message: "Statut invalide." }) statut?: "ACTIF" | "SUSPENDU";
    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() adherentId?: number | null;
    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() delegationId?: number | null;
}
