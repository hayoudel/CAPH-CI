import { PartialType } from "@nestjs/mapped-types";
import { StatutProjet, StatutPublication } from "@prisma/client";
import { Transform, Type } from "class-transformer";
import { ArrayMaxSize, IsArray, IsBoolean, IsEnum, IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from "class-validator";
import { ChampDate, ContenuQueryDto, OrganisationDto, vide } from "../../../common/utils/content.helpers";

export class ProjetDto extends OrganisationDto {
    @IsString() @MinLength(3, { message: "Le titre doit contenir au moins 3 caractères." }) @MaxLength(200)
    titre: string;

    @IsOptional() @IsString() @MaxLength(500) resume?: string;
    @IsOptional() @IsString() presentation?: string;
    @IsOptional() @IsString() objectifs?: string;
    @IsOptional() @IsString() activites?: string;
    @IsOptional() @IsString() resultats?: string;
    @IsOptional() @IsString() @MaxLength(300) beneficiaires?: string;

    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() publicCibleId?: number | null;
    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() domaineId?: number | null;
    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() regionId?: number | null;
    @IsOptional() @IsString() @MaxLength(200) zone?: string;
    @ChampDate() dateDebut?: Date | null;
    @ChampDate() dateFin?: Date | null;

    /** Budget en FCFA */
    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() @Min(0) budget?: number | null;

    @IsOptional() @Transform(vide) @IsString() imageUrl?: string | null;
    @IsOptional() @IsEnum(StatutProjet) statut?: StatutProjet;
    @IsOptional() @IsEnum(StatutPublication) statutPublication?: StatutPublication;
    @IsOptional() @IsBoolean() misEnAvant?: boolean;

    @IsOptional() @IsArray() @ArrayMaxSize(50) @Type(() => Number) @IsInt({ each: true })
    partenaireIds?: number[];
}

export class ProjetMajDto extends PartialType(ProjetDto) {}

export class ProjetQueryDto extends ContenuQueryDto {
    @IsOptional() @IsEnum(StatutProjet) etat?: StatutProjet;
    @IsOptional() @Type(() => Number) @IsInt() domaineId?: number;
    @IsOptional() @Type(() => Number) @IsInt() regionId?: number;
    @IsOptional() @Type(() => Number) @IsInt() publicCibleId?: number;
    @IsOptional() @Type(() => Number) @IsInt() partenaireId?: number;
    @IsOptional() @Type(() => Number) @IsInt() annee?: number;
}
