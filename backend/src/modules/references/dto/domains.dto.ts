import { PartialType } from "@nestjs/mapped-types";
import { IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class DomaineDto {
    @IsString() @MinLength(1, { message: "Le libellé est obligatoire." }) @MaxLength(120)
    titre: string;

    @IsOptional() @IsString() @MaxLength(60)
    icone?: string;

    @IsString({ message: "Le résumé est obligatoire." }) @MinLength(10, { message: "Le résumé est obligatoire (10 caractères minimum)." }) @MaxLength(500)
    resume: string;

    @IsOptional() @IsString()
    contenu?: string;
}

/** Modification : champs partiels (le renommage depuis Paramètres n'envoie que le titre). */
export class DomaineMajDto extends PartialType(DomaineDto) {}
