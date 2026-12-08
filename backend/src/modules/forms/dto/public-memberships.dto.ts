import { CategoriePersonne, NatureDemande, TypeAdherent } from "@prisma/client";
import { Transform, Type } from "class-transformer";
import { IsBoolean, IsEmail, IsEnum, IsInt, IsOptional, IsString, MaxLength, MinLength, ValidateIf } from "class-validator";
import { ChampDate, vide } from "../../../common/utils/content.helpers";

const minuscules = ({ value }: { value: unknown }) => (typeof value === "string" ? value.trim().toLowerCase() : value);
const morale = (o: DemandeAdhesionPubliqueDto) => o.typeDemandeur === "PERSONNE_MORALE";
const physique = (o: DemandeAdhesionPubliqueDto) => o.typeDemandeur === "PERSONNE_PHYSIQUE";

/** Formulaire d'adhésion du site public (champ « donnees » du multipart, en JSON). */
export class DemandeAdhesionPubliqueDto {
    @IsOptional() @IsEnum(NatureDemande) nature?: NatureDemande;
    @IsEnum(TypeAdherent, { message: "Type de demandeur invalide (PERSONNE_MORALE ou PERSONNE_PHYSIQUE)." }) typeDemandeur: TypeAdherent;
    @IsOptional() @IsBoolean() membreHonoraire?: boolean;

    /** Renouvellement : numéro d'adhérent actuel */
    @ValidateIf((o: DemandeAdhesionPubliqueDto) => o.nature === "RENOUVELLEMENT")
    @IsString({ message: "Indiquez votre numéro d'adhérent pour un renouvellement." }) @MaxLength(40)
    numeroAdherent?: string;

    @IsString() @MinLength(8, { message: "Le téléphone est obligatoire." }) @MaxLength(40) telephone: string;
    @IsOptional() @Transform(minuscules) @IsEmail({}, { message: "Adresse e-mail invalide." }) email?: string;

    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() delegationSolliciteeId?: number | null;
    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() delegationDerogatoireId?: number | null;
    @ValidateIf((o: DemandeAdhesionPubliqueDto) => !!o.delegationDerogatoireId)
    @IsString({ message: "Expliquez pourquoi vous demandez une autre délégation." }) @MinLength(5) @MaxLength(1000)
    motifDerogation?: string;

    // ── Personne morale
    @ValidateIf(morale) @IsString({ message: "La dénomination est obligatoire." }) @MinLength(2) @MaxLength(200) denomination?: string;
    @IsOptional() @IsString() @MaxLength(300) siege?: string;
    @IsOptional() @IsString() @MaxLength(500) domaineZoneIntervention?: string;
    @IsOptional() @IsString() @MaxLength(80) numeroRecepisse?: string;
    @ValidateIf(morale) @IsString({ message: "Le nom du représentant est obligatoire." }) @MinLength(2) @MaxLength(160) representantNom?: string;
    @IsOptional() @IsString() @MaxLength(120) representantFonction?: string;
    @IsOptional() @IsString() @MaxLength(40) representantTelephone?: string;
    @ValidateIf(morale) @Transform(minuscules) @IsEmail({}, { message: "E-mail du représentant invalide : il servira à créer son compte." })
    representantEmail?: string;
    @IsOptional() @IsString() @MaxLength(160) secretaireNom?: string;
    @IsOptional() @IsString() @MaxLength(40) secretaireTelephone?: string;
    @IsOptional() @Transform(minuscules) @IsEmail({}, { message: "E-mail du secrétaire invalide." }) secretaireEmail?: string;
    @IsOptional() @IsString() @MaxLength(160) tresorierNom?: string;
    @IsOptional() @IsString() @MaxLength(40) tresorierTelephone?: string;
    @IsOptional() @Transform(minuscules) @IsEmail({}, { message: "E-mail du trésorier invalide." }) tresorierEmail?: string;

    // ── Personne physique
    @ValidateIf(physique) @IsString({ message: "Le nom est obligatoire." }) @MinLength(1) @MaxLength(80) nom?: string;
    @ValidateIf(physique) @IsString({ message: "Les prénoms sont obligatoires." }) @MinLength(1) @MaxLength(120) prenoms?: string;
    @ChampDate() dateNaissance?: Date | null;
    @IsOptional() @IsString() @MaxLength(120) lieuNaissance?: string;
    @IsOptional() @IsString() @MaxLength(80) pays?: string;
    @IsOptional() @IsString() @MaxLength(120) ville?: string;
    @IsOptional() @IsString() @MaxLength(120) commune?: string;
    @IsOptional() @IsString() @MaxLength(120) quartier?: string;
    @IsOptional() @IsString() @MaxLength(120) profession?: string;
    @ValidateIf(physique) @IsEnum(CategoriePersonne, { message: "Précisez votre situation (catégorie)." }) categoriePersonne?: CategoriePersonne;
    @IsOptional() @IsString() @MaxLength(300) categoriePrecision?: string;
    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() typeHandicapId?: number | null;
    @IsOptional() @IsString() @MaxLength(1000) besoinsAmenagement?: string;
    @IsOptional() @IsString() @MaxLength(160) tuteurNom?: string;
    @IsOptional() @IsString() @MaxLength(80) tuteurContact?: string;
}

/** Corps multipart : « donnees » (JSON du formulaire) + fichiers « pieces » + « typesPieces » (JSON, même ordre). */
export class DepotMultipartDto {
    @IsString({ message: "Le formulaire est manquant (champ « donnees »)." }) donnees: string;
    @IsOptional() @IsString() typesPieces?: string;
}

export class SuiviDemandeDto {
    @Transform(({ value }) => (typeof value === "string" ? value.trim().toUpperCase() : value))
    @IsString() @MinLength(4) @MaxLength(40) numeroDossier: string;
    @Transform(minuscules) @IsEmail({}, { message: "Adresse e-mail invalide." }) email: string;
}

export class ComplementMultipartDto extends SuiviDemandeDto {
    @IsOptional() @IsString() @MaxLength(2000) message?: string;
    @IsOptional() @IsString() typesPieces?: string;
}
