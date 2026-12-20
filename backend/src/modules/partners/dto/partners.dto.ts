import { PartialType } from "@nestjs/mapped-types";
import { Transform, Type } from "class-transformer";
import { IsBoolean, IsInt, IsOptional, IsString, IsUrl, MaxLength, MinLength } from "class-validator";
import { ChampDate, vide } from "../../../common/utils/content.helpers";
import { ListeQueryDto } from "../../../common/utils/pagination";

export class PartenaireDto {
    @IsString() @MinLength(2, { message: "Le nom est obligatoire." }) @MaxLength(200) nom: string;
    @IsOptional() @IsString() @MaxLength(40) sigle?: string;
    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() typeId?: number | null;
    @IsOptional() @IsString() @MaxLength(80) pays?: string;
    @IsOptional() @Transform(vide) @IsString() logoUrl?: string | null;
    @IsOptional() @Transform(vide) @IsUrl({ require_protocol: true }, { message: "Adresse du site invalide (https://…)." }) siteWeb?: string | null;
    @IsOptional() @IsString() description?: string;
    @ChampDate() dateDebut?: Date | null;
    @ChampDate() dateFin?: Date | null;
    /** Logo affiché dans « Nos partenaires » sur le site */
    @IsOptional() @IsBoolean() visibleAccueil?: boolean;
    @IsOptional() @IsBoolean() actif?: boolean;
    @IsOptional() @Type(() => Number) @IsInt() ordre?: number;
}
export class PartenaireMajDto extends PartialType(PartenaireDto) {}

export class PartenaireQueryDto extends ListeQueryDto {
    @IsOptional() @Type(() => Number) @IsInt() typeId?: number;
    @IsOptional() @Transform(({ value }) => value === "true" || value === true) @IsBoolean() visibleAccueil?: boolean;
}
