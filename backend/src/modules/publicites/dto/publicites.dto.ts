import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { PartialType } from "@nestjs/mapped-types";
import { StatutPublication, TypePublicite } from "@prisma/client";
import { Transform, Type } from "class-transformer";
import { IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from "class-validator";
import { ChampDate, vide } from "../../../common/utils/content.helpers";
import { ListeQueryDto } from "../../../common/utils/pagination";

export class PubliciteDto {
    @ApiProperty({ description: "Nom interne, pour retrouver la publicité dans la liste (non affiché aux visiteurs).", example: "Promo smartphone — fin d'année" })
    @IsString() @MinLength(3, { message: "Le titre doit contenir au moins 3 caractères." }) @MaxLength(150)
    titre: string;

    @ApiProperty({ enum: TypePublicite, description: "IMAGE_TEXTE : image + bandeau de texte. IMAGE_SEULE : image uniquement (aucun texte)." })
    @IsEnum(TypePublicite, { message: "Choisissez le format de la publicité." })
    type: TypePublicite;

    @ApiProperty({ description: "Image téléversée avant via POST /admin/uploads (fichier public) ; la valeur commence par /uploads/.", example: "/uploads/lq2k-ab12cd.png" })
    @IsString() @MinLength(1, { message: "L'image est obligatoire." })
    imageUrl: string;

    @ApiProperty({ description: "Description de l'image pour les lecteurs d'écran.", example: "Promotion sur les smartphones jusqu'à 60 %" })
    @IsString() @MinLength(1, { message: "Décrivez l'image pour les personnes qui ne la voient pas." }) @MaxLength(300)
    texteAlternatif: string;

    @ApiPropertyOptional({ description: "Texte du bandeau sous l'image, 120 caractères maximum. Obligatoire pour IMAGE_TEXTE, interdit pour IMAGE_SEULE.", example: "RDV sur le e-Shop", nullable: true })
    @IsOptional() @Transform(vide) @IsString() @MaxLength(120)
    texte?: string | null;

    @ApiPropertyOptional({ description: "Lien ouvert au clic sur l'annonce : URL http(s) ou chemin du site commençant par /.", example: "https://exemple.org/offre", nullable: true })
    @IsOptional() @Transform(vide) @IsString() @MaxLength(500)
    lienUrl?: string | null;

    @ApiPropertyOptional({ description: "Libellé accessible du lien (utilisé par les lecteurs d'écran, ou comme bouton si le front en affiche un).", example: "Voir l'offre", nullable: true })
    @IsOptional() @Transform(vide) @IsString() @MaxLength(80)
    libelleLien?: string | null;

    @ApiPropertyOptional({ enum: [StatutPublication.BROUILLON, StatutPublication.PUBLIEE, StatutPublication.ARCHIVEE], description: "Brouillon par défaut. Pour programmer l'affichage, publiez avec une dateDebut dans le futur." })
    @IsOptional() @IsEnum(StatutPublication)
    statut?: StatutPublication;

    @ApiPropertyOptional({ description: "Début de la période d'affichage (ISO 8601). Vide = dès la publication.", nullable: true })
    @ChampDate() dateDebut?: Date | null;

    @ApiPropertyOptional({ description: "Fin de la période d'affichage (ISO 8601). Vide = sans fin. Postérieure à dateDebut.", nullable: true })
    @ChampDate() dateFin?: Date | null;

    @ApiPropertyOptional({ description: "Ordre d'affichage quand plusieurs publicités sont actives : la plus petite valeur d'abord.", default: 0 })
    @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(9999)
    ordre?: number;
}

export class PubliciteMajDto extends PartialType(PubliciteDto) {}

export class PubliciteQueryDto extends ListeQueryDto {
    @ApiPropertyOptional({ enum: StatutPublication })
    @IsOptional() @IsEnum(StatutPublication)
    statut?: StatutPublication;

    @ApiPropertyOptional({ enum: TypePublicite })
    @IsOptional() @IsEnum(TypePublicite)
    type?: TypePublicite;
}
