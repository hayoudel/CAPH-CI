import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { delegationImposee } from "../../common/constants/permissions";
import { UtilisateurConnecte } from "../../common/decorators/auth.decorators";
import { paginer, recherche, resultat } from "../../common/utils/pagination";
import { PrismaService } from "../../prisma/prisma.service";
import { ActivityLogService } from "../activity-log/activity-log.service";
import { ReferencesService } from "../references/references.service";
import { INCLUDE } from "./delegations.constants";
import { DelegationDto, DelegationMajDto, DelegationQueryDto } from "./dto/delegations.dto";

@Injectable()
export class DelegationsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly referentiels: ReferencesService,
        private readonly journal: ActivityLogService,
    ) {}

    async liste(q: DelegationQueryDto, user: UtilisateurConnecte) {
        const { skip, take, page, limit } = paginer(q);
        const where: Prisma.DelegationWhereInput = {
            id: delegationImposee(user),
            regionId: q.regionId,
            statut: q.statut,
            ophId: q.ophId,
            OR: recherche(q.q, ["nom", "commune", "responsableNom"]),
        };
        const [items, total] = await this.prisma.$transaction([
            this.prisma.delegation.findMany({ where, include: INCLUDE, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip, take }),
            this.prisma.delegation.count({ where }),
        ]);
        return resultat(items, total, page, limit);
    }

    options() {
        return this.prisma.delegation.findMany({ select: { id: true, nom: true, statut: true }, orderBy: { nom: "asc" } });
    }

    detail(id: number, user: UtilisateurConnecte) {
        const imposee = delegationImposee(user);
        if (imposee !== undefined && imposee !== id) throw new NotFoundException("Délégation introuvable.");
        return this.prisma.delegation.findUniqueOrThrow({
            where: { id },
            include: {
                ...INCLUDE,
                users: { where: { role: "RESPONSABLE_DE_DELEGATION" }, select: { id: true, nom: true, prenoms: true, email: true, telephone: true } },
            },
        });
    }

    async creer(dto: DelegationDto, user: UtilisateurConnecte) {
        await this.referentiels.verifier(dto.regionId, "REGION");
        await this.verifierOph(dto.ophId);
        const d = await this.prisma.delegation.create({ data: dto, include: INCLUDE });
        await this.journal.enregistrer({
            userId: user.id,
            utilisateurNom: user.nomComplet,
            module: "Délégations",
            action: `Création de la délégation « ${d.nom} »`,
            elementId: d.id,
        });
        return d;
    }

    async modifier(id: number, dto: DelegationMajDto, user: UtilisateurConnecte) {
        const imposee = delegationImposee(user);
        if (imposee !== undefined && imposee !== id) throw new ForbiddenException("Vous ne pouvez modifier que votre délégation.");
        const actuel = await this.prisma.delegation.findUniqueOrThrow({ where: { id } });
        if (imposee !== undefined) {
            // Le Responsable de délégation met à jour sa fiche (responsable, contacts, adresse, description, GPS),
            // pas le nom, la région ni le statut, qui restent à la Direction.
            const change = (["nom", "regionId", "statut", "ophId"] as const).some((k) => dto[k] !== undefined && dto[k] !== actuel[k]);
            if (change) throw new ForbiddenException("Le nom, la région, le statut et l'OPH de la délégation sont gérés par la Direction.");
        }
        await this.referentiels.verifier(dto.regionId, "REGION", actuel.regionId);
        await this.verifierOph(dto.ophId);
        const d = await this.prisma.delegation.update({ where: { id }, data: dto, include: INCLUDE });
        await this.journal.enregistrer({
            userId: user.id,
            utilisateurNom: user.nomComplet,
            module: "Délégations",
            action: `Modification de la délégation « ${d.nom} »`,
            elementId: id,
        });
        return d;
    }

    /** L'OPH choisie doit exister et être une organisation (personne morale). */
    private async verifierOph(ophId?: number | null) {
        if (!ophId) return;
        const oph = await this.prisma.adherent.findUnique({ where: { id: ophId }, select: { type: true } });
        if (!oph || oph.type !== "PERSONNE_MORALE") throw new BadRequestException({ message: "OPH introuvable.", erreurs: [{ champ: "ophId", messages: ["Choisissez une OPH existante."] }] });
    }
}
