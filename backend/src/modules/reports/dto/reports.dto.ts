import { StatutRapport, TypeRapport } from "@prisma/client";
import { Type } from "class-transformer";
import { IsEnum, IsIn, IsInt, IsOptional, IsString, MaxLength, MinLength, ValidateIf } from "class-validator";
import { ListeQueryDto } from "../../../common/utils/pagination";

export class RapportQueryDto extends ListeQueryDto {
    @IsOptional() @IsEnum(TypeRapport) type?: TypeRapport;
    @IsOptional() @IsEnum(StatutRapport) statut?: StatutRapport;
    @IsOptional() @Type(() => Number) @IsInt() adherentId?: number;
    @IsOptional() @Type(() => Number) @IsInt() delegationId?: number;
}

/** EN_LECTURE : pris en charge ; VALIDE : accepté ; A_COMPLETER : renvoyé à l'OPH avec un commentaire. */
export class TraitementRapportDto {
    @IsIn(["EN_LECTURE", "VALIDE", "A_COMPLETER"], { message: "Statut invalide (EN_LECTURE, VALIDE ou A_COMPLETER)." })
    statut: "EN_LECTURE" | "VALIDE" | "A_COMPLETER";

    @ValidateIf((o: TraitementRapportDto) => o.statut === "A_COMPLETER" || o.commentaire !== undefined)
    @IsString() @MinLength(3, { message: "Indiquez ce qu'il faut compléter (3 caractères minimum)." }) @MaxLength(2000)
    commentaire?: string;
}
