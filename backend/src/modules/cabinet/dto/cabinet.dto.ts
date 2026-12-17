import { PartialType } from "@nestjs/mapped-types";
import { StatutDevis, StatutPublication } from "@prisma/client";
import { Transform, Type } from "class-transformer";
import { IsBoolean, IsEmail, IsEnum, IsInt, IsOptional, IsString, IsUrl, MaxLength, Min, MinLength } from "class-validator";
import { ChampDate, vide } from "../../../common/utils/content.helpers";
import { ListeQueryDto } from "../../../common/utils/pagination";

// ─── Services (expertises) ───
export class ExpertiseDto {
    @IsString() @MinLength(2, { message: "Le titre est obligatoire." }) @MaxLength(160) titre: string;
    @IsString() @MinLength(10, { message: "La description est obligatoire (10 caractères minimum)." }) description: string;
    @IsOptional() @Transform(vide) @IsString() @MaxLength(60) icone?: string | null;
    @IsOptional() @Type(() => Number) @IsInt() ordre?: number;
}
export class ExpertiseMajDto extends PartialType(ExpertiseDto) {}

// ─── Formations ───
export class FormationDto {
    @IsString() @MinLength(3, { message: "Le titre est obligatoire." }) @MaxLength(200) titre: string;
    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() expertiseId?: number | null;
    @IsOptional() @IsString() description?: string;
    @IsOptional() @Transform(vide) @IsString() @MaxLength(80) duree?: string | null;
    @IsOptional() @Transform(vide) @IsString() @MaxLength(200) publicVise?: string | null;
    @IsOptional() @Transform(vide) @IsString() @MaxLength(40) modalite?: string | null;
    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() @Min(0) prix?: number | null;
    @ChampDate() dateSession?: Date | null;
    @IsOptional() @Transform(vide) @IsString() @MaxLength(200) lieu?: string | null;
    @IsOptional() @IsBoolean() inscriptionOuverte?: boolean;
    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() @Min(1) placesMax?: number | null;
    @IsOptional() @IsEnum(StatutPublication) statut?: StatutPublication;
}
export class FormationMajDto extends PartialType(FormationDto) {}
export class FormationQueryDto extends ListeQueryDto {
    @IsOptional() @IsEnum(StatutPublication) statut?: StatutPublication;
    @IsOptional() @Type(() => Number) @IsInt() expertiseId?: number;
}

// ─── Devis ───
export class DevisDto {
    @IsString() @MinLength(2, { message: "L'organisation est obligatoire." }) @MaxLength(200) organisation: string;
    @IsString() @MinLength(2, { message: "Le nom du contact est obligatoire." }) @MaxLength(160) nomContact: string;
    @IsOptional() @Transform(vide) @IsString() @MaxLength(120) fonction?: string | null;
    @IsString() @MinLength(8, { message: "Téléphone invalide." }) @MaxLength(30) telephone: string;
    @IsEmail({}, { message: "Adresse e-mail invalide." }) @MaxLength(200) email: string;
    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() expertiseId?: number | null;
    @IsString() @MinLength(10, { message: "Décrivez votre besoin (10 caractères minimum)." }) @MaxLength(5000) besoin: string;
    @IsOptional() @Transform(vide) @IsString() @MaxLength(120) delaiSouhaite?: string | null;
}
export class DevisTraitementDto {
    @IsOptional() @IsEnum(StatutDevis) statut?: StatutDevis;
    @IsOptional() @IsString() @MaxLength(2000) noteInterne?: string;
}
export class DevisQueryDto extends ListeQueryDto {
    @IsOptional() @IsEnum(StatutDevis) statut?: StatutDevis;
}

// ─── Inscription publique à une formation ───
export class InscriptionFormationDto {
    @IsString() @MinLength(2, { message: "Nom et prénoms obligatoires." }) @MaxLength(160) nomPrenoms: string;
    @IsEmail({}, { message: "Adresse e-mail invalide." }) @MaxLength(200) email: string;
    @IsOptional() @Transform(vide) @IsString() @MaxLength(30) telephone?: string | null;
    @IsOptional() @Transform(vide) @IsString() @MaxLength(200) organisation?: string | null;
    @IsOptional() @Transform(vide) @IsString() @MaxLength(1000) besoinsAccessibilite?: string | null;
}

// ─── Informations du cabinet (Paramètre « cabinet ») ───
export class CabinetInfosDto {
    @IsOptional() @IsString() @MaxLength(5000) presentation?: string;
    @IsOptional() @IsString() @MaxLength(3000) mission?: string;
    @IsOptional() @IsString() @MaxLength(300) adresse?: string;
    @IsOptional() @IsString() @MaxLength(60) telephone?: string;
    @IsOptional() @Transform(vide) @IsEmail({}, { message: "Adresse e-mail invalide." }) email?: string | null;
    @IsOptional() @IsString() @MaxLength(200) horaires?: string;
    @IsOptional() @Transform(vide) @IsString() @MaxLength(500) imageUrl?: string | null;
    @IsOptional() @Transform(vide) @IsUrl({ require_protocol: true }, { message: "Adresse du site invalide (https://…)." }) siteWeb?: string | null;
}
