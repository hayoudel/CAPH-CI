import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { UtilisateurConnecte } from "../../common/decorators/auth.decorators";
import { paginer, recherche, resultat } from "../../common/utils/pagination";
import { PrismaService } from "../../prisma/prisma.service";
import { ActivityLogService } from "../activity-log/activity-log.service";
import { ReferencesService } from "../references/references.service";
import { PartenaireDto, PartenaireMajDto, PartenaireQueryDto } from "./dto/partners.dto";
import { INCLUDE } from "./partners.constants";

@Injectable()
export class PartnersService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly referentiels: ReferencesService,
        private readonly journal: ActivityLogService,
    ) {}

    async liste(q: PartenaireQueryDto) {
        const { skip, take, page, limit } = paginer(q);
        const where: Prisma.PartenaireWhereInput = { typeId: q.typeId, visibleAccueil: q.visibleAccueil, OR: recherche(q.q, ["nom", "sigle", "pays"]) };
        const [items, total] = await this.prisma.$transaction([
            this.prisma.partenaire.findMany({ where, include: INCLUDE, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip, take }),
            this.prisma.partenaire.count({ where }),
        ]);
        return resultat(items, total, page, limit);
    }

    options() {
        return this.prisma.partenaire.findMany({ where: { actif: true }, select: { id: true, nom: true, sigle: true }, orderBy: { nom: "asc" } });
    }

    detail(id: number) {
        return this.prisma.partenaire.findUniqueOrThrow({
            where: { id },
            include: { ...INCLUDE, projets: { include: { projet: { select: { id: true, titre: true, statut: true } } } } },
        });
    }

    async creer(dto: PartenaireDto, user: UtilisateurConnecte) {
        if (dto.typeId != null) await this.referentiels.verifier(dto.typeId, "TYPE_PARTENAIRE");
        const p = await this.prisma.partenaire.create({ data: dto, include: INCLUDE });
        await this.journal.enregistrer({
            userId: user.id,
            utilisateurNom: user.nomComplet,
            module: "Partenaires",
            action: `Ajout du partenaire « ${p.nom} »`,
            elementId: p.id,
        });
        return p;
    }

    async modifier(id: number, dto: PartenaireMajDto, user: UtilisateurConnecte) {
        const actuel = await this.prisma.partenaire.findUniqueOrThrow({ where: { id } });
        if (dto.typeId !== undefined && dto.typeId !== null) await this.referentiels.verifier(dto.typeId, "TYPE_PARTENAIRE", actuel.typeId);
        const p = await this.prisma.partenaire.update({ where: { id }, data: dto, include: INCLUDE });
        const action =
            dto.visibleAccueil !== undefined && Object.keys(dto).length === 1
                ? `${dto.visibleAccueil ? "Affichage" : "Masquage"} du partenaire « ${p.nom} » sur le site`
                : `Modification du partenaire « ${p.nom} »`;
        await this.journal.enregistrer({ userId: user.id, utilisateurNom: user.nomComplet, module: "Partenaires", action, elementId: id });
        return p;
    }
}
