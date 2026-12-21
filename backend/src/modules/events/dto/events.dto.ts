import { PartialType } from "@nestjs/mapped-types";
import { StatutPublication } from "@prisma/client";
import { Transform, Type } from "class-transformer";
import { IsBoolean, IsDateString, IsEnum, IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from "class-validator";
import { ChampDate, OrganisationDto, vide } from "../../../common/utils/content.helpers";

export class EvenementDto extends OrganisationDto {
    @IsString() @MinLength(3, { message: "Le titre doit contenir au moins 3 caractères." }) @MaxLength(200)
    titre: string;

    @Type(() => Number) @IsInt({ message: "Le type est obligatoire." })
    typeId: number;

    /** Date et heure de début (ISO 8601) */
    @ChampDate({ obligatoire: true, message: "La date est obligatoire." })
    dateDebut: Date;

    @ChampDate() dateFin?: Date | null;
    @IsOptional() @IsBoolean() journeeEntiere?: boolean;
    @IsOptional() @IsString() @MaxLength(200) lieu?: string;
    @IsOptional() @IsString() description?: string;
    /** Contact pour l'événement : nom, téléphone ou e-mail (facultatif) */
    @IsOptional() @Transform(vide) @IsString() @MaxLength(200) contact?: string | null;
    @IsOptional() @Transform(vide) @IsString() @MaxLength(500) imageUrl?: string | null;
    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() delegationId?: number | null;
    @IsOptional() @IsBoolean() inscriptionOuverte?: boolean;
    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() @Min(1) placesMax?: number | null;
    @IsOptional() @IsEnum(StatutPublication) statut?: StatutPublication;
}

export class EvenementMajDto extends PartialType(EvenementDto) {}

export class EvenementQueryDto {
    /** Période affichée (calendrier) */
    @IsOptional() @IsDateString() du?: string;
    @IsOptional() @IsDateString() au?: string;
    @IsOptional() @Type(() => Number) @IsInt() typeId?: number;
    @IsOptional() @IsString() @MaxLength(200) q?: string;
    @IsOptional() organisation?: string;
}
