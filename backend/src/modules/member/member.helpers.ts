import { BadRequestException, ForbiddenException } from "@nestjs/common";
import { Adherent } from "@prisma/client";
import { UtilisateurConnecte } from "../../common/decorators/auth.decorators";
import { PrismaService } from "../../prisma/prisma.service";

/**
 * Adhérent du compte connecté.
 * - ecriture : l'adhésion doit être ACTIVE (une OPH suspendue ou radiée consulte, mais ne publie plus).
 * - oph : l'adhérent doit être une personne morale.
 */
export async function adherentDuMembre(
    prisma: PrismaService,
    user: UtilisateurConnecte,
    options: { ecriture?: boolean; oph?: boolean } = {},
): Promise<Adherent> {
    if (!user.adherentId) throw new ForbiddenException("Votre compte n'est rattaché à aucun adhérent.");
    const adherent = await prisma.adherent.findUnique({ where: { id: user.adherentId } });
    if (!adherent) throw new ForbiddenException("Votre compte n'est rattaché à aucun adhérent.");
    if (options.oph && adherent.type !== "PERSONNE_MORALE") throw new ForbiddenException("Cet espace est réservé aux OPH.");
    if (options.ecriture && adherent.statut !== "ACTIF") {
        throw new ForbiddenException("Votre adhésion n'est pas active : cette action n'est pas disponible.");
    }
    return adherent;
}

/** Fichier déposé avec POST /member/uploads : privé (documents, rapports) ou public (images). */
export function verifierFichierPrive(url: string | null | undefined) {
    if (url && !url.startsWith("prive/")) throw new BadRequestException("Le fichier doit être déposé en privé (POST /api/member/uploads).");
}

export function verifierImagePublique(url: string | null | undefined) {
    if (url && !url.startsWith("/uploads/")) {
        throw new BadRequestException("L'image doit être déposée en public (POST /api/member/uploads?prive=false).");
    }
}
