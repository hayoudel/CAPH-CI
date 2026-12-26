import { BadRequestException, ConflictException, Injectable } from "@nestjs/common";
import { ListeReferentiel } from "@prisma/client";
import { UtilisateurConnecte } from "../../common/decorators/auth.decorators";
import { PrismaService } from "../../prisma/prisma.service";
import { ActivityLogService } from "../activity-log/activity-log.service";
import { LIBELLES_LISTES } from "./references.constants";

@Injectable()
export class ReferencesService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly journal: ActivityLogService,
    ) {}

    /** Toutes les listes, options actives et inactives (le front n'affiche que les actives pour une nouvelle saisie). */
    async toutes() {
        const options = await this.prisma.referentiel.findMany({ orderBy: [{ liste: "asc" }, { ordre: "asc" }, { libelle: "asc" }] });
        return Object.entries(LIBELLES_LISTES).map(([liste, info]) => {
            const items = options.filter((o) => o.liste === liste);
            return { liste, ...info, actives: items.filter((o) => o.actif).length, options: items };
        });
    }

    /**
     * Vérifie qu'un identifiant appartient à la bonne liste.
     * Une option inactive n'est acceptée que si c'est la valeur déjà enregistrée (valeur historique).
     */
    async verifier(id: number | null | undefined, liste: ListeReferentiel, valeurActuelle?: number | null): Promise<void> {
        if (id == null) return;
        const option = await this.prisma.referentiel.findUnique({ where: { id } });
        const nom = LIBELLES_LISTES[liste].libelle.toLowerCase();
        if (!option || option.liste !== liste) throw new BadRequestException(`Valeur invalide pour la liste « ${nom} ».`);
        if (!option.actif && option.id !== valeurActuelle) {
            throw new BadRequestException(`« ${option.libelle} » est désactivé dans la liste « ${nom} ». Choisissez une valeur active.`);
        }
    }

    async verifierPlusieurs(ids: number[] | undefined, liste: ListeReferentiel, actuels: number[] = []) {
        for (const id of ids ?? []) await this.verifier(id, liste, actuels.includes(id) ? id : undefined);
    }

    async ajouter(liste: ListeReferentiel, libelle: string, auteur: UtilisateurConnecte) {
        const propre = libelle.trim();
        await this.verifierDoublon(liste, propre);
        const dernier = await this.prisma.referentiel.aggregate({ where: { liste }, _max: { ordre: true } });
        const option = await this.prisma.referentiel.create({ data: { liste, libelle: propre, ordre: (dernier._max.ordre ?? 0) + 1 } });
        await this.tracer(auteur, `Ajout de « ${propre} » (${LIBELLES_LISTES[liste].libelle})`, option.id);
        return option;
    }

    async renommer(id: number, libelle: string, auteur: UtilisateurConnecte) {
        const option = await this.prisma.referentiel.findUniqueOrThrow({ where: { id } });
        const propre = libelle.trim();
        await this.verifierDoublon(option.liste, propre, id);
        const maj = await this.prisma.referentiel.update({ where: { id }, data: { libelle: propre } });
        await this.tracer(auteur, `Renommage « ${option.libelle} » → « ${propre} »`, id);
        return maj;
    }

    async changerEtat(id: number, actif: boolean, auteur: UtilisateurConnecte) {
        const option = await this.prisma.referentiel.findUniqueOrThrow({ where: { id } });
        if (!actif) {
            const actives = await this.prisma.referentiel.count({ where: { liste: option.liste, actif: true } });
            if (option.actif && actives <= 1) {
                throw new BadRequestException("Chaque liste doit garder au moins une option active.");
            }
        }
        const maj = await this.prisma.referentiel.update({ where: { id }, data: { actif } });
        await this.tracer(auteur, `${actif ? "Réactivation" : "Désactivation"} de « ${option.libelle} »`, id);
        return maj;
    }

    async supprimer(id: number, auteur: UtilisateurConnecte) {
        const option = await this.prisma.referentiel.findUniqueOrThrow({ where: { id }, include: { _count: true } });
        const { _count: usages } = option;
        const utilisations = Object.values(usages).reduce((somme, n) => somme + n, 0);
        if (utilisations > 0) {
            throw new BadRequestException(`« ${option.libelle} » est utilisée par ${utilisations} élément(s) : désactivez-la plutôt que de la supprimer.`);
        }
        if (option.actif && (await this.prisma.referentiel.count({ where: { liste: option.liste, actif: true } })) <= 1) {
            throw new BadRequestException("Chaque liste doit garder au moins une option active.");
        }
        await this.prisma.referentiel.delete({ where: { id } });
        await this.tracer(auteur, `Suppression de « ${option.libelle} » (${LIBELLES_LISTES[option.liste].libelle})`, id);
    }

    private async verifierDoublon(liste: ListeReferentiel, libelle: string, saufId?: number) {
        const existant = await this.prisma.referentiel.findFirst({
            where: { liste, libelle: { equals: libelle, mode: "insensitive" }, NOT: saufId ? { id: saufId } : undefined },
        });
        if (existant) throw new ConflictException(`« ${libelle} » existe déjà dans cette liste.`);
    }

    private tracer(auteur: UtilisateurConnecte, action: string, id: number) {
        return this.journal.enregistrer({
            userId: auteur.id,
            utilisateurNom: auteur.nomComplet,
            module: "Référentiels",
            action,
            elementId: id,
        });
    }
}
