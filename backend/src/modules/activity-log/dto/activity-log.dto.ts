import { Type } from "class-transformer";
import { IsDateString, IsInt, IsOptional, IsString, MaxLength } from "class-validator";
import { ListeQueryDto } from "../../../common/utils/pagination";

export class JournalQueryDto extends ListeQueryDto {
    @IsOptional() @Type(() => Number) @IsInt() userId?: number;
    @IsOptional() @IsString() @MaxLength(100) module?: string;
    /** Recherche dans le libellé de l'action */
    @IsOptional() @IsString() @MaxLength(100) action?: string;
    @IsOptional() @IsDateString() du?: string;
    @IsOptional() @IsDateString() au?: string;
}
