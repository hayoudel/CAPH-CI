import { Transform } from "class-transformer";
import { IsEmail, IsOptional, IsString, IsUrl, MaxLength, MinLength } from "class-validator";

const nettoyer = ({ value }: { value: unknown }) => (typeof value === "string" ? value.trim() : value);
const minuscules = ({ value }: { value: unknown }) => (typeof value === "string" ? value.trim().toLowerCase() : value);

/** Formulaire « Devenir partenaire » du site public. */
export class DemandePartenariatPubliqueDto {
    /** Nom de l'organisation qui propose le partenariat */
    @Transform(nettoyer) @IsString() @MinLength(2, { message: "Le nom de l'organisation est obligatoire." }) @MaxLength(200)
    organisation: string;

    /** Type d'organisation (entreprise, administration, ONG, etc.) */
    @Transform(nettoyer) @IsString() @MinLength(2, { message: "Indiquez le type d'organisation." }) @MaxLength(120)
    typeOrganisation: string;

    /** Nom et prénoms de la personne responsable de la demande */
    @Transform(nettoyer) @IsString() @MinLength(2, { message: "Le nom du responsable est obligatoire." }) @MaxLength(150)
    responsable: string;

    /** Fonction du responsable dans l'organisation */
    @IsOptional() @Transform(nettoyer) @IsString() @MaxLength(150)
    fonction?: string;

    /** Téléphone de contact */
    @Transform(nettoyer) @IsString() @MinLength(8, { message: "Le téléphone est obligatoire." }) @MaxLength(40)
    telephone: string;

    /** Adresse e-mail de contact (l'accusé de réception y est envoyé) */
    @Transform(minuscules) @IsEmail({}, { message: "Adresse e-mail invalide." }) @MaxLength(200)
    email: string;

    /** Site internet de l'organisation */
    @IsOptional() @Transform(nettoyer) @IsUrl({ require_protocol: true }, { message: "Adresse du site invalide (https://…)." }) @MaxLength(300)
    siteWeb?: string;

    /** Domaine du partenariat (ex. : éducation inclusive, emploi, santé…) */
    @Transform(nettoyer) @IsString() @MinLength(2, { message: "Indiquez le domaine du partenariat." }) @MaxLength(150)
    domainePartenariat: string;

    /** Type de collaboration envisagée (ex. : financement, appui technique, mécénat…) */
    @Transform(nettoyer) @IsString() @MinLength(2, { message: "Indiquez le type de collaboration." }) @MaxLength(150)
    typeCollaboration: string;

    /** Présentation du projet de partenariat */
    @Transform(nettoyer) @IsString() @MinLength(10, { message: "Présentez votre projet (10 caractères minimum)." }) @MaxLength(5000)
    message: string;
}
