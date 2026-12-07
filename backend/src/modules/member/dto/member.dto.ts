import { OmitType, PartialType } from "@nestjs/mapped-types";
import { StatutRapport, StatutValidation, TypeRapport, Visibilite } from "@prisma/client";
import { Transform, Type } from "class-transformer";
import {
    ArrayMaxSize,
    IsArray,
    IsBoolean,
    IsEmail,
    IsEnum,
    IsIn,
    IsInt,
    IsOptional,
    IsString,
    Max,
    MaxLength,
    Min,
    MinLength,
} from "class-validator";
import { vide } from "../../../common/utils/content.helpers";
import { ListeQueryDto } from "../../../common/utils/pagination";
import { ActualiteDto } from "../../news/dto/news.dto";
import { EvenementDto } from "../../events/dto/events.dto";
import { OpportuniteDto } from "../../opportunities/dto/opportunities.dto";
import { ProjetDto } from "../../projects/dto/projects.dto";
import { ROLES_EQUIPE, type RoleEquipe } from "../member.constants";

const minuscules = ({ value }: { value: unknown }) => (typeof value === "string" ? value.trim().toLowerCase() : value);

// ─── Mon compte ───

export class MonCompteDto {
    @IsOptional() @IsString() @MinLength(1) @MaxLength(80) nom?: string;
    @IsOptional() @IsString() @MinLength(1) @MaxLength(120) prenoms?: string;
    @IsOptional() @Transform(vide) @IsString() @MaxLength(40) telephone?: string | null;
    @IsOptional() @Transform(vide) @IsString() @MaxLength(120) fonction?: string | null;
    /** Résultat de POST /member/uploads?prive=false */
    @IsOptional() @Transform(vide) @IsString() avatarUrl?: string | null;
}

// ─── Mon OPH ───

export class OrganisationMajDto {
    @IsOptional() @Transform(vide) @IsString() @MaxLength(40) sigle?: string | null;
    /** Résultat de POST /member/uploads?prive=false */
    @IsOptional() @Transform(vide) @IsString() logoUrl?: string | null;
    @IsOptional() @Transform(vide) @IsString() @MaxLength(300) siege?: string | null;
    @IsOptional() @Transform(vide) @IsString() @MaxLength(5000) description?: string | null;
    @IsOptional() @Transform(vide) @IsString() @MaxLength(120) ville?: string | null;
    @IsOptional() @Transform(vide) @IsString() @MaxLength(40) telephone?: string | null;
    @IsOptional() @Transform(vide) @IsEmail({}, { message: "E-mail invalide." }) email?: string | null;
    @IsOptional() @Transform(vide) @IsString() @MaxLength(500) domaineZoneIntervention?: string | null;
    @IsOptional() @Transform(vide) @IsString() @MaxLength(160) representantNom?: string | null;
    @IsOptional() @Transform(vide) @IsString() @MaxLength(120) representantFonction?: string | null;
    @IsOptional() @Transform(vide) @IsString() @MaxLength(40) representantTelephone?: string | null;
    @IsOptional() @Transform(vide) @IsEmail({}, { message: "E-mail invalide." }) representantEmail?: string | null;

    @IsOptional() @IsArray() @ArrayMaxSize(20) @Type(() => Number) @IsInt({ each: true })
    typeHandicapIds?: number[];
}

/** Coordonnées que l'OPH accepte de publier dans l'annuaire public. */
export class VisibiliteDto {
    @IsOptional() @IsBoolean() publierTelephone?: boolean;
    @IsOptional() @IsBoolean() publierEmail?: boolean;
    @IsOptional() @IsBoolean() publierAdresse?: boolean;
}

export class InviterMembreDto {
    @IsString() @MinLength(1, { message: "Le nom est obligatoire." }) @MaxLength(80) nom: string;
    @IsString() @MinLength(1, { message: "Les prénoms sont obligatoires." }) @MaxLength(120) prenoms: string;
    @Transform(minuscules) @IsEmail({}, { message: "Adresse e-mail invalide." }) email: string;
    @IsOptional() @IsString() @MaxLength(40) telephone?: string;
    @IsOptional() @IsString() @MaxLength(120) fonction?: string;
    @IsIn(ROLES_EQUIPE as unknown as string[], { message: "Rôle invalide : Secrétaire général ou Trésorier." }) role: RoleEquipe;
}

export class ModifierMembreDto {
    @IsOptional() @IsIn(ROLES_EQUIPE as unknown as string[], { message: "Rôle invalide : Secrétaire général ou Trésorier." }) role?: RoleEquipe;
    @IsOptional() @Transform(vide) @IsString() @MaxLength(40) telephone?: string | null;
    @IsOptional() @Transform(vide) @IsString() @MaxLength(120) fonction?: string | null;
}

// ─── Propositions ───

export class PropositionQueryDto extends ListeQueryDto {
    @IsOptional() @IsEnum(StatutValidation) statutValidation?: StatutValidation;
}

export class ActualiteMembreDto extends OmitType(ActualiteDto, [
    "adherentId",
    "statut",
    "misEnAvant",
    "datePlanifiee",
    "datePublication",
    "delegationId",
    "projetId",
] as const) {}
export class ActualiteMembreMajDto extends PartialType(ActualiteMembreDto) {}

export class ProjetMembreDto extends OmitType(ProjetDto, ["adherentId", "statutPublication", "misEnAvant", "partenaireIds"] as const) {}
export class ProjetMembreMajDto extends PartialType(ProjetMembreDto) {}

export class OpportuniteMembreDto extends OmitType(OpportuniteDto, ["adherentId", "statut", "reserveeMembres"] as const) {}
export class OpportuniteMembreMajDto extends PartialType(OpportuniteMembreDto) {}

export class EvenementMembreDto extends OmitType(EvenementDto, ["adherentId", "statut", "delegationId", "inscriptionOuverte", "placesMax"] as const) {}
export class EvenementMembreMajDto extends PartialType(EvenementMembreDto) {}

export class DocumentMembreDto {
    @IsString() @MinLength(2, { message: "Le titre est obligatoire." }) @MaxLength(200) titre: string;
    @IsOptional() @IsString() @MaxLength(1000) description?: string;
    @Type(() => Number) @IsInt({ message: "La catégorie est obligatoire." }) categorieId: number;
    /** PUBLIC : site public ; MEMBRES : espace membres uniquement. */
    @IsOptional() @IsIn([Visibilite.PUBLIC, Visibilite.MEMBRES], { message: "Visibilité invalide." }) visibilite?: Visibilite;

    /** Résultat de POST /member/uploads (privé) */
    @IsString() @MinLength(1, { message: "Le fichier est obligatoire." }) fichierUrl: string;
    @IsString() nomFichier: string;
    @IsString() mimeType: string;
    @Type(() => Number) @IsInt() @Min(0) taille: number;
    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() @Min(1990) @Max(2100) annee?: number | null;
}
export class DocumentMembreMajDto extends PartialType(DocumentMembreDto) {}

// ─── Contenus publiés ───

export class OpportunitesMembreQueryDto extends ListeQueryDto {
    @IsOptional() @Type(() => Number) @IsInt() typeId?: number;
    @IsOptional() @Type(() => Number) @IsInt() secteurId?: number;
    @IsOptional() @Type(() => Number) @IsInt() regionId?: number;
    /** true : uniquement les opportunités réservées aux membres */
    @IsOptional() @Transform(({ value }) => value === true || value === "true") @IsBoolean() reservees?: boolean;
    /** true : inclure les opportunités dont la date limite est passée */
    @IsOptional() @Transform(({ value }) => value === true || value === "true") @IsBoolean() expirees?: boolean;
}

export class EvenementsMembreQueryDto extends ListeQueryDto {
    @IsOptional() @Type(() => Number) @IsInt() typeId?: number;
    /** true : événements passés (sinon à venir) */
    @IsOptional() @Transform(({ value }) => value === true || value === "true") @IsBoolean() passes?: boolean;
}

export class DocumentsMembreQueryDto extends ListeQueryDto {
    @IsOptional() @Type(() => Number) @IsInt() categorieId?: number;
    @IsOptional() @Type(() => Number) @IsInt() annee?: number;
}

// ─── Rapports ───

export class RapportMembreDto {
    @IsEnum(TypeRapport, { message: "Type de rapport invalide (ACTIVITE ou FINANCIER)." }) type: TypeRapport;
    @IsString() @MinLength(3, { message: "Le titre doit contenir au moins 3 caractères." }) @MaxLength(200) titre: string;
    /** Ex. « 2026 », « 1er semestre 2026 » */
    @IsString() @MinLength(1, { message: "La période est obligatoire." }) @MaxLength(100) periode: string;
    @IsOptional() @IsString() @MaxLength(2000) description?: string;

    /** Résultat de POST /member/uploads (privé) */
    @IsString() @MinLength(1, { message: "Le fichier du rapport est obligatoire." }) fichierUrl: string;
    @IsString() nomFichier: string;
    @IsString() mimeType: string;
    @Type(() => Number) @IsInt() @Min(0) taille: number;
}
export class RapportMembreMajDto extends PartialType(OmitType(RapportMembreDto, ["type"] as const)) {}

export class RapportsMembreQueryDto extends ListeQueryDto {
    @IsOptional() @IsEnum(TypeRapport) type?: TypeRapport;
    @IsOptional() @IsEnum(StatutRapport) statut?: StatutRapport;
}

// ─── Communications ───

export class CommunicationsMembreQueryDto extends ListeQueryDto {
    /** true : uniquement les communications non lues */
    @IsOptional() @Transform(({ value }) => value === true || value === "true") @IsBoolean() nonLues?: boolean;
}
