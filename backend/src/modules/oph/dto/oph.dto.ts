import { StatutValidation } from "@prisma/client";
import { Type } from "class-transformer";
import { IsEnum, IsIn, IsInt, IsOptional } from "class-validator";
import { ListeQueryDto } from "../../../common/utils/pagination";
import { MODULES_SOUMISSION, ModuleSoumission } from "../oph.constants";

export class SoumissionsQueryDto extends ListeQueryDto {
    @IsIn(MODULES_SOUMISSION as unknown as string[], { message: "Module inconnu." })
    module: ModuleSoumission;

    @IsOptional() @IsEnum(StatutValidation)
    statutValidation?: StatutValidation;
}

export class AnnuaireQueryDto extends ListeQueryDto {
    @IsOptional() @Type(() => Number) @IsInt() regionId?: number;
    @IsOptional() @Type(() => Number) @IsInt() typeHandicapId?: number;
    @IsOptional() @Type(() => Number) @IsInt() delegationId?: number;
}
