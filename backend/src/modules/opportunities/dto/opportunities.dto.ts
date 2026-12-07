import { PartialType } from "@nestjs/mapped-types";
import { StatutPublication } from "@prisma/client";
import { Transform, Type } from "class-transformer";
import { IsBoolean, IsEmail, IsEnum, IsIn, IsInt, IsOptional, IsString, IsUrl, MaxLength, MinLength } from "class-validator";
import { ChampDate, ContenuQueryDto, OrganisationDto, vide } from "../../../common/utils/content.helpers";

export class OpportuniteDto extends OrganisationDto {
    @IsString() @MinLength(3, { message: "Le titre doit contenir au moins 3 caractères." }) @MaxLength(200)
    titre: string;

    @Type(() => Number) @IsInt({ message: "Le type est obligatoire." })
    typeId: number;

    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() secteurId?: number | null;
    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() regionId?: number | null;
    @IsOptional() @IsString() @MaxLength(200) organisme?: string;
    @ChampDate() dateLimite?: Date | null;

    @IsString() @MinLength(1, { message: "La description est obligatoire." })
    description: string;

    @IsOptional() @Transform(vide) @IsUrl({ require_protocol: true }, { message: "Lien invalide (https://…)." }) lienCandidature?: string | null;
    @IsOptional() @Transform(vide) @IsEmail({}, { message: "E-mail invalide." }) contactEmail?: string | null;
    @IsOptional() @IsBoolean() reserveeMembres?: boolean;
    @IsOptional() @IsEnum(StatutPublication) statut?: StatutPublication;
}

export class OpportuniteMajDto extends PartialType(OpportuniteDto) {}

export class OpportuniteQueryDto extends ContenuQueryDto {
    @IsOptional() @Type(() => Number) @IsInt() typeId?: number;
    @IsOptional() @Type(() => Number) @IsInt() secteurId?: number;
    @IsOptional() @Type(() => Number) @IsInt() regionId?: number;
    /** ouvertes | bientot (7 jours) | expirees */
    @IsOptional() @IsIn(["ouvertes", "bientot", "expirees"]) echeance?: "ouvertes" | "bientot" | "expirees";
}
