import { NatureDemande, StatutDemandeAdhesion, TypeAdherent } from "@prisma/client";
import { ArrayMinSize, IsArray, IsEnum, IsIn, IsOptional, IsString, MaxLength, MinLength, ValidateIf } from "class-validator";
import { ListeQueryDto } from "../../../common/utils/pagination";
import { AUTRES_PIECES_COMPLEMENT, PIECES_COMPLEMENT } from "../memberships.constants";

export class AdhesionQueryDto extends ListeQueryDto {
    @IsOptional() @IsEnum(StatutDemandeAdhesion) statut?: StatutDemandeAdhesion;
    @IsOptional() @IsEnum(TypeAdherent) typeDemandeur?: TypeAdherent;
    @IsOptional() @IsEnum(NatureDemande) nature?: NatureDemande;
    /** "1" : uniquement les dossiers dont le demandeur a répondu à un complément non encore traité. */
    @IsOptional() @IsIn(["1"]) complementRecu?: "1";
}

export class EtapeDto {
    @IsIn(["VERIFICATION", "COMPLEMENT_DEMANDE", "VALIDATION_EN_COURS"], { message: "Étape invalide." })
    statut: "VERIFICATION" | "COMPLEMENT_DEMANDE" | "VALIDATION_EN_COURS";

    /** Pièces manquantes cochées par l'admin (complément). */
    @ValidateIf((o: EtapeDto) => o.statut === "COMPLEMENT_DEMANDE")
    @IsArray({ message: "Sélectionnez au moins une pièce manquante." })
    @ArrayMinSize(1, { message: "Sélectionnez au moins une pièce manquante." })
    @IsIn(PIECES_COMPLEMENT, { each: true, message: "Pièce demandée invalide." })
    piecesManquantes?: string[];

    /** Message optionnel ; obligatoire si "Autres pièces" est coché. */
    @IsOptional()
    @IsString()
    @MaxLength(2000)
    message?: string;

    // validation conditionnelle gérée dans le service (message requis si "Autres pièces")
}

export class DecisionDto {
    @IsIn(["ACCEPTEE", "REFUSEE"]) decision: "ACCEPTEE" | "REFUSEE";

    @ValidateIf((o: DecisionDto) => o.decision === "REFUSEE")
    @IsString() @MinLength(5, { message: "Le motif du refus est obligatoire." }) @MaxLength(2000)
    motif?: string;
}
