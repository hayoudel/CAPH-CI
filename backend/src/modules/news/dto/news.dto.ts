import { PartialType } from "@nestjs/mapped-types";
import { StatutPublication } from "@prisma/client";
import { Transform, Type } from "class-transformer";
import { IsBoolean, IsEnum, IsInt, IsOptional, IsString, MaxLength, MinLength } from "class-validator";
import { ChampDate, ContenuQueryDto, OrganisationDto, vide } from "../../../common/utils/content.helpers";

export class ActualiteDto extends OrganisationDto {
    @IsString() @MinLength(3, { message: "Le titre doit contenir au moins 3 caractères." }) @MaxLength(200)
    titre: string;

    @IsOptional() @IsString() @MaxLength(400)
    resume?: string;

    @IsString() @MinLength(1, { message: "Le contenu est obligatoire." })
    contenu: string;

    @IsOptional() @Transform(vide) @IsString()
    imageUrl?: string | null;

    @IsOptional() @IsString() @MaxLength(300)
    texteAlternatif?: string;

    @Type(() => Number) @IsInt({ message: "La catégorie est obligatoire." })
    categorieId: number;

    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt()
    domaineId?: number | null;

    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt()
    delegationId?: number | null;

    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt()
    projetId?: number | null;

    @ChampDate() datePublication?: Date | null;

    /** Date de publication programmée : l'article devient visible sur le site à cette date. */
    @ChampDate() datePlanifiee?: Date | null;

    @IsOptional() @IsBoolean()
    misEnAvant?: boolean;

    @IsOptional() @IsEnum(StatutPublication)
    statut?: StatutPublication;
}

export class ActualiteMajDto extends PartialType(ActualiteDto) {}

export class ActualiteQueryDto extends ContenuQueryDto {
    @IsOptional() @Type(() => Number) @IsInt()
    categorieId?: number;
}
