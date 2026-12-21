import { Type } from "class-transformer";
import { IsDateString, IsEnum, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from "class-validator";
import { StatutProjet, TypeMedia } from "@prisma/client";
import { ListeQueryDto } from "../../../common/utils/pagination";

export class PublicOphQueryDto extends ListeQueryDto {
    /** Région (id du référentiel REGION) */
    @IsOptional() @Type(() => Number) @IsInt() regionId?: number;
    /** Type de handicap (id du référentiel TYPE_HANDICAP) */
    @IsOptional() @Type(() => Number) @IsInt() typeHandicapId?: number;
    @IsOptional() @Type(() => Number) @IsInt() delegationId?: number;
    /** Recherche dans le domaine et la zone d'intervention */
    @IsOptional() @IsString() @MaxLength(100) domaine?: string;
}

export class PublicNewsQueryDto extends ListeQueryDto {
    @IsOptional() @Type(() => Number) @IsInt() categorieId?: number;
    @IsOptional() @Type(() => Number) @IsInt() domaineId?: number;
    @IsOptional() @Type(() => Number) @IsInt() delegationId?: number;
}

export class PublicProjectsQueryDto extends ListeQueryDto {
    @IsOptional() @Type(() => Number) @IsInt() domaineId?: number;
    @IsOptional() @Type(() => Number) @IsInt() regionId?: number;
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(2000)
    @Max(2100)
    annee?: number;
    @IsOptional() @Type(() => Number) @IsInt() publicCibleId?: number;
    @IsOptional() @Type(() => Number) @IsInt() partenaireId?: number;
    /** État du projet */
    @IsOptional() @IsEnum(StatutProjet) statut?: StatutProjet;
}

export class PublicOpportunitiesQueryDto extends ListeQueryDto {
    @IsOptional() @Type(() => Number) @IsInt() typeId?: number;
    @IsOptional() @Type(() => Number) @IsInt() secteurId?: number;
    @IsOptional() @Type(() => Number) @IsInt() regionId?: number;
    /** ouvertes (par défaut) | bientot (7 jours) | toutes */
    @IsOptional() @IsIn(["ouvertes", "bientot", "toutes"]) echeance?: "ouvertes" | "bientot" | "toutes";
}

export class PublicEventsQueryDto {
    /** `toutes` renvoie tous les événements publiés, sans limite de période. */
    @IsOptional() @IsIn(["toutes"]) periode?: "toutes";
    /** Début de la période (par défaut : aujourd'hui) */
    @IsOptional() @IsDateString() du?: string;
    /** Fin de la période (par défaut : +90 jours) */
    @IsOptional() @IsDateString() au?: string;
    @IsOptional() @Type(() => Number) @IsInt() typeId?: number;
    /** Mot-clé (titre, lieu, description) */
    @IsOptional() @IsString() @MaxLength(200) q?: string;
}

export class PublicDocumentsQueryDto extends ListeQueryDto {
    @IsOptional() @Type(() => Number) @IsInt() categorieId?: number;
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1990)
    @Max(2100)
    annee?: number;
}

export class PublicMediaQueryDto extends ListeQueryDto {
    @IsOptional() @IsEnum(TypeMedia) type?: TypeMedia;
}
