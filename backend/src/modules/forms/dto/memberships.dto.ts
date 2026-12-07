import { NatureDemande, StatutDemandeAdhesion, TypeAdherent } from "@prisma/client";
import { IsEnum, IsIn, IsOptional, IsString, MaxLength, MinLength, ValidateIf } from "class-validator";
import { ListeQueryDto } from "../../../common/utils/pagination";

export class AdhesionQueryDto extends ListeQueryDto {
    @IsOptional() @IsEnum(StatutDemandeAdhesion) statut?: StatutDemandeAdhesion;
    @IsOptional() @IsEnum(TypeAdherent) typeDemandeur?: TypeAdherent;
    @IsOptional() @IsEnum(NatureDemande) nature?: NatureDemande;
}

export class EtapeDto {
    @IsIn(["VERIFICATION", "COMPLEMENT_DEMANDE", "VALIDATION_EN_COURS"], { message: "Étape invalide." })
    statut: "VERIFICATION" | "COMPLEMENT_DEMANDE" | "VALIDATION_EN_COURS";

    /** Obligatoire pour une demande de complément : envoyé au demandeur. */
    @ValidateIf((o: EtapeDto) => o.statut === "COMPLEMENT_DEMANDE")
    @IsString() @MinLength(5, { message: "Précisez les informations ou pièces manquantes." }) @MaxLength(2000)
    message?: string;
}

export class DecisionDto {
    @IsIn(["ACCEPTEE", "REFUSEE"]) decision: "ACCEPTEE" | "REFUSEE";

    @ValidateIf((o: DecisionDto) => o.decision === "REFUSEE")
    @IsString() @MinLength(5, { message: "Le motif du refus est obligatoire." }) @MaxLength(2000)
    motif?: string;
}
