import { PartialType } from "@nestjs/mapped-types";
import { StatutPublication, Visibilite } from "@prisma/client";
import { Transform, Type } from "class-transformer";
import { IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from "class-validator";
import { vide } from "../../../common/utils/content.helpers";
import { ListeQueryDto } from "../../../common/utils/pagination";

export class DocumentDto {
    @IsString() @MinLength(2, { message: "Le titre est obligatoire." }) @MaxLength(200) titre: string;
    @IsOptional() @IsString() @MaxLength(1000) description?: string;
    @Type(() => Number) @IsInt({ message: "La catégorie est obligatoire." }) categorieId: number;
    @IsOptional() @IsEnum(Visibilite) visibilite?: Visibilite;
    @IsOptional() @IsEnum(StatutPublication) statut?: StatutPublication;

    /** Résultat de POST /admin/uploads?prive=true */
    @IsString() @MinLength(1, { message: "Le fichier est obligatoire." }) fichierUrl: string;
    @IsString() nomFichier: string;
    @IsString() mimeType: string;
    @Type(() => Number) @IsInt() @Min(0) taille: number;

    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() @Min(1960, { message: "L'année doit être comprise entre 1960 et 2100." }) @Max(2100) annee?: number | null;
    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() projetId?: number | null;
    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() delegationId?: number | null;
}
export class DocumentMajDto extends PartialType(DocumentDto) {}

export class DocumentQueryDto extends ListeQueryDto {
    @IsOptional() @Type(() => Number) @IsInt() categorieId?: number;
    @IsOptional() @IsEnum(Visibilite) visibilite?: Visibilite;
    @IsOptional() @IsEnum(StatutPublication) statut?: StatutPublication;
}
