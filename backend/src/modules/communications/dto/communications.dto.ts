import { PartialType } from "@nestjs/mapped-types";
import { CibleCommunication } from "@prisma/client";
import { Transform, Type } from "class-transformer";
import { ArrayMaxSize, IsArray, IsBoolean, IsEnum, IsInt, IsOptional, IsString, MaxLength, MinLength } from "class-validator";
import { ChampDate, vide } from "../../../common/utils/content.helpers";
import { ListeQueryDto } from "../../../common/utils/pagination";

export class CommunicationDto {
    @IsString() @MinLength(3, { message: "Le titre doit contenir au moins 3 caractères." }) @MaxLength(200) titre: string;
    @IsString() @MinLength(1, { message: "Le contenu est obligatoire." }) contenu: string;

    /** TOUS : tous les membres ; ADHERENT : les adhérents sélectionnés (« Nouveaux membres », voir adherentIds) ; DELEGATION : les OPH d'une délégation (non proposé dans le back-office). */
    @IsEnum(CibleCommunication, { message: "Destinataires invalides (TOUS, DELEGATION ou ADHERENT)." }) cible: CibleCommunication;
    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() delegationId?: number | null;
    /** Ancien ciblage d'un seul adhérent (conservé pour compatibilité) : préférer adherentIds. */
    @IsOptional() @Transform(vide) @Type(() => Number) @IsInt() adherentId?: number | null;
    /** Adhérents destinataires (cible ADHERENT) : au moins un. */
    @IsOptional() @IsArray() @ArrayMaxSize(500) @Type(() => Number) @IsInt({ each: true }) adherentIds?: number[];

    /** Résultat de POST /admin/uploads (privé conseillé) */
    @IsOptional() @Transform(vide) @IsString() pieceJointeUrl?: string | null;

    /** Date de diffusion (par défaut : maintenant) */
    @ChampDate() publieeLe?: Date | null;
}

export class CommunicationMajDto extends PartialType(CommunicationDto) {}

export class CommunicationQueryDto extends ListeQueryDto {
    @IsOptional() @IsEnum(CibleCommunication) cible?: CibleCommunication;
    /** true : communications archivées */
    @IsOptional() @Transform(({ value }) => value === true || value === "true") @IsBoolean() archivees?: boolean;
}
