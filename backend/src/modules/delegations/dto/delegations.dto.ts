import { PartialType } from "@nestjs/mapped-types";
import { StatutDelegation } from "@prisma/client";
import { Transform, Type } from "class-transformer";
import { IsEmail, IsEnum, IsInt, IsLatitude, IsLongitude, IsOptional, IsString, MaxLength, MinLength } from "class-validator";
import { vide } from "../../../common/utils/content.helpers";
import { ListeQueryDto } from "../../../common/utils/pagination";

export class DelegationDto {
    @IsString() @MinLength(2, { message: "Le nom est obligatoire." }) @MaxLength(150) nom: string;
    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() regionId?: number | null;
    @IsOptional() @IsString() @MaxLength(120) commune?: string;
    @IsOptional() @IsString() @MaxLength(150) responsableNom?: string;
    @IsOptional() @IsString() @MaxLength(40) telephone?: string;
    @IsOptional() @Transform(vide) @IsEmail({}, { message: "E-mail invalide." }) email?: string | null;
    @IsOptional() @IsString() @MaxLength(250) adresse?: string;
    @IsOptional() @Transform(vide) @Type(() => Number) @IsLatitude() latitude?: number | null;
    @IsOptional() @Transform(vide) @Type(() => Number) @IsLongitude() longitude?: number | null;
    @IsOptional() @IsString() description?: string;
    @IsOptional() @IsEnum(StatutDelegation) statut?: StatutDelegation;
    /** OPH à laquelle appartient la délégation */
    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() ophId?: number | null;
}
export class DelegationMajDto extends PartialType(DelegationDto) {}

export class DelegationQueryDto extends ListeQueryDto {
    @IsOptional() @Type(() => Number) @IsInt() regionId?: number;
    @IsOptional() @IsEnum(StatutDelegation) statut?: StatutDelegation;
    @IsOptional() @Type(() => Number) @IsInt() ophId?: number;
}
