import { PartialType } from "@nestjs/mapped-types";
import { StatutPublication, TypeMedia } from "@prisma/client";
import { Transform, Type } from "class-transformer";
import { IsEnum, IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from "class-validator";
import { ChampDate, vide } from "../../../common/utils/content.helpers";
import { ListeQueryDto } from "../../../common/utils/pagination";

export class MediaDto {
    @IsEnum(TypeMedia) type: TypeMedia;
    @IsString() @MinLength(2, { message: "Le titre est obligatoire." }) @MaxLength(200) titre: string;
    /** Fichier public (/uploads/…) ou lien vidéo externe (https://…) */
    @IsString() @MinLength(1, { message: "Le fichier est obligatoire." }) url: string;
    @IsOptional() @Transform(vide) @IsString() miniatureUrl?: string | null;
    /** Facultatif : description pour les lecteurs d'écran (le front peut se rabattre sur le titre si vide). */
    @IsOptional() @IsString() @MaxLength(300) texteAlternatif?: string;
    @IsString() @MinLength(2, { message: "La légende est obligatoire." }) @MaxLength(500) legende: string;
    @IsOptional() @Transform(vide) @IsString() sousTitresUrl?: string | null;
    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() @Min(0) duree?: number | null;
    @IsString() mimeType: string;
    @Type(() => Number) @IsInt() @Min(0) taille: number;
    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() albumId?: number | null;
    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() projetId?: number | null;
}
export class MediaMajDto extends PartialType(MediaDto) {}

export class AlbumDto {
    @IsString() @MinLength(2, { message: "Le titre est obligatoire." }) @MaxLength(200) titre: string;
    @IsOptional() @IsString() @MaxLength(1000) description?: string;
    @IsOptional() @Transform(vide) @IsString() couvertureUrl?: string | null;
    @ChampDate() date?: Date | null;
    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() projetId?: number | null;
    @IsOptional() @IsEnum(StatutPublication) statut?: StatutPublication;
}
export class AlbumMajDto extends PartialType(AlbumDto) {}

export class MediaQueryDto extends ListeQueryDto {
    @IsOptional() @IsEnum(TypeMedia) type?: TypeMedia;
    @IsOptional() @Type(() => Number) @IsInt() albumId?: number;
}
