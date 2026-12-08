import { BadRequestException, Injectable } from "@nestjs/common";
import { UtilisateurConnecte } from "../../common/decorators/auth.decorators";
import { VISIBLE_CAPH, filtreOrganisation, verifierOrganisation, verifierPeriode } from "../../common/utils/content.helpers";
import { recherche } from "../../common/utils/pagination";
import { slugUnique } from "../../common/utils/slug";
import { PrismaService } from "../../prisma/prisma.service";
import { ActivityLogService } from "../activity-log/activity-log.service";
import { ReferencesService } from "../references/references.service";
import { EvenementDto, EvenementMajDto, EvenementQueryDto } from "./dto/events.dto";
import { INCLUDE } from "./events.constants";

@Injectable()
export class EventsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly referentiels: ReferencesService,
        private readonly journal: ActivityLogService,
    ) {}

    /** Pas de pagination : le calendrier demande une période (un mois). */
    liste(q: EvenementQueryDto) {
        const du = q.du ? new Date(q.du) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
        const au = q.au ? new Date(q.au) : new Date(du.getFullYear(), du.getMonth() + 1, 1);
        if (au.getTime() - du.getTime() > 400 * 86_400_000) throw new BadRequestException("Période trop longue (13 mois maximum).");
        return this.prisma.evenement.findMany({
            where: {
                ...VISIBLE_CAPH,
                ...filtreOrganisation(q.organisation),
                typeId: q.typeId,
                // l'événement chevauche la période
                dateDebut: { lt: au },
                OR: [{ dateFin: { gte: du } }, { dateFin: null, dateDebut: { gte: du } }],
                AND: q.q ? [{ OR: recherche(q.q, ["titre", "lieu"]) }] : undefined,
            },
            include: INCLUDE,
            orderBy: { dateDebut: "asc" },
            take: 500,
        });
    }

    detail(id: number) {
        return this.prisma.evenement.findUniqueOrThrow({ where: { id }, include: INCLUDE });
    }

    async creer(dto: EvenementDto, user: UtilisateurConnecte) {
        await this.verifier(dto);
        const slug = await slugUnique(dto.titre, async (s) => !!(await this.prisma.evenement.findUnique({ where: { slug: s } })));
        const ev = await this.prisma.evenement.create({
            data: { ...dto, slug, statut: dto.statut ?? "PUBLIEE", statutValidation: "VALIDEE" },
            include: INCLUDE,
        });
        await this.tracer(user, `Création de l'événement « ${ev.titre} »`, ev.id);
        return ev;
    }

    async modifier(id: number, dto: EvenementMajDto, user: UtilisateurConnecte) {
        const actuel = await this.prisma.evenement.findUniqueOrThrow({ where: { id } });
        await this.verifier(
            { ...dto, dateDebut: dto.dateDebut ?? actuel.dateDebut, dateFin: dto.dateFin === undefined ? actuel.dateFin : dto.dateFin },
            actuel,
        );
        const ev = await this.prisma.evenement.update({ where: { id }, data: dto, include: INCLUDE });
        await this.tracer(user, `Modification de l'événement « ${ev.titre} »`, id);
        return ev;
    }

    async supprimer(id: number, user: UtilisateurConnecte) {
        const ev = await this.prisma.evenement.delete({ where: { id } });
        await this.tracer(user, `Suppression de l'événement « ${ev.titre} »`, id);
    }

    private async verifier(dto: Partial<EvenementDto>, actuel?: { typeId: number }) {
        verifierPeriode(dto.dateDebut, dto.dateFin);
        if (dto.typeId !== undefined) await this.referentiels.verifier(dto.typeId, "TYPE_EVENEMENT", actuel?.typeId);
        await verifierOrganisation(this.prisma, dto.adherentId);
    }

    private tracer(user: UtilisateurConnecte, action: string, id: number) {
        return this.journal.enregistrer({ userId: user.id, utilisateurNom: user.nomComplet, module: "Agenda", action, elementId: id });
    }
}
