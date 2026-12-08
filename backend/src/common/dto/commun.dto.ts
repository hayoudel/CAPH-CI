import { IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class MotifDto {
    @IsString() @MinLength(3, { message: "Indiquez le motif (3 caractères minimum)." }) @MaxLength(1000)
    motif: string;
}

export class NoteDto {
    @IsOptional() @IsString() @MaxLength(2000)
    note?: string;
}
