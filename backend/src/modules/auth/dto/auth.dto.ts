import { Transform } from "class-transformer";
import { IsEmail, IsString, IsUUID, Length, Matches, MaxLength, MinLength } from "class-validator";

const normaliserEmail = ({ value }: { value: unknown }) =>
    typeof value === "string" ? value.trim().toLowerCase() : value;

export class ConnexionDto {
    @Transform(normaliserEmail)
    @IsEmail({}, { message: "Adresse e-mail invalide." })
    email: string;

    @IsString()
    @MinLength(1, { message: "Le mot de passe est obligatoire." })
    @MaxLength(128)
    motDePasse: string;
}

export class VerifierCodeDto {
    @IsUUID("4", { message: "Identifiant de vérification invalide." })
    challengeId: string;

    @Matches(/^\d{6}$/, { message: "Le code doit contenir 6 chiffres." })
    code: string;
}

export class RenvoyerCodeDto {
    @IsUUID("4", { message: "Identifiant de vérification invalide." })
    challengeId: string;
}

export class MotDePasseOublieDto {
    @Transform(normaliserEmail)
    @IsEmail({}, { message: "Adresse e-mail invalide." })
    email: string;
}

const REGLE_MOT_DE_PASSE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{10,}$/;
const MESSAGE_MOT_DE_PASSE =
    "Le mot de passe doit contenir au moins 10 caractères, dont une majuscule, une minuscule et un chiffre.";

export class ReinitialiserMotDePasseDto {
    @IsString()
    @Length(64, 64, { message: "Lien de réinitialisation invalide." })
    token: string;

    @Matches(REGLE_MOT_DE_PASSE, { message: MESSAGE_MOT_DE_PASSE })
    @MaxLength(128)
    nouveauMotDePasse: string;
}

export class ChangerMotDePasseDto {
    @IsString()
    @MinLength(1)
    motDePasseActuel: string;

    @Matches(REGLE_MOT_DE_PASSE, { message: MESSAGE_MOT_DE_PASSE })
    @MaxLength(128)
    nouveauMotDePasse: string;
}
