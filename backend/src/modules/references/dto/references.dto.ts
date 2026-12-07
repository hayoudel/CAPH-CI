import { ListeReferentiel } from "@prisma/client";
import { IsEnum, IsString, MaxLength, MinLength } from "class-validator";

export class LibelleDto {
    @IsString() @MinLength(1, { message: "Le libellé est obligatoire." }) @MaxLength(120)
    libelle: string;
}

export class AjoutReferentielDto extends LibelleDto {
    @IsEnum(ListeReferentiel, { message: "Liste inconnue." })
    liste: ListeReferentiel;
}
