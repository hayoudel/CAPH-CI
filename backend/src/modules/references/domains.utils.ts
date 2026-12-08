import { BadRequestException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

/** Domaine choisi pour un contenu : doit exister et être actif, sauf valeur historique. */
export async function verifierDomaine(prisma: PrismaService, id: number | null | undefined, actuel?: number | null) {
    if (id == null) return;
    const d = await prisma.domaineIntervention.findUnique({ where: { id } });
    if (!d) throw new BadRequestException("Domaine d'intervention inconnu.");
    if (!d.actif && d.id !== actuel) throw new BadRequestException(`Le domaine « ${d.titre} » est désactivé. Choisissez un domaine actif.`);
}
