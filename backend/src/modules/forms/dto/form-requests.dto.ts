import { StatutTraitement } from "@prisma/client";
import { Type } from "class-transformer";
import { IsEnum, IsInt, IsOptional, IsString, MaxLength } from "class-validator";
import { ListeQueryDto } from "../../../common/utils/pagination";

export class TraitementQueryDto extends ListeQueryDto {
    @IsOptional() @IsEnum(StatutTraitement) statut?: StatutTraitement;
}

export class InscriptionQueryDto extends TraitementQueryDto {
    @IsOptional() @Type(() => Number) @IsInt() evenementId?: number;
    @IsOptional() @Type(() => Number) @IsInt() formationId?: number;
}

export class TraitementDto {
    @IsOptional() @IsEnum(StatutTraitement) statut?: StatutTraitement;
    @IsOptional() @IsString() @MaxLength(2000) noteInterne?: string;
}

export class InscriptionMajDto {
    @IsEnum(StatutTraitement) statut: StatutTraitement;
}
