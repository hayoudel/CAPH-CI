import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { UtilisateurConnecte } from "../../common/decorators/auth.decorators";
import { SEL } from "../../common/utils/content.helpers";
import { paginer, recherche, resultat } from "../../common/utils/pagination";
import { PrismaService } from "../../prisma/prisma.service";
import { ActivityLogService } from "../activity-log/activity-log.service";
import { InscriptionMajDto, InscriptionQueryDto, TraitementDto, TraitementQueryDto } from "./dto/form-requests.dto";
import { LIBELLES } from "./form-requests.constants";
import { referencePartenariat } from "./public-partnerships.service";

@Injectable()
export class FormRequestsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly journal: ActivityLogService,
    ) {}

    async partenariats(q: TraitementQueryDto) {
        const { skip, take, page, limit } = paginer(q);
        // Une référence « PAR-2026-00012 » saisie dans la recherche retrouve directement la demande
        const ref = /^PAR-\d{4}-(\d+)$/i.exec(q.q?.trim() ?? "");
        const where: Prisma.DemandePartenariatWhereInput = {
            statut: q.statut,
            ...(ref ? { id: Number(ref[1]) } : { OR: recherche(q.q, ["organisation", "responsable", "email", "domainePartenariat"]) }),
        };
        const [items, total] = await this.prisma.$transaction([
            this.prisma.demandePartenariat.findMany({ where, include: { traiteePar: SEL.personne }, orderBy: { createdAt: "desc" }, skip, take }),
            this.prisma.demandePartenariat.count({ where }),
        ]);
        return resultat(items.map((d) => ({ ...d, reference: referencePartenariat(d) })), total, page, limit);
    }

    async partenariat(id: number) {
        const d = await this.prisma.demandePartenariat.findUniqueOrThrow({ where: { id }, include: { traiteePar: SEL.personne } });
        return { ...d, reference: referencePartenariat(d) };
    }

    async traiterPartenariat(id: number, dto: TraitementDto, user: UtilisateurConnecte) {
        const avant = await this.prisma.demandePartenariat.findUniqueOrThrow({ where: { id } });
        const d = await this.prisma.demandePartenariat.update({
            where: { id },
            data: { ...dto, traiteeParId: user.id },
            include: { traiteePar: SEL.personne },
        });
        const action =
            dto.statut && dto.statut !== avant.statut
                ? `Demande de partenariat « ${d.organisation} » : ${LIBELLES[avant.statut]} → ${LIBELLES[dto.statut]}`
                : `Note ajoutée à la demande de partenariat « ${d.organisation} »`;
        await this.journal.enregistrer({ userId: user.id, utilisateurNom: user.nomComplet, module: "Formulaire · Partenariat", action, elementId: id });
        return d;
    }

    async inscriptions(q: InscriptionQueryDto) {
        const { skip, take, page, limit } = paginer(q);
        const where: Prisma.InscriptionWhereInput = {
            statut: q.statut,
            evenementId: q.evenementId,
            formationId: q.formationId,
            OR: recherche(q.q, ["nomPrenoms", "email", "organisation"]),
        };
        const [items, total] = await this.prisma.$transaction([
            this.prisma.inscription.findMany({
                where,
                include: {
                    evenement: { select: { id: true, titre: true, dateDebut: true } },
                    formation: { select: { id: true, titre: true, dateSession: true } },
                },
                orderBy: { createdAt: "desc" },
                skip,
                take,
            }),
            this.prisma.inscription.count({ where }),
        ]);
        return resultat(items, total, page, limit);
    }

    async traiterInscription(id: number, dto: InscriptionMajDto, user: UtilisateurConnecte) {
        const avant = await this.prisma.inscription.findUniqueOrThrow({ where: { id } });
        const i = await this.prisma.inscription.update({
            where: { id },
            data: { statut: dto.statut },
            include: { evenement: { select: { id: true, titre: true } }, formation: { select: { id: true, titre: true } } },
        });
        await this.journal.enregistrer({
            userId: user.id,
            utilisateurNom: user.nomComplet,
            module: "Formulaire · Inscription",
            action: `Inscription de ${i.nomPrenoms} (${i.evenement?.titre ?? i.formation?.titre ?? "—"}) : ${LIBELLES[avant.statut]} → ${LIBELLES[dto.statut]}`,
            elementId: id,
        });
        return i;
    }

    /** Compteurs pour les onglets de l'espace Formulaire. */
    async compteurs() {
        const [adhesions, partenariats, inscriptions] = await Promise.all([
            this.prisma.demandeAdhesion.groupBy({ by: ["statut"], _count: true }),
            this.prisma.demandePartenariat.groupBy({ by: ["statut"], _count: true }),
            this.prisma.inscription.groupBy({ by: ["statut"], _count: true }),
        ]);
        const versObjet = (rows: { statut: string; _count: number }[]) => Object.fromEntries(rows.map((r) => [r.statut, r._count]));
        return { adhesions: versObjet(adhesions), partenariats: versObjet(partenariats), inscriptions: versObjet(inscriptions) };
    }
}
