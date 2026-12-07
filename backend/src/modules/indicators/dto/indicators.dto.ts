import { Type } from "class-transformer";
import { IsBoolean, IsNumber, IsOptional, IsString, Matches, MaxLength, MinLength } from "class-validator";

export class IndicateurDto {
    @IsString() @MinLength(1, { message: "Le libellé est obligatoire." }) @MaxLength(120) libelle: string;
    @Type(() => Number) @IsNumber({}, { message: "La valeur est obligatoire et doit être un nombre." }) valeur: number;
    @IsOptional() @IsString() @MaxLength(5) prefixe?: string;
    @IsOptional() @IsString() @MaxLength(30) unite?: string;
    @IsOptional() @IsString() @MaxLength(300) description?: string;
    @IsOptional() @IsString() @MaxLength(40) icone?: string;
    @IsOptional() @Matches(/^#[0-9a-f]{6}$/i, { message: "Couleur invalide (#RRGGBB)." }) couleur?: string;
    @IsOptional() @IsBoolean() public?: boolean;
    /** Période de la nouvelle valeur (historique), ex. « 2026 » */
    @IsOptional() @IsString() @MaxLength(30) periode?: string;
    @IsOptional() @IsString() @MaxLength(200) source?: string;
}

export class IndicateurMajDto {
    @IsOptional() @IsString() @MinLength(1) @MaxLength(120) libelle?: string;
    @IsOptional() @Type(() => Number) @IsNumber() valeur?: number;
    @IsOptional() @IsString() @MaxLength(5) prefixe?: string;
    @IsOptional() @IsString() @MaxLength(30) unite?: string;
    @IsOptional() @IsString() @MaxLength(300) description?: string;
    @IsOptional() @IsString() @MaxLength(40) icone?: string;
    @IsOptional() @Matches(/^#[0-9a-f]{6}$/i) couleur?: string;
    @IsOptional() @IsBoolean() public?: boolean;
    @IsOptional() @IsString() @MaxLength(30) periode?: string;
    @IsOptional() @IsString() @MaxLength(200) source?: string;
}
