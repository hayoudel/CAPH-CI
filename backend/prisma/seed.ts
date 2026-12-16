// Données de départ : référentiels, domaines, expertises du Cabinet, chiffres clés, paramètres, administrateur.
// Idempotent : peut être relancé sans créer de doublons.
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { ListeReferentiel, PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

const REFERENTIELS: Record<ListeReferentiel, string[]> = {
    REGION: [
        "District autonome d'Abidjan", "District autonome de Yamoussoukro", "Agnéby-Tiassa", "Bafing", "Bagoué",
        "Bélier", "Béré", "Bounkani", "Cavally", "Folon", "Gbêkê", "Gbôklè", "Gôh", "Gontougo", "Grands-Ponts",
        "Guémon", "Hambol", "Haut-Sassandra", "Iffou", "Indénié-Djuablin", "Kabadougou", "La Mé", "Lôh-Djiboua",
        "Marahoué", "Moronou", "Nawa", "N'Zi", "Poro", "San-Pédro", "Sud-Comoé", "Tchologo", "Tonkpi", "Worodougou",
    ],
    CATEGORIE_ACTUALITE: [
        "Communiqués", "Activités institutionnelles", "Missions", "Formations", "Partenariats", "Campagnes",
        "Actions des délégations",
    ],
    TYPE_OPPORTUNITE: [
        "Emplois", "Stages", "Formations", "Bourses", "Appels à projets", "Financements", "Appels à candidatures",
        "Entrepreneuriat", "Opportunités de partenariat",
    ],
    SECTEUR: [
        "Administration publique", "Agriculture", "Commerce", "Éducation", "Santé", "Numérique / TIC", "Industrie",
        "Services", "ONG / Associatif", "Banque / Finance",
    ],
    TYPE_EVENEMENT: [
        "Réunion", "Formation", "Assemblée générale", "Conférence", "Forum", "Campagne", "Cérémonie",
        "Journée nationale ou internationale",
    ],
    TYPE_HANDICAP: [
        "Handicap moteur", "Handicap visuel", "Handicap auditif", "Handicap intellectuel", "Handicap psychique",
        "Polyhandicap", "Troubles du spectre de l'autisme", "Albinisme",
    ],
    TYPE_PARTENAIRE: [
        "Entreprise", "Administration publique", "Collectivité territoriale", "ONG", "Fondation",
        "Organisation internationale", "Partenaire technique et financier", "Autre",
    ],
    CATEGORIE_DOCUMENT: [
        "Publications CAPH-CI", "Rapports", "Études", "Guides pratiques", "Textes juridiques et réglementaires",
        "Conventions internationales", "Catalogues et brochures", "Supports de formation", "Formulaires",
        "Outils pratiques", "Statuts et règlement intérieur", "Documents internes",
    ],
    PUBLIC_CIBLE: [
        "Personnes handicapées", "Femmes handicapées", "Jeunes handicapés", "Enfants handicapés", "OPH",
        "Entreprises", "Administrations", "Grand public",
    ],
};

const DOMAINES = [
    { slug: "droits-inclusion", titre: "Droits & Inclusion", icone: "scale" },
    { slug: "emploi-entrepreneuriat", titre: "Emploi & Entrepreneuriat", icone: "briefcase" },
    { slug: "education-formation", titre: "Éducation & Formation", icone: "graduation-cap" },
    { slug: "sante-protection-sociale", titre: "Santé & Protection sociale", icone: "heart-pulse" },
    { slug: "accessibilite", titre: "Accessibilité", icone: "accessibility" },
    { slug: "numerique-innovation", titre: "Numérique & Innovation", icone: "laptop" },
    { slug: "paix-cohesion-sociale", titre: "Paix & Cohésion sociale", icone: "handshake" },
    { slug: "developpement-inclusif", titre: "Développement inclusif", icone: "sprout" },
];

const EXPERTISES = [
    { slug: "emploi-inclusif-rse-esg", titre: "Emploi Inclusif & RSE/ESG", icone: "briefcase" },
    { slug: "accessibilite-audit", titre: "Accessibilité & Audit", icone: "accessibility" },
    { slug: "accessibilite-numerique-innovation", titre: "Accessibilité numérique & Innovation", icone: "monitor-smartphone" },
    { slug: "formation-certification", titre: "Formation & Certification", icone: "award" },
    { slug: "gouvernance-projets", titre: "Gouvernance, projets & développement organisationnel", icone: "network" },
    { slug: "sante-mentale-bien-etre", titre: "Santé mentale & bien-être", icone: "brain" },
    { slug: "communication-accessible-langues", titre: "Communication accessible & langues", icone: "languages" },
];

const INDICATEURS = [
    { code: "MEMBRES", libelle: "Membres", valeur: 50000, prefixe: "+", icone: "users", ordre: 1 },
    { code: "DELEGATIONS", libelle: "Délégations statutaires", valeur: 45, icone: "map-pin", ordre: 2 },
    { code: "ORGANISATIONS", libelle: "Organisations affiliées", valeur: 37, icone: "building-2", ordre: 3 },
    { code: "ANNEE_CREATION", libelle: "Au service de l'inclusion depuis", valeur: 2011, icone: "calendar", ordre: 4 },
];

const PARAMETRES: Record<string, unknown> = {
    organisation: {
        nom: "CAPH-CI — Coordination des Associations de Personnes Handicapées de Côte d'Ivoire",
        sigle: "CAPH-CI",
        slogan: "Promouvoir les droits et l'inclusion des personnes handicapées en Côte d'Ivoire",
        email: "contact@caphci.org",
        adresse: "Abobo Sogefiha – Abidjan, Côte d'Ivoire",
    },
    // Section 20 du cahier : chaque formulaire est dirigé vers le service concerné.
    routage_formulaires: {
        contact: "contact@caphci.org",
        adhesion: "adhesion@caphci.org",
        espace_oph: "membres@caphci.org",
        partenariat: "partenariat@caphci.org",
        don: "dons@caphci.org",
        formation: "formation@caphci.org",
        devis: "devis@caphci.org",
        support: "support@caphci.org",
    },
};

async function main() {
    for (const [liste, libelles] of Object.entries(REFERENTIELS) as [ListeReferentiel, string[]][]) {
        for (const [ordre, libelle] of libelles.entries()) {
            await prisma.referentiel.upsert({
                where: { liste_libelle: { liste, libelle } },
                update: {},
                create: { liste, libelle, ordre },
            });
        }
    }

    for (const [ordre, d] of DOMAINES.entries()) {
        await prisma.domaineIntervention.upsert({ where: { slug: d.slug }, update: {}, create: { ...d, ordre } });
    }

    for (const [ordre, e] of EXPERTISES.entries()) {
        await prisma.cabinetExpertise.upsert({ where: { slug: e.slug }, update: {}, create: { ...e, ordre } });
    }

    for (const i of INDICATEURS) {
        await prisma.indicateur.upsert({ where: { code: i.code }, update: {}, create: i });
    }

    for (const [cle, valeur] of Object.entries(PARAMETRES)) {
        await prisma.parametre.upsert({ where: { cle }, update: {}, create: { cle, valeur: valeur as object } });
    }

    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const motDePasse = process.env.ADMIN_PASSWORD;
    if (!email || !motDePasse) throw new Error("ADMIN_EMAIL et ADMIN_PASSWORD doivent être définis dans .env");

    await prisma.user.upsert({
        where: { email },
        update: {},
        create: {
            email,
            nom: "CAPH-CI",
            prenoms: "Administrateur",
            fonction: "Administrateur général",
            role: Role.ADMINISTRATEUR_GENERAL,
            motDePasse: await bcrypt.hash(motDePasse, 12),
        },
    });

    console.log("Seed terminé.");
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(() => prisma.$disconnect());
