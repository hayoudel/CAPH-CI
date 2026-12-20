// Données de DÉMONSTRATION (fictives) : à lancer après `npm run seed`, jamais en production.
//   npm run seed:demo
// Tous les noms, numéros et adresses sont inventés. Les e-mails utilisent le domaine réservé « .test »,
// sauf les comptes du personnel : ils reçoivent leurs codes sur DEMO_EMAIL (ou SMTP_USER) avec un alias « +role ».
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { ListeReferentiel, Prisma, PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcrypt";
import { mkdirSync, writeFileSync, copyFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { LIBELLES_ROLES } from "../src/common/constants/roles";

if (process.env.NODE_ENV === "production") {
    console.error("Refusé : les données de démonstration ne doivent pas être chargées en production.");
    process.exit(1);
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
const MOT_DE_PASSE = "Demo2026!x";
const MARQUEUR = "donnees_demo";

// ─── Utilitaires ───
const jour = 86_400_000;
const dans = (j: number, h = 9) => {
    const d = new Date(Date.now() + j * jour);
    d.setHours(h, 0, 0, 0);
    return d;
};
const date = (iso: string) => new Date(`${iso}T00:00:00`);
const slug = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70);
const tel = (n: number) => `07 00 00 ${String(Math.floor(n / 100)).padStart(2, "0")} ${String(n % 100).padStart(2, "0")}`;

/** Adresse de réception des codes du personnel : alias « +role » d'une boîte réelle si fournie. */
function emailPersonnel(alias: string): string {
    const base = (process.env.DEMO_EMAIL ?? process.env.SMTP_USER ?? "").trim().toLowerCase();
    const m = /^([^@+]+)@(.+)$/.exec(base);
    return m ? `${m[1]}+${alias}@${m[2]}` : `${alias}@caphci.test`;
}

async function ref(liste: ListeReferentiel, libelle: string): Promise<number> {
    const r = await prisma.referentiel.findUnique({ where: { liste_libelle: { liste, libelle } } });
    if (!r) throw new Error(`Référentiel manquant : ${liste} / ${libelle} — lancez d'abord « npm run seed ».`);
    return r.id;
}
async function domaine(slugDomaine: string): Promise<number> {
    return (await prisma.domaineIntervention.findUniqueOrThrow({ where: { slug: slugDomaine } })).id;
}

// Fichiers de démonstration réels (téléchargeables depuis le back-office)
const UPLOADS = resolve(process.cwd(), "uploads");
function pdf(nom: string, titre: string): { fichierUrl: string; nomFichier: string; mimeType: string; taille: number } {
    mkdirSync(join(UPLOADS, "prive"), { recursive: true });
    const texte = titre.replace(/[()\\]/g, "");
    const flux = `BT /F1 18 Tf 72 760 Td (${texte}) Tj 0 -28 Td /F1 11 Tf (Document de demonstration - CAPH-CI) Tj ET`;
    const objets = [
        "<< /Type /Catalog /Pages 2 0 R >>",
        "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
        "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
        `<< /Length ${flux.length} >>\nstream\n${flux}\nendstream`,
    ];
    let corps = "%PDF-1.4\n";
    const positions: number[] = [];
    objets.forEach((o, i) => {
        positions.push(corps.length);
        corps += `${i + 1} 0 obj\n${o}\nendobj\n`;
    });
    const xref = corps.length;
    corps += `xref\n0 ${objets.length + 1}\n0000000000 65535 f \n${positions.map((p) => `${String(p).padStart(10, "0")} 00000 n \n`).join("")}`;
    corps += `trailer\n<< /Size ${objets.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    const fichier = `demo-${nom}.pdf`;
    writeFileSync(join(UPLOADS, "prive", fichier), corps);
    return { fichierUrl: `prive/${fichier}`, nomFichier: `${nom}.pdf`, mimeType: "application/pdf", taille: Buffer.byteLength(corps) };
}
function imageLogo(nom: string): { url: string; mimeType: string; taille: number } | null {
    const source = resolve(process.cwd(), "assets", "caph-ci-logo-email.png");
    if (!existsSync(source)) return null;
    mkdirSync(join(UPLOADS, "public"), { recursive: true });
    const fichier = `demo-${nom}.png`;
    copyFileSync(source, join(UPLOADS, "public", fichier));
    return { url: `/uploads/${fichier}`, mimeType: "image/png", taille: 87_000 };
}

async function journal(utilisateurNom: string, userId: number | null, module: string, action: string, ilYa: number) {
    await prisma.journalActivite.create({ data: { utilisateurNom, userId, module, action, horodatage: new Date(Date.now() - ilYa * 3_600_000) } });
}

async function main() {
    if (await prisma.parametre.findUnique({ where: { cle: MARQUEUR } })) {
        console.log("Les données de démonstration sont déjà chargées. Rien à faire.");
        return;
    }
    const hash = await bcrypt.hash(MOT_DE_PASSE, 10);

    // ─── Délégations ───
    const DELEGATIONS: [string, string, string, string, number, number][] = [
        ["Délégation d'Abidjan Nord", "District autonome d'Abidjan", "Abobo", "Kouadio Ange-Michel", 5.4167, -4.0167],
        ["Délégation d'Abidjan Sud", "District autonome d'Abidjan", "Port-Bouët", "Traoré Mariam", 5.2556, -3.9269],
        ["Délégation de Bouaké", "Gbêkê", "Bouaké", "N'Guessan Paul", 7.6906, -5.0300],
        ["Délégation de Yamoussoukro", "District autonome de Yamoussoukro", "Yamoussoukro", "Konan Akissi", 6.8276, -5.2893],
        ["Délégation de Korhogo", "Poro", "Korhogo", "Coulibaly Seydou", 9.4580, -5.6296],
        ["Délégation de Daloa", "Haut-Sassandra", "Daloa", "Gnahoré Brice", 6.8774, -6.4502],
        ["Délégation de San-Pédro", "San-Pédro", "San-Pédro", "Bamba Aminata", 4.7485, -6.6363],
        ["Délégation de Man", "Tonkpi", "Man", "Gueu Félicité", 7.4125, -7.5538],
    ];
    const delegations: Record<string, number> = {};
    for (const [i, [nom, region, commune, responsableNom, lat, lng]] of DELEGATIONS.entries()) {
        const d = await prisma.delegation.upsert({
            where: { nom },
            update: {},
            create: {
                nom, commune, responsableNom, regionId: await ref("REGION", region), telephone: tel(100 + i), email: `${slug(commune)}@caphci.test`,
                latitude: lat, longitude: lng, statut: i === 7 ? "EN_CREATION" : "ACTIVE",
                description: `Délégation territoriale de la CAPH-CI pour ${commune} et ses environs.`,
            },
        });
        delegations[commune] = d.id;
    }

    // ─── OPH (personnes morales) ───
    const OPH: { denomination: string; sigle: string; ville: string; region: string; commune: string; handicaps: string[]; domaine: string; rep: string }[] = [
        { denomination: "Association Lumière des Non-Voyants", sigle: "ALNV", ville: "Abidjan", region: "District autonome d'Abidjan", commune: "Abobo", handicaps: ["Handicap visuel"], domaine: "Éducation, braille et insertion — Abidjan", rep: "Yao Kouassi Bernard" },
        { denomination: "Union des Sourds pour le Développement", sigle: "USD", ville: "Bouaké", region: "Gbêkê", commune: "Bouaké", handicaps: ["Handicap auditif"], domaine: "Langue des signes et formation — Bouaké", rep: "Ouattara Fanta" },
        { denomination: "Fédération des Personnes à Mobilité Réduite", sigle: "FPMR", ville: "Yamoussoukro", region: "District autonome de Yamoussoukro", commune: "Yamoussoukro", handicaps: ["Handicap moteur"], domaine: "Accessibilité et entrepreneuriat — Centre", rep: "Konan Kouakou Éric" },
        { denomination: "Collectif Espoir Autisme", sigle: "CEA", ville: "Abidjan", region: "District autonome d'Abidjan", commune: "Port-Bouët", handicaps: ["Troubles du spectre de l'autisme", "Handicap intellectuel"], domaine: "Accompagnement des familles — Abidjan Sud", rep: "Aka Adjoua Mireille" },
        { denomination: "Association Solidarité Albinos du Nord", sigle: "ASAN", ville: "Korhogo", region: "Poro", commune: "Korhogo", handicaps: ["Albinisme"], domaine: "Santé, protection et sensibilisation — Nord", rep: "Silué Nanga" },
        { denomination: "Réseau des Femmes Handicapées Entreprenantes", sigle: "RFHE", ville: "Daloa", region: "Haut-Sassandra", commune: "Daloa", handicaps: ["Handicap moteur", "Handicap visuel"], domaine: "Autonomisation économique des femmes — Ouest", rep: "Zadi Gisèle" },
        { denomination: "Association Avenir Polyhandicap", sigle: "AAP", ville: "San-Pédro", region: "San-Pédro", commune: "San-Pédro", handicaps: ["Polyhandicap"], domaine: "Soins et éducation spécialisée — Sud-Ouest", rep: "Bamba Issouf" },
        { denomination: "Jeunesse Handisport de Côte d'Ivoire", sigle: "JHCI", ville: "Abidjan", region: "District autonome d'Abidjan", commune: "Abobo", handicaps: ["Handicap moteur"], domaine: "Sport et cohésion sociale — national", rep: "Kouamé Serge" },
        { denomination: "Association Santé Mentale et Inclusion", sigle: "ASMI", ville: "Man", region: "Tonkpi", commune: "Man", handicaps: ["Handicap psychique"], domaine: "Santé mentale communautaire — Ouest", rep: "Gueu Rosine" },
        { denomination: "Union des Parents d'Enfants Handicapés", sigle: "UPEH", ville: "Bouaké", region: "Gbêkê", commune: "Bouaké", handicaps: ["Handicap intellectuel", "Polyhandicap"], domaine: "Scolarisation inclusive — Centre-Nord", rep: "Kra Amenan" },
    ];
    const ophs: { id: number; sigle: string }[] = [];
    for (const [i, o] of OPH.entries()) {
        const numero = `ADH-DEMO-${String(i + 1).padStart(3, "0")}`;
        const existant = await prisma.adherent.findUnique({ where: { numeroAdherent: numero } });
        const a = existant ?? await prisma.adherent.create({
            data: {
                numeroAdherent: numero, type: "PERSONNE_MORALE", statut: i === 9 ? "SUSPENDU" : "ACTIF", membreHonoraire: i === 7,
                dateAdhesion: dans(-(400 - i * 30)), regionId: await ref("REGION", o.region), ville: o.ville,
                telephone: tel(200 + i), email: `contact@${o.sigle.toLowerCase()}.test`,
                denomination: o.denomination, sigle: o.sigle, siege: `${o.commune}, ${o.ville}`, domaineZoneIntervention: o.domaine,
                numeroRecepisse: `${1200 + i}/MIS/DGAT/DAG/SDVA`, description: `${o.denomination} (données de démonstration).`,
                representantNom: o.rep, representantFonction: "Président(e)", representantTelephone: tel(300 + i), representantEmail: `president@${o.sigle.toLowerCase()}.test`,
                publierTelephone: true, publierEmail: i % 2 === 0, publierAdresse: true,
                typesHandicap: { create: await Promise.all(o.handicaps.map(async (h) => ({ typeHandicapId: await ref("TYPE_HANDICAP", h) }))) },
            },
        });
        ophs.push({ id: a.id, sigle: o.sigle });
        // La délégation de la commune appartient à la première OPH qui s'y trouve
        if (delegations[o.commune]) await prisma.delegation.updateMany({ where: { id: delegations[o.commune], ophId: null }, data: { ophId: a.id } });
    }

    // Adhérents personnes physiques
    const PHYSIQUES = [["Diabaté", "Moussa", "Handicap moteur", "Abobo"], ["Kouassi", "Aya Prisca", "Handicap visuel", "Bouaké"], ["Tanoh", "Jean-Marc", "Handicap auditif", "Yamoussoukro"]] as const;
    const physiques: number[] = [];
    for (const [i, [nom, prenoms, handicap, commune]] of PHYSIQUES.entries()) {
        const numero = `ADH-DEMO-P${i + 1}`;
        const a = (await prisma.adherent.findUnique({ where: { numeroAdherent: numero } })) ?? await prisma.adherent.create({
            data: {
                numeroAdherent: numero, type: "PERSONNE_PHYSIQUE", dateAdhesion: dans(-200 + i * 40),
                telephone: tel(400 + i), email: `${slug(prenoms)}.${slug(nom)}@demo.test`, nom, prenoms, pays: "Côte d'Ivoire", ville: commune, commune,
                profession: ["Couturier", "Étudiante", "Informaticien"][i], categoriePersonne: "PERSONNE_HANDICAPEE",
                typesHandicap: { create: { typeHandicapId: await ref("TYPE_HANDICAP", handicap) } },
            },
        });
        physiques.push(a.id);
    }

    // ─── Comptes ───
    const PERSONNEL: [Role, string, string, string, string?][] = [
        ["DIRECTION", "Koffi", "Marie-Laure", "direction"],
        ["COMMUNICATION", "Diallo", "Mariam", "communication"],
        ["PROJETS", "Assi", "Hervé", "projets"],
        ["CABINET_DE_CONSEIL", "Brou", "Natacha", "cabinet"],
        ["GESTIONNAIRE_DES_ADHESIONS", "Ouédraogo", "Salif", "adhesions"],
        ["GESTIONNAIRE_DES_OPPORTUNITES", "Esmel", "Christelle", "opportunites"],
        ["RESPONSABLE_DE_DELEGATION", "N'Guessan", "Paul", "delegation", "Bouaké"],
    ];
    const comptes: Record<string, { id: number; nom: string }> = {};
    for (const [role, nom, prenoms, alias, commune] of PERSONNEL) {
        const email = emailPersonnel(alias);
        const u = await prisma.user.upsert({
            where: { email },
            update: {},
            create: { email, nom, prenoms, role, motDePasse: hash, fonction: LIBELLES_ROLES[role], telephone: tel(500 + Object.keys(comptes).length), delegationId: commune ? delegations[commune] : null, derniereConnexion: dans(-Object.keys(comptes).length) },
        });
        comptes[alias] = { id: u.id, nom: `${prenoms} ${nom}` };
    }
    // Comptes membres des 3 premières OPH + un adhérent individuel
    const membres: { id: number; oph: number; prenoms: string; nom: string }[] = [];
    // Trois comptes par OPH : indices 0-2 = ALNV, 3-5 = USD, 6-8 = FPMR (représentant, secrétaire, trésorier)
    const NOMS_MEMBRES = [
        [["Bernard", "Yao"], ["Awa", "Koné"], ["Didier", "Gnamba"]],
        [["Fanta", "Ouattara"], ["Yves", "Kacou"], ["Ruth", "Ahoussou"]],
        [["Éric", "Konan"], ["Sylvie", "Tapé"], ["Lamine", "Fofana"]],
    ];
    for (const [i, o] of ophs.slice(0, 3).entries()) {
        for (const [j, [role, alias, fonction]] of ([["REPRESENTANT_HABILITE", "president", "Président(e)"], ["SECRETAIRE_GENERAL", "secretaire", "Secrétaire général(e)"], ["TRESORIER", "tresorier", "Trésorier(ère)"]] as const).entries()) {
            const email = `${alias}@${o.sigle.toLowerCase()}.test`;
            const [prenoms, nom] = NOMS_MEMBRES[i][j];
            const u = await prisma.user.upsert({ where: { email }, update: {}, create: { email, nom, prenoms, role, fonction, motDePasse: hash, adherentId: o.id } });
            membres.push({ id: u.id, oph: o.id, prenoms: u.prenoms, nom: u.nom });
        }
    }
    await prisma.user.upsert({
        where: { email: "moussa.diabate@demo.test" },
        update: {},
        create: { email: "moussa.diabate@demo.test", nom: "Diabaté", prenoms: "Moussa", role: "ADHERENT_PERSONNE_PHYSIQUE", motDePasse: hash, adherentId: physiques[0] },
    });
    // Un compte invité (pas encore activé) et un compte suspendu
    await prisma.user.upsert({ where: { email: emailPersonnel("invite") }, update: {}, create: { email: emailPersonnel("invite"), nom: "Sanogo", prenoms: "Ibrahim", role: "COMMUNICATION", statut: "INVITE", motDePasse: hash } });
    await prisma.user.upsert({ where: { email: emailPersonnel("suspendu") }, update: {}, create: { email: emailPersonnel("suspendu"), nom: "Yapi", prenoms: "Laetitia", role: "PROJETS", statut: "SUSPENDU", motDePasse: hash } });

    // ─── Partenaires ───
    const PARTENAIRES: [string, string, string, string][] = [
        ["Fondation Horizon Inclusion", "FHI", "Fondation", "France"],
        ["Programme des Nations pour le Développement Inclusif", "PNDI", "Organisation internationale", "International"],
        ["Banque Solidaire de l'Ouest Africain", "BSOA", "Partenaire technique et financier", "Sénégal"],
        ["Ministère de la Solidarité (démo)", "MS-DEMO", "Administration publique", "Côte d'Ivoire"],
        ["Mairie d'Abobo (démo)", "MAB", "Collectivité territoriale", "Côte d'Ivoire"],
        ["TéléCom Ivoire (démo)", "TCI", "Entreprise", "Côte d'Ivoire"],
        ["ONG Mains Tendues", "OMT", "ONG", "Côte d'Ivoire"],
        ["Agence Nordique de Coopération", "ANC", "Partenaire technique et financier", "Suède"],
    ];
    const partenaires: number[] = [];
    for (const [i, [nom, sigle, type, pays]] of PARTENAIRES.entries()) {
        const existant = await prisma.partenaire.findFirst({ where: { nom } });
        const p = existant ?? await prisma.partenaire.create({ data: { nom, sigle, pays, typeId: await ref("TYPE_PARTENAIRE", type), ordre: i, visibleAccueil: i !== 6, description: `${nom} — partenaire fictif utilisé pour la démonstration.`, siteWeb: `https://${sigle.toLowerCase()}.example.org` } });
        partenaires.push(p.id);
    }

    // ─── Projets ───
    const PROJETS: { titre: string; dom: string; region: string; zone: string; debut: string; fin: string; budget: number; statut: "EN_PREPARATION" | "EN_COURS" | "TERMINE" | "SUSPENDU"; pub: "PUBLIEE" | "BROUILLON" | "ARCHIVEE"; cible: string; benef: string; part: number[]; phare?: boolean; oph?: number; attente?: boolean }[] = [
        { titre: "Emploi Pour Tous 2026", dom: "emploi-entrepreneuriat", region: "District autonome d'Abidjan", zone: "Abidjan", debut: "2026-01-15", fin: "2026-12-31", budget: 85_000_000, statut: "EN_COURS", pub: "PUBLIEE", cible: "Jeunes handicapés", benef: "300 jeunes en recherche d'emploi", part: [0, 5], phare: true },
        { titre: "Écoles accessibles du Centre", dom: "accessibilite", region: "Gbêkê", zone: "Bouaké, Sakassou", debut: "2025-09-01", fin: "2026-08-31", budget: 120_000_000, statut: "EN_COURS", pub: "PUBLIEE", cible: "Enfants handicapés", benef: "24 écoles primaires", part: [1, 3], phare: true },
        { titre: "Braille numérique pour tous", dom: "numerique-innovation", region: "District autonome d'Abidjan", zone: "Abidjan, Yamoussoukro", debut: "2026-03-01", fin: "2027-02-28", budget: 42_500_000, statut: "EN_PREPARATION", pub: "BROUILLON", cible: "Personnes handicapées", benef: "500 personnes aveugles et malvoyantes", part: [5] },
        { titre: "Femmes handicapées entrepreneures de l'Ouest", dom: "emploi-entrepreneuriat", region: "Haut-Sassandra", zone: "Daloa, Man", debut: "2025-01-10", fin: "2025-12-20", budget: 38_000_000, statut: "TERMINE", pub: "PUBLIEE", cible: "Femmes handicapées", benef: "150 femmes formées et financées", part: [2, 6], phare: true },
        { titre: "Santé mentale communautaire", dom: "sante-protection-sociale", region: "Tonkpi", zone: "Man", debut: "2026-02-01", fin: "2026-11-30", budget: 27_000_000, statut: "EN_COURS", pub: "PUBLIEE", cible: "Personnes handicapées", benef: "40 agents communautaires formés", part: [7] },
        { titre: "Droits et citoyenneté — campagne nationale", dom: "droits-inclusion", region: "District autonome d'Abidjan", zone: "National", debut: "2024-06-01", fin: "2024-12-31", budget: 15_000_000, statut: "TERMINE", pub: "ARCHIVEE", cible: "Grand public", benef: "Campagne radio et ateliers dans 10 villes", part: [3] },
        { titre: "Handisport et cohésion dans les quartiers", dom: "paix-cohesion-sociale", region: "District autonome d'Abidjan", zone: "Abobo", debut: "2026-04-01", fin: "2026-10-31", budget: 9_500_000, statut: "EN_PREPARATION", pub: "BROUILLON", cible: "Jeunes handicapés", benef: "Tournois inter-quartiers", part: [4], oph: 0, attente: true },
    ];
    const projets: number[] = [];
    for (const p of PROJETS) {
        const s = `demo-${slug(p.titre)}`;
        const existant = await prisma.projet.findUnique({ where: { slug: s } });
        const oph = p.oph !== undefined ? ophs[p.oph] : null;
        const pr = existant ?? await prisma.projet.create({
            data: {
                titre: p.titre, slug: s, resume: `${p.benef}.`, presentation: `Projet « ${p.titre} » (données de démonstration) porté avec les OPH du réseau.`,
                objectifs: "Améliorer l'accès des personnes handicapées aux services.\nRenforcer les capacités des OPH partenaires.",
                activites: "Diagnostic initial\nFormations\nSuivi et évaluation", resultats: p.statut === "TERMINE" ? "Objectifs atteints à 92 %." : "En cours de mesure.",
                beneficiaires: p.benef, publicCibleId: await ref("PUBLIC_CIBLE", p.cible), domaineId: await domaine(p.dom), regionId: await ref("REGION", p.region),
                zone: p.zone, dateDebut: date(p.debut), dateFin: date(p.fin), budget: BigInt(p.budget), statut: p.statut, statutPublication: p.pub, misEnAvant: !!p.phare,
                adherentId: oph?.id ?? null, statutValidation: p.attente ? "EN_ATTENTE" : "VALIDEE", soumisParId: p.attente ? membres[0].id : null,
                partenaires: { create: p.part.map((i) => ({ partenaireId: partenaires[i], role: i % 2 ? "Partenaire technique" : "Bailleur" })) },
            },
        });
        projets.push(pr.id);
    }

    // ─── Actualités ───
    const cat = async (c: string) => ref("CATEGORIE_ACTUALITE", c);
    const ACTUS: { titre: string; cat: string; statut: "PUBLIEE" | "BROUILLON" | "PLANIFIEE" | "ARCHIVEE"; j: number; dom?: string; oph?: number; deleg?: string; projet?: number; validation?: "EN_ATTENTE" | "REFUSEE"; membre?: number; motif?: string }[] = [
        { titre: "Lancement du programme Emploi Pour Tous 2026", cat: "Communiqués", statut: "PUBLIEE", j: -3, dom: "emploi-entrepreneuriat", projet: 0 },
        { titre: "Assemblée générale ordinaire de la CAPH-CI", cat: "Activités institutionnelles", statut: "PUBLIEE", j: -10 },
        { titre: "Mission de suivi des écoles accessibles à Bouaké", cat: "Missions", statut: "PUBLIEE", j: -15, dom: "accessibilite", deleg: "Bouaké", projet: 1 },
        { titre: "Formation des formateurs en langue des signes", cat: "Formations", statut: "PUBLIEE", j: -21, dom: "education-formation", oph: 1 },
        { titre: "Signature d'une convention avec la Fondation Horizon Inclusion", cat: "Partenariats", statut: "PUBLIEE", j: -30 },
        { titre: "Campagne « Tous inclus » : bilan de la première phase", cat: "Campagnes", statut: "PUBLIEE", j: -45, dom: "droits-inclusion" },
        { titre: "La délégation de Korhogo rencontre les autorités locales", cat: "Actions des délégations", statut: "PUBLIEE", j: -50, deleg: "Korhogo" },
        { titre: "Journée internationale des personnes handicapées : programme", cat: "Communiqués", statut: "PLANIFIEE", j: 4 },
        { titre: "Brouillon — rapport annuel 2025", cat: "Activités institutionnelles", statut: "BROUILLON", j: 0 },
        { titre: "Archives — campagne 2024", cat: "Campagnes", statut: "ARCHIVEE", j: -300 },
        // Soumissions des OPH (espace OPH)
        { titre: "Atelier braille pour les enseignants d'Abobo", cat: "Formations", statut: "BROUILLON", j: -1, oph: 0, validation: "EN_ATTENTE", membre: 1 },
        { titre: "Tournoi de cécifoot inter-quartiers", cat: "Activités institutionnelles", statut: "BROUILLON", j: -2, oph: 0, validation: "EN_ATTENTE", membre: 0 },
        { titre: "Caravane de sensibilisation à Bouaké", cat: "Campagnes", statut: "BROUILLON", j: -4, oph: 1, validation: "EN_ATTENTE", membre: 4 },
        { titre: "Collecte de fauteuils roulants", cat: "Campagnes", statut: "BROUILLON", j: -6, oph: 2, validation: "REFUSEE", membre: 7, motif: "Merci d'ajouter les dates et le lieu de la collecte." },
    ];
    for (const a of ACTUS) {
        const s = `demo-${slug(a.titre)}`;
        if (await prisma.actualite.findUnique({ where: { slug: s } })) continue;
        const quand = dans(a.j);
        await prisma.actualite.create({
            data: {
                titre: a.titre, slug: s, resume: `${a.titre} — résumé de démonstration.`,
                contenu: `<p>${a.titre}.</p><p>Ce contenu fictif sert à présenter le back-office de la CAPH-CI.</p><ul><li>Point clé 1</li><li>Point clé 2</li></ul>`,
                categorieId: await cat(a.cat), domaineId: a.dom ? await domaine(a.dom) : null, delegationId: a.deleg ? delegations[a.deleg] : null,
                projetId: a.projet !== undefined ? projets[a.projet] : null, statut: a.statut, misEnAvant: a.j === -3,
                datePublication: a.statut === "PUBLIEE" || a.statut === "ARCHIVEE" ? quand : null, datePlanifiee: a.statut === "PLANIFIEE" ? quand : null,
                adherentId: a.oph !== undefined ? ophs[a.oph].id : null, statutValidation: a.validation ?? "VALIDEE",
                soumisParId: a.membre !== undefined ? membres[a.membre].id : null, motifRefus: a.motif ?? null,
                valideeParId: a.validation === "REFUSEE" ? comptes.communication.id : null, valideeLe: a.validation === "REFUSEE" ? dans(-5) : null,
                createdAt: dans(Math.min(a.j, 0) - 1),
            },
        });
    }

    // ─── Opportunités ───
    const OPPS: [string, string, string | null, string | null, string, number | null, boolean, "PUBLIEE" | "BROUILLON" | "ARCHIVEE", number?, boolean?][] = [
        ["Assistant(e) administratif(ve) — emploi réservé", "Emplois", "Administration publique", "District autonome d'Abidjan", "Ministère (démo)", 20, false, "PUBLIEE"],
        ["Stage en développement web (6 mois)", "Stages", "Numérique / TIC", "District autonome d'Abidjan", "TéléCom Ivoire (démo)", 5, false, "PUBLIEE"],
        ["Bourse d'études supérieures 2026-2027", "Bourses", "Éducation", null, "Fondation Horizon Inclusion", 35, false, "PUBLIEE"],
        ["Appel à projets : innovations pour l'accessibilité", "Appels à projets", null, null, "Agence Nordique de Coopération", 60, false, "PUBLIEE"],
        ["Fonds d'appui aux micro-entreprises de femmes handicapées", "Financements", "Commerce", "Haut-Sassandra", "Banque Solidaire de l'Ouest Africain", 12, true, "PUBLIEE"],
        ["Formation certifiante en comptabilité", "Formations", "Banque / Finance", "Gbêkê", "CAPH-CI", 3, false, "PUBLIEE"],
        ["Recrutement de formateurs en langue des signes", "Appels à candidatures", "Éducation", null, "CAPH-CI", 25, true, "PUBLIEE"],
        ["Programme d'incubation Handi-Entreprendre", "Entrepreneuriat", "Services", null, "CAPH-CI", null, false, "PUBLIEE"],
        ["Ancienne offre — agent de saisie", "Emplois", "Services", "Poro", "Entreprise (démo)", -20, false, "ARCHIVEE"],
        ["Brouillon — partenariat avec les universités", "Opportunités de partenariat", "Éducation", null, "CAPH-CI", 90, false, "BROUILLON"],
        ["Stage d'accompagnement social (proposé par une OPH)", "Stages", "ONG / Associatif", "Gbêkê", "Union des Sourds pour le Développement", 15, false, "BROUILLON", 1, true],
    ];
    for (const [titre, type, secteur, region, organisme, limite, reservee, statut, oph, attente] of OPPS) {
        const s = `demo-${slug(titre)}`;
        if (await prisma.opportunite.findUnique({ where: { slug: s } })) continue;
        await prisma.opportunite.create({
            data: {
                titre, slug: s, typeId: await ref("TYPE_OPPORTUNITE", type), secteurId: secteur ? await ref("SECTEUR", secteur) : null,
                regionId: region ? await ref("REGION", region) : null, organisme, dateLimite: limite === null ? null : dans(limite, 23),
                description: `${titre}.\n\nProfil recherché, conditions et pièces à fournir (texte de démonstration).`,
                contactEmail: "opportunites@caphci.test", lienCandidature: "https://candidature.example.org", reserveeMembres: reservee, statut,
                datePublication: statut === "PUBLIEE" ? dans(-7) : null,
                adherentId: oph !== undefined ? ophs[oph].id : null, statutValidation: attente ? "EN_ATTENTE" : "VALIDEE", soumisParId: attente ? membres[4].id : null,
            },
        });
    }

    // ─── Agenda ───
    const EVTS: [string, string, number, number, string, boolean, number?][] = [
        ["Réunion du bureau exécutif", "Réunion", 2, 10, "Siège, Abobo Sogefiha", false],
        ["Formation des délégués régionaux", "Formation", 6, 9, "Bouaké", true, 30],
        ["Assemblée générale annuelle", "Assemblée générale", 14, 9, "Yamoussoukro", true, 200],
        ["Conférence : emploi et handicap", "Conférence", 20, 14, "Abidjan, Plateau", true, 150],
        ["Forum de l'entrepreneuriat inclusif", "Forum", 28, 9, "Abidjan", true],
        ["Journée internationale des personnes handicapées", "Journée nationale ou internationale", -2, 8, "Abidjan", false],
        ["Cérémonie de remise d'équipements", "Cérémonie", -12, 10, "Daloa", false],
        ["Campagne de dépistage auditif", "Campagne", 35, 8, "Man", false],
        ["Réunion des partenaires techniques", "Réunion", 9, 15, "Siège, Abobo Sogefiha", false],
    ];
    const evenements: number[] = [];
    for (const [titre, type, j, h, lieu, inscription, places] of EVTS) {
        const s = `demo-${slug(titre)}`;
        const e = (await prisma.evenement.findUnique({ where: { slug: s } })) ?? await prisma.evenement.create({
            data: {
                titre, slug: s, typeId: await ref("TYPE_EVENEMENT", type), dateDebut: dans(j, h), dateFin: dans(j, h + 3), lieu, statut: "PUBLIEE",
                description: `${titre} (événement de démonstration).`, inscriptionOuverte: inscription, placesMax: places ?? null,
            },
        });
        evenements.push(e.id);
    }
    if (!(await prisma.evenement.findUnique({ where: { slug: "demo-sortie-pedagogique-ophs" } }))) {
        await prisma.evenement.create({
            data: { titre: "Sortie pédagogique des enfants (proposée par une OPH)", slug: "demo-sortie-pedagogique-ophs", typeId: await ref("TYPE_EVENEMENT", "Campagne"), dateDebut: dans(18, 8), lieu: "Port-Bouët", statut: "BROUILLON", adherentId: ophs[2].id, statutValidation: "EN_ATTENTE", soumisParId: membres[7].id },
        });
    }

    // ─── Histoires d'impact ───
    for (const [titre, nom, fonction, recit, projet] of [
        ["« J'ai trouvé mon premier emploi »", "Awa K.", "Bénéficiaire, Abidjan", "Grâce au programme Emploi Pour Tous, j'ai suivi une formation puis obtenu un contrat dans une entreprise de télécommunications.", 0],
        ["Une école enfin accessible", "M. Kouadio", "Directeur d'école, Bouaké", "Les rampes et les toilettes adaptées ont permis d'accueillir onze nouveaux élèves en fauteuil roulant.", 1],
        ["De couturière à cheffe d'entreprise", "Gisèle Z.", "Entrepreneure, Daloa", "Le fonds d'appui m'a permis d'acheter trois machines et d'embaucher deux apprenties.", 3],
    ] as const) {
        if (await prisma.histoireImpact.findFirst({ where: { titre } })) continue;
        await prisma.histoireImpact.create({ data: { titre, nomTemoin: nom, fonctionTemoin: fonction, recit, projetId: projets[projet], statut: "PUBLIEE" } });
    }

    // ─── Documents (vrais fichiers PDF de test) ───
    const DOCS: [string, string, string, "PUBLIC" | "MEMBRES" | "INTERNE", "PUBLIEE" | "BROUILLON" | "ARCHIVEE", number][] = [
        ["Statuts de la CAPH-CI", "Statuts et règlement intérieur", "statuts-caph-ci", "PUBLIC", "PUBLIEE", 2011],
        ["Rapport annuel d'activités 2025", "Rapports", "rapport-annuel-2025", "PUBLIC", "PUBLIEE", 2025],
        ["Guide pratique de l'accessibilité des bâtiments", "Guides pratiques", "guide-accessibilite", "PUBLIC", "PUBLIEE", 2026],
        ["Convention relative aux droits des personnes handicapées (résumé)", "Conventions internationales", "convention-droits-resume", "PUBLIC", "PUBLIEE", 2024],
        ["Étude sur l'emploi des personnes handicapées", "Études", "etude-emploi", "PUBLIC", "BROUILLON", 2026],
        ["Modèle de rapport d'activité des OPH", "Formulaires", "modele-rapport-oph", "MEMBRES", "PUBLIEE", 2026],
        ["Boîte à outils plaidoyer", "Outils pratiques", "boite-outils-plaidoyer", "MEMBRES", "PUBLIEE", 2025],
        ["Procès-verbal du conseil d'administration", "Documents internes", "pv-conseil-administration", "INTERNE", "PUBLIEE", 2026],
        ["Catalogue des formations du Cabinet", "Catalogues et brochures", "catalogue-cabinet", "PUBLIC", "PUBLIEE", 2026],
    ];
    for (const [titre, categorie, fichier, visibilite, statut, annee] of DOCS) {
        if (await prisma.document.findFirst({ where: { titre } })) continue;
        await prisma.document.create({ data: { titre, description: `${titre} (document de démonstration).`, categorieId: await ref("CATEGORIE_DOCUMENT", categorie), visibilite, statut, annee, auteurId: comptes.communication.id, ...pdf(fichier, titre) } });
    }

    // ─── Médiathèque ───
    if (!(await prisma.album.findUnique({ where: { slug: "demo-identite-visuelle" } }))) {
        const album = await prisma.album.create({ data: { titre: "Identité visuelle", slug: "demo-identite-visuelle", description: "Logos et visuels officiels.", statut: "PUBLIEE", date: dans(-20) } });
        await prisma.album.create({ data: { titre: "Assemblée générale 2025", slug: "demo-ag-2025", description: "Galerie de démonstration (à compléter).", statut: "BROUILLON", date: dans(-120), projetId: projets[5] } });
        for (const [i, titre] of ["Logo CAPH-CI", "Logo CAPH-CI (version web)"].entries()) {
            const img = imageLogo(`logo-${i}`);
            if (img) await prisma.media.create({ data: { type: "PHOTO", titre, texteAlternatif: "Logo de la CAPH-CI : carte de la Côte d'Ivoire et personnes handicapées réunies", albumId: album.id, auteurId: comptes.communication.id, ...img } });
        }
        await prisma.media.create({ data: { type: "VIDEO", titre: "Témoignages de bénéficiaires", url: "https://www.youtube.com/watch?v=exemple", mimeType: "video/externe", taille: 0, texteAlternatif: "Vidéo de témoignages de bénéficiaires du programme Emploi Pour Tous", legende: "Lien de démonstration", auteurId: comptes.communication.id } });
    }

    // ─── Chiffres clés : historique ───
    const historique: Record<string, [string, number][]> = {
        MEMBRES: [["2022", 38_000], ["2023", 42_500], ["2024", 46_000], ["2025", 50_000]],
        ORGANISATIONS: [["2022", 29], ["2023", 32], ["2024", 35], ["2025", 37]],
        DELEGATIONS: [["2023", 40], ["2024", 43], ["2025", 45]],
    };
    for (const [code, valeurs] of Object.entries(historique)) {
        const ind = await prisma.indicateur.findUnique({ where: { code } });
        if (!ind || (await prisma.indicateurValeur.count({ where: { indicateurId: ind.id } }))) continue;
        for (const [periode, valeur] of valeurs) await prisma.indicateurValeur.create({ data: { indicateurId: ind.id, periode, valeur, source: "Rapports annuels (démo)" } });
    }
    if (!(await prisma.indicateur.findUnique({ where: { code: "DEMO_PERSONNES_FORMEES" } }))) {
        await prisma.indicateur.create({
            data: {
                code: "DEMO_PERSONNES_FORMEES", libelle: "Personnes formées", valeur: 1_850, unite: "personnes", icone: "graduation-cap", couleur: "#047857", ordre: 5,
                description: "Bénéficiaires des formations depuis 2023.",
                historique: { create: [["2023", 600], ["2024", 1_200], ["2025", 1_850]].map(([periode, valeur]) => ({ periode: String(periode), valeur: Number(valeur) })) },
            },
        });
    }

    // ─── Demandes d'adhésion (toutes les étapes) ───
    const ADHESIONS: { n: string; type: "PERSONNE_MORALE" | "PERSONNE_PHYSIQUE"; statut: "DEMANDE_RECUE" | "VERIFICATION" | "COMPLEMENT_DEMANDE" | "VALIDATION_EN_COURS" | "DECISION_COMMUNIQUEE"; decision?: "ACCEPTEE" | "REFUSEE"; data: Prisma.DemandeAdhesionCreateInput }[] = [
        { n: "001", type: "PERSONNE_MORALE", statut: "DEMANDE_RECUE", data: { telephone: tel(601), email: "contact@aeh-gagnoa.test", denomination: "Association Espoir Handicap de Gagnoa", siege: "Gagnoa, quartier Dioulabougou", domaineZoneIntervention: "Insertion professionnelle — Gôh", numeroRecepisse: "2026/045/PREF-GAG", representantNom: "Zié Koné", representantFonction: "Président", representantTelephone: tel(602), representantEmail: "president@aeh-gagnoa.test", secretaireNom: "Aminata Coulibaly", secretaireEmail: "sg@aeh-gagnoa.test", tresorierNom: "Didier Gbané", tresorierEmail: "tresorier@aeh-gagnoa.test" } as Prisma.DemandeAdhesionCreateInput },
        { n: "002", type: "PERSONNE_PHYSIQUE", statut: "VERIFICATION", data: { telephone: tel(603), email: "fatou.sangare@demo.test", nom: "Sangaré", prenoms: "Fatou", dateNaissance: date("1994-05-12"), lieuNaissance: "Odienné", pays: "Côte d'Ivoire", ville: "Abidjan", commune: "Yopougon", quartier: "Niangon", profession: "Comptable", categoriePersonne: "PERSONNE_HANDICAPEE", besoinsAmenagement: "Documents en gros caractères" } as Prisma.DemandeAdhesionCreateInput },
        { n: "003", type: "PERSONNE_MORALE", statut: "COMPLEMENT_DEMANDE", data: { telephone: tel(604), email: "contact@sourire-divo.test", denomination: "Association Sourire de Divo", siege: "Divo", domaineZoneIntervention: "Éducation inclusive — Lôh-Djiboua", representantNom: "Hélène Dagbo", representantFonction: "Présidente", representantEmail: "presidente@sourire-divo.test", complementDemande: "Copie du récépissé de déclaration et procès-verbal de l'assemblée constitutive." } as Prisma.DemandeAdhesionCreateInput },
        { n: "004", type: "PERSONNE_MORALE", statut: "VALIDATION_EN_COURS", data: { telephone: tel(605), email: "contact@handi-odienne.test", denomination: "Handi-Avenir Odienné", siege: "Odienné", domaineZoneIntervention: "Agriculture et autonomie — Kabadougou", numeroRecepisse: "2025/310/PREF-ODI", representantNom: "Bakary Touré", representantFonction: "Président", representantEmail: "president@handi-odienne.test", secretaireNom: "Mariétou Diomandé", secretaireEmail: "sg@handi-odienne.test" } as Prisma.DemandeAdhesionCreateInput },
        { n: "005", type: "PERSONNE_PHYSIQUE", statut: "DEMANDE_RECUE", data: { telephone: tel(606), nom: "Kouamé", prenoms: "Junior", dateNaissance: date("2010-02-03"), lieuNaissance: "Bouaké", pays: "Côte d'Ivoire", ville: "Bouaké", commune: "Bouaké", categoriePersonne: "PERSONNE_HANDICAPEE", tuteurNom: "Kouamé Albert (père)", tuteurContact: tel(607) } as Prisma.DemandeAdhesionCreateInput },
        { n: "006", type: "PERSONNE_MORALE", statut: "DECISION_COMMUNIQUEE", decision: "REFUSEE", data: { telephone: tel(608), email: "contact@club-xyz.test", denomination: "Club Loisirs XYZ", siege: "Abidjan", domaineZoneIntervention: "Loisirs", motifDecision: "L'association n'a pas pour objet la défense des personnes handicapées.", dateDecision: dans(-8) } as Prisma.DemandeAdhesionCreateInput },
    ];
    for (const a of ADHESIONS) {
        const numeroDossier = `DOS-DEMO-${a.n}`;
        if (await prisma.demandeAdhesion.findUnique({ where: { numeroDossier } })) continue;
        const d = await prisma.demandeAdhesion.create({
            data: {
                ...a.data, numeroDossier, typeDemandeur: a.type, statut: a.statut, decision: a.decision ?? null,
                delegationSollicitee: { connect: { id: Object.values(delegations)[Number(a.n) % 8] } },
                ...(a.type === "PERSONNE_PHYSIQUE" && { typeHandicap: { connect: { id: await ref("TYPE_HANDICAP", a.n === "002" ? "Handicap visuel" : "Handicap moteur") } } }),
                ...(a.statut !== "DEMANDE_RECUE" && { traiteePar: { connect: { id: comptes.adhesions.id } } }),
                createdAt: dans(-Number(a.n) * 3),
            },
        });
        await prisma.demandeAdhesionPiece.create({ data: { demandeId: d.id, typePiece: a.type === "PERSONNE_MORALE" ? "Statuts de l'association" : "Pièce d'identité", ...pdf(`dossier-${a.n}`, `Piece jointe dossier ${a.n}`) } });
    }

    // ─── Partenariats, inscriptions, contact, devis, dons ───
    if (!(await prisma.demandePartenariat.count())) {
        await prisma.demandePartenariat.createMany({
            data: [
                { organisation: "Groupe Agro-Ivoire (démo)", typeOrganisation: "Entreprise", responsable: "Serge Ahoua", fonction: "DRH", telephone: tel(701), email: "drh@agro-ivoire.test", domainePartenariat: "Emploi inclusif", typeCollaboration: "Recrutement et stages", message: "Nous souhaitons recruter 20 personnes handicapées en 2026.", statut: "NOUVELLE" },
                { organisation: "Université Nouvelle (démo)", typeOrganisation: "Établissement d'enseignement", responsable: "Pr. Akissi Lou", fonction: "Vice-présidente", telephone: tel(702), email: "vp@univ-nouvelle.test", domainePartenariat: "Éducation", typeCollaboration: "Convention de recherche", message: "Projet d'étude sur l'accessibilité des campus.", statut: "EN_TRAITEMENT", noteInterne: "Rendez-vous prévu avec la Direction.", traiteeParId: comptes.direction.id },
                { organisation: "Fondation Lumière (démo)", typeOrganisation: "Fondation", responsable: "Claire Martin", telephone: tel(703), email: "claire@fondation-lumiere.test", domainePartenariat: "Santé", typeCollaboration: "Financement", message: "Appui possible à un programme de santé mentale.", statut: "TRAITEE", traiteeParId: comptes.direction.id },
                { organisation: "Commune de Bingerville (démo)", typeOrganisation: "Collectivité territoriale", responsable: "Adama Fofana", fonction: "Secrétaire général", telephone: tel(704), email: "sg@bingerville.test", domainePartenariat: "Accessibilité", typeCollaboration: "Audit des bâtiments publics", message: "Demande d'audit d'accessibilité de la mairie.", statut: "NOUVELLE" },
            ],
        });
        const insc = [
            ["Kadi Bamba", "kadi.bamba@demo.test", "ASAN", "Interprète en langue des signes", 1],
            ["Olivier Gnamien", "olivier.g@demo.test", "FPMR", null, 1],
            ["Clarisse Ehui", "clarisse.e@demo.test", null, "Accès en fauteuil roulant", 2],
            ["Ibrahim Cissé", "ibrahim.c@demo.test", "USD", "Interprète en langue des signes", 2],
            ["Nadège Kassi", "nadege.k@demo.test", "RFHE", null, 3],
            ["Hamed Soro", "hamed.s@demo.test", null, "Documents en braille", 3],
        ] as const;
        for (const [i, [nomPrenoms, email, organisation, besoins, ev]] of insc.entries()) {
            await prisma.inscription.create({ data: { nomPrenoms, email, organisation, besoinsAccessibilite: besoins, telephone: tel(800 + i), evenementId: evenements[ev], statut: i < 3 ? "NOUVELLE" : "TRAITEE" } });
        }
        await prisma.messageContact.create({ data: { nomPrenoms: "Rosine Akpa", email: "rosine.akpa@demo.test", objet: "Demande d'information sur l'adhésion", message: "Comment notre association peut-elle rejoindre la CAPH-CI ?" } });
        const expertise = await prisma.cabinetExpertise.findUnique({ where: { slug: "accessibilite-audit" } });
        await prisma.demandeDevis.create({ data: { reference: "DEV-DEMO-001", organisation: "Hôtel Lagune (démo)", nomContact: "Marc Yao", telephone: tel(901), email: "marc.yao@hotel-lagune.test", expertiseId: expertise?.id, besoin: "Audit d'accessibilité de l'hôtel (80 chambres)." } });
        await prisma.don.createMany({
            data: [
                { reference: "DON-DEMO-001", donateurNom: "Anonyme", email: "donateur1@demo.test", anonyme: true, forme: "DON_PONCTUEL", montant: 50_000, moyenPaiement: "MOBILE_MONEY", statut: "CONFIRME" },
                { reference: "DON-DEMO-002", donateurNom: "Entreprise Solidaire (démo)", email: "rse@solidaire.test", forme: "SOUTIEN_PROJET", montant: 2_500_000, moyenPaiement: "VIREMENT_BANCAIRE", statut: "CONFIRME", projetId: projets[1] },
                { reference: "DON-DEMO-003", donateurNom: "Koffi A.", email: "koffi.a@demo.test", forme: "DON_REGULIER", montant: 10_000, moyenPaiement: "MOBILE_MONEY", statut: "EN_ATTENTE" },
            ],
        });
    }

    // ─── Espace membres : cotisations, rapports, communications ───
    for (const [i, o] of ophs.slice(0, 6).entries()) {
        for (const annee of [2025, 2026]) {
            const existe = await prisma.cotisation.findUnique({ where: { adherentId_annee: { adherentId: o.id, annee } } });
            if (!existe) await prisma.cotisation.create({ data: { adherentId: o.id, annee, montant: 50_000, statut: annee === 2025 || i % 2 === 0 ? "PAYEE" : "EN_ATTENTE", moyenPaiement: annee === 2025 || i % 2 === 0 ? "MOBILE_MONEY" : null, datePaiement: annee === 2025 ? date("2025-03-15") : i % 2 === 0 ? dans(-30) : null } });
        }
    }
    if (!(await prisma.rapport.count())) {
        await prisma.rapport.create({ data: { adherentId: ophs[0].id, type: "ACTIVITE", titre: "Rapport d'activités 2025", periode: "2025", soumisParId: membres[1].id, statut: "VALIDE", ...pdf("rapport-alnv-2025", "Rapport activites ALNV 2025") } });
        await prisma.rapport.create({ data: { adherentId: ophs[0].id, type: "FINANCIER", titre: "Rapport financier 2025", periode: "2025", soumisParId: membres[2].id, statut: "EN_LECTURE", ...pdf("rapport-financier-alnv-2025", "Rapport financier ALNV 2025") } });
        await prisma.rapport.create({ data: { adherentId: ophs[1].id, type: "ACTIVITE", titre: "Rapport du 1er semestre 2026", periode: "S1 2026", soumisParId: membres[4].id, statut: "A_COMPLETER", commentaire: "Merci d'ajouter la liste des bénéficiaires.", ...pdf("rapport-usd-s1-2026", "Rapport USD S1 2026") } });
        await prisma.communicationInterne.createMany({
            data: [
                { titre: "Convocation à l'assemblée générale", contenu: "Toutes les OPH membres sont convoquées à l'assemblée générale annuelle à Yamoussoukro.", cible: "TOUS", auteurId: comptes.direction.id, publieeLe: dans(-2) },
                { titre: "Réunion des OPH de Bouaké", contenu: "Réunion de coordination à la délégation de Bouaké.", cible: "DELEGATION", delegationId: delegations["Bouaké"], auteurId: comptes.delegation.id, publieeLe: dans(-5) },
            ],
        });
    }

    // ─── Journal d'activité ───
    if ((await prisma.journalActivite.count()) < 20) {
        const C = comptes;
        const entrees: [string, number, string, string, number][] = [
            [C.communication.nom, C.communication.id, "Authentification", "Connexion", 1],
            [C.communication.nom, C.communication.id, "Actualités", "Publication de l'actualité « Lancement du programme Emploi Pour Tous 2026 »", 2],
            [C.communication.nom, C.communication.id, "Espace OPH · Actualités", "Refus de l'actualité « Collecte de fauteuils roulants » (FPMR)", 5],
            [C.projets.nom, C.projets.id, "Projets & Programmes", "Modification du projet « Écoles accessibles du Centre »", 8],
            [C.adhesions.nom, C.adhesions.id, "Formulaire · Adhésion", "Dossier DOS-DEMO-002 : Vérification", 20],
            [C.adhesions.nom, C.adhesions.id, "Formulaire · Adhésion", "Dossier DOS-DEMO-003 : Complément demandé", 26],
            [C.adhesions.nom, C.adhesions.id, "Formulaire · Adhésion", "Refus de l'adhésion DOS-DEMO-006 (Club Loisirs XYZ)", 30],
            [C.opportunites.nom, C.opportunites.id, "Opportunités", "Création de l'opportunité « Stage en développement web (6 mois) »", 40],
            [C.direction.nom, C.direction.id, "Formulaire · Partenariat", "Demande de partenariat « Université Nouvelle (démo) » : Nouvelle → En traitement", 50],
            [C.communication.nom, C.communication.id, "Chiffres clés & Impact", "Mise à jour du KPI « Membres » : 46000 → 50000", 72],
            [C.direction.nom, C.direction.id, "Référentiels", "Ajout de « Sport & Culture » (Domaines d'intervention)", 96],
        ];
        for (const [nom, id, module, action, h] of entrees) await journal(nom, id, module, action, h);
    }

    await prisma.parametre.create({ data: { cle: MARQUEUR, valeur: { chargeLe: new Date().toISOString() } } });

    console.log("Données de démonstration chargées.\n");
    console.log(`Mot de passe de tous les comptes de démonstration : ${MOT_DE_PASSE}`);
    console.log("Personnel (seul l'Administrateur général reçoit un code de connexion) :");
    for (const [role, , , alias] of PERSONNEL) console.log(`  - ${LIBELLES_ROLES[role].padEnd(32)} ${emailPersonnel(alias)}`);
    console.log("Espace membres : president@alnv.test, secretaire@alnv.test, tresorier@alnv.test, moussa.diabate@demo.test");
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(() => prisma.$disconnect());
