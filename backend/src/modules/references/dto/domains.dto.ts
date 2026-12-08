import { IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class DomaineDto {
    @IsString() @MinLength(1, { message: "Le libellé est obligatoire." }) @MaxLength(120)
    titre: string;

    @IsOptional() @IsString() @MaxLength(60)
    icone?: string;

    @IsOptional() @IsString() @MaxLength(500)
    resume?: string;

    @IsOptional() @IsString()
    contenu?: string;
}
