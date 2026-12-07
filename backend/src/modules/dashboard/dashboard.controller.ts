import { Controller, Get } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { peutLire, peutValider } from "../../common/constants/permissions";
import { ROLES_PERSONNEL } from "../../common/constants/roles";
import { Roles, UtilisateurConnecte, UtilisateurCourant } from "../../common/decorators/auth.decorators";
import { PrismaService } from "../../prisma/prisma.service";

/** Tous les chiffres sont calculés depuis les mêmes tables que les vues détaillées. */
@ApiTags("Admin · Tableau de bord")
@ApiBearerAuth()
@Controller("admin/dashboard")
@Roles(...ROLES_PERSONNEL)
export class DashboardController {
    constructor(private readonly prisma: PrismaService) {}

    @ApiOperation({
        summary: "Synthèse du tableau de bord",
        description:
            "Compteurs, demandes à traiter, soumissions OPH en attente, graphiques et dernières activités. Limité aux modules du rôle (null sinon) ; l'activité récente ne montre que ses propres actions sans accès au journal.",
    })
    @Get()
    async synthese(@UtilisateurCourant() user: UtilisateurConnecte) {
        const voit = (m: Parameters<typeof peutLire>[1]) => peutLire(user.role, m);
        const valide = (m: Parameters<typeof peutValider>[1]) => peutValider(user.role, m);
        const p = this.prisma;
        const maintenant = new Date();
        const dans30j = new Date(Date.now() + 30 * 86_400_000);
        const enAttente = { statutValidation: "EN_ATTENTE" as const };

        const [
            oph,
            adherentsPhysiques,
            delegations,
            actuEnAttente,
            projetsEnAttente,
            oppEnAttente,
            evEnAttente,
            adhesionsATraiter,
            partenariatsNouveaux,
            inscriptionsNouvelles,
            actualitesPubliees,
            projetsEnCours,
            opportunitesOuvertes,
            adhesionsParStatut,
            prochainsEvenements,
            echeancesOpportunites,
            activite,
        ] = await Promise.all([
            p.adherent.count({ where: { type: "PERSONNE_MORALE", statut: "ACTIF" } }),
            p.adherent.count({
                where: { type: "PERSONNE_PHYSIQUE", statut: "ACTIF" },
            }),
            p.delegation.count({ where: { statut: "ACTIVE" } }),
            p.actualite.count({ where: enAttente }),
            p.projet.count({ where: enAttente }),
            p.opportunite.count({ where: enAttente }),
            p.evenement.count({ where: enAttente }),
            p.demandeAdhesion.count({
                where: { statut: { not: "DECISION_COMMUNIQUEE" } },
            }),
            p.demandePartenariat.count({ where: { statut: "NOUVELLE" } }),
            p.inscription.count({ where: { statut: "NOUVELLE" } }),
            p.actualite.count({
                where: { statut: "PUBLIEE", statutValidation: "VALIDEE" },
            }),
            p.projet.count({
                where: { statut: "EN_COURS", statutValidation: "VALIDEE" },
            }),
            p.opportunite.count({
                where: {
                    statut: "PUBLIEE",
                    statutValidation: "VALIDEE",
                    OR: [{ dateLimite: null }, { dateLimite: { gte: maintenant } }],
                },
            }),
            p.demandeAdhesion.groupBy({ by: ["statut"], _count: true }),
            p.evenement.findMany({
                where: { statutValidation: "VALIDEE", dateDebut: { gte: maintenant } },
                select: {
                    id: true,
                    titre: true,
                    dateDebut: true,
                    lieu: true,
                    type: { select: { libelle: true } },
                },
                orderBy: { dateDebut: "asc" },
                take: 5,
            }),
            p.opportunite.findMany({
                where: {
                    statutValidation: "VALIDEE",
                    statut: "PUBLIEE",
                    dateLimite: { gte: maintenant, lte: dans30j },
                },
                select: { id: true, titre: true, dateLimite: true },
                orderBy: { dateLimite: "asc" },
                take: 5,
            }),
            p.journalActivite.findMany({
                where: voit("journal") ? undefined : { userId: user.id },
                orderBy: { id: "desc" },
                take: 8,
                select: {
                    id: true,
                    horodatage: true,
                    utilisateurNom: true,
                    module: true,
                    action: true,
                },
            }),
        ]);

        const si = <T>(ok: boolean, v: T) => (ok ? v : null);
        const soumissions = {
            actualites: si(valide("news"), actuEnAttente),
            projets: si(valide("projects"), projetsEnAttente),
            opportunites: si(valide("opportunities"), oppEnAttente),
            evenements: si(valide("events"), evEnAttente),
        };
        return {
            reseau: { oph, adherentsPhysiques: si(voit("annuaire") || voit("adhesions"), adherentsPhysiques), delegations },
            aTraiter: {
                soumissions,
                totalSoumissions: Object.values(soumissions).reduce<number>((t, n) => t + (n ?? 0), 0),
                adhesions: si(voit("adhesions"), adhesionsATraiter),
                partenariats: si(voit("partenariats"), partenariatsNouveaux),
                inscriptions: si(voit("inscriptions"), inscriptionsNouvelles),
            },
            contenus: {
                actualitesPubliees: si(voit("actualites"), actualitesPubliees),
                projetsEnCours: si(voit("projets"), projetsEnCours),
                opportunitesOuvertes: si(voit("opportunites"), opportunitesOuvertes),
            },
            adhesionsParStatut: si(voit("adhesions"), Object.fromEntries(adhesionsParStatut.map((a) => [a.statut, a._count]))),
            prochainsEvenements: voit("agenda") ? prochainsEvenements : [],
            echeancesOpportunites: voit("opportunites") ? echeancesOpportunites : [],
            activite,
        };
    }
}
