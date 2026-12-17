import { useMemo, useState } from "react";
import {
    Accessibility, Award, BookOpen, Briefcase, Building2, ChartLine, ClipboardCheck, Cpu, Ear, Eye, FileText, Globe, GraduationCap,
    HandHeart, Handshake, HeartPulse, Home, Laptop, Lightbulb, Megaphone, MessagesSquare, Monitor, Network, PiggyBank, Presentation,
    Scale, School, Search, ShieldCheck, Sprout, Stethoscope, Target, Users, UsersRound, Wrench, type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Icônes proposées pour les domaines d'intervention et les services du cabinet.
 * La clé (nom Lucide en kebab-case) est ce qui est enregistré en base : mêmes noms que les données existantes (scale, briefcase…).
 */
export const ICONES: { cle: string; libelle: string; motsCles: string[]; Icone: LucideIcon }[] = [
    { cle: "scale", libelle: "Justice / Droits", motsCles: ["droit", "justice", "plaidoyer", "loi", "juridique", "défense"], Icone: Scale },
    { cle: "briefcase", libelle: "Emploi", motsCles: ["emploi", "travail", "entrepreneuriat", "métier", "insertion", "autonomisation"], Icone: Briefcase },
    { cle: "graduation-cap", libelle: "Éducation", motsCles: ["éducation", "formation", "école", "diplôme", "alphabétisation"], Icone: GraduationCap },
    { cle: "heart-pulse", libelle: "Santé", motsCles: ["santé", "soin", "médical", "réadaptation", "protection sociale"], Icone: HeartPulse },
    { cle: "accessibility", libelle: "Accessibilité", motsCles: ["accessibilité", "mobilité", "handicap", "fauteuil", "aménagement"], Icone: Accessibility },
    { cle: "laptop", libelle: "Numérique", motsCles: ["numérique", "digital", "informatique", "innovation", "technologie"], Icone: Laptop },
    { cle: "hand-heart", libelle: "Solidarité", motsCles: ["inclusion", "social", "solidarité", "accompagnement", "communautaire", "soutien"], Icone: HandHeart },
    { cle: "users", libelle: "Organisations", motsCles: ["organisation", "réseau", "gouvernance", "association", "renforcement", "capacités"], Icone: Users },
    { cle: "users-round", libelle: "Communauté", motsCles: ["communauté", "famille", "groupe", "personnes"], Icone: UsersRound },
    { cle: "handshake", libelle: "Partenariat", motsCles: ["partenariat", "coopération", "collaboration", "mécénat"], Icone: Handshake },
    { cle: "megaphone", libelle: "Communication", motsCles: ["communication", "sensibilisation", "campagne", "plaidoyer"], Icone: Megaphone },
    { cle: "messages-square", libelle: "Dialogue", motsCles: ["dialogue", "écoute", "conseil", "orientation", "médiation"], Icone: MessagesSquare },
    { cle: "presentation", libelle: "Formation", motsCles: ["atelier", "séminaire", "formation", "présentation", "coaching"], Icone: Presentation },
    { cle: "book-open", libelle: "Documentation", motsCles: ["livre", "documentation", "guide", "lecture", "étude"], Icone: BookOpen },
    { cle: "school", libelle: "Établissement", motsCles: ["école", "établissement", "scolarisation", "université"], Icone: School },
    { cle: "stethoscope", libelle: "Médical", motsCles: ["médecin", "diagnostic", "dépistage", "clinique"], Icone: Stethoscope },
    { cle: "ear", libelle: "Audition", motsCles: ["sourd", "audition", "auditif", "langue des signes"], Icone: Ear },
    { cle: "eye", libelle: "Vision", motsCles: ["aveugle", "malvoyant", "vision", "visuel", "braille"], Icone: Eye },
    { cle: "shield-check", libelle: "Protection", motsCles: ["protection", "sécurité", "garantie", "conformité"], Icone: ShieldCheck },
    { cle: "clipboard-check", libelle: "Audit / Évaluation", motsCles: ["audit", "évaluation", "diagnostic", "contrôle", "qualité"], Icone: ClipboardCheck },
    { cle: "chart-line", libelle: "Suivi / Impact", motsCles: ["suivi", "impact", "indicateur", "performance", "statistique"], Icone: ChartLine },
    { cle: "target", libelle: "Stratégie", motsCles: ["stratégie", "objectif", "planification", "projet"], Icone: Target },
    { cle: "lightbulb", libelle: "Innovation", motsCles: ["idée", "innovation", "créativité", "recherche"], Icone: Lightbulb },
    { cle: "search", libelle: "Étude", motsCles: ["étude", "enquête", "recherche", "analyse"], Icone: Search },
    { cle: "piggy-bank", libelle: "Finance", motsCles: ["finance", "budget", "microfinance", "épargne", "financement"], Icone: PiggyBank },
    { cle: "building-2", libelle: "Institution", motsCles: ["institution", "entreprise", "bâtiment", "administration"], Icone: Building2 },
    { cle: "home", libelle: "Logement", motsCles: ["logement", "habitat", "maison", "hébergement"], Icone: Home },
    { cle: "network", libelle: "Réseau", motsCles: ["réseau", "mise en réseau", "fédération", "plateforme"], Icone: Network },
    { cle: "globe", libelle: "International", motsCles: ["international", "monde", "coopération", "pays"], Icone: Globe },
    { cle: "monitor", libelle: "Outils numériques", motsCles: ["site", "plateforme", "outil", "écran", "web"], Icone: Monitor },
    { cle: "cpu", libelle: "Technologie", motsCles: ["technologie", "aide technique", "dispositif", "assistive"], Icone: Cpu },
    { cle: "wrench", libelle: "Appui technique", motsCles: ["appui", "technique", "maintenance", "outil"], Icone: Wrench },
    { cle: "sprout", libelle: "Développement", motsCles: ["agriculture", "développement", "croissance", "environnement"], Icone: Sprout },
    { cle: "award", libelle: "Certification", motsCles: ["certification", "label", "prix", "excellence"], Icone: Award },
    { cle: "file-text", libelle: "Document", motsCles: ["document", "rapport", "texte", "rédaction"], Icone: FileText },
];

const sansAccents = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Icône la plus probable pour un titre (proposition modifiable par l'admin). */
export function iconeSuggeree(titre: string): string | null {
    const t = sansAccents(titre);
    if (t.trim().length < 3) return null;
    let meilleure: { cle: string; score: number } | null = null;
    for (const i of ICONES) {
        const score = i.motsCles.filter((m) => t.includes(sansAccents(m))).length;
        if (score > 0 && (!meilleure || score > meilleure.score)) meilleure = { cle: i.cle, score };
    }
    return meilleure?.cle ?? null;
}

/** Affiche une icône enregistrée par son nom ; icône neutre si le nom est inconnu. */
export function IconeNommee({ nom, className }: { nom?: string | null; className?: string }) {
    const Icone = ICONES.find((i) => i.cle === nom)?.Icone ?? FileText;
    return <Icone className={className ?? "size-5"} aria-hidden />;
}

/** Sélecteur visuel : grille d'icônes avec recherche par mot-clé. L'admin n'a jamais à connaître un nom d'icône. */
export function IconPicker({ value, onChange, label = "Icône", error }: { value: string; onChange: (cle: string) => void; label?: string; error?: string }) {
    const [q, setQ] = useState("");
    const liste = useMemo(() => {
        const t = sansAccents(q.trim());
        return t ? ICONES.filter((i) => sansAccents(`${i.libelle} ${i.motsCles.join(" ")}`).includes(t)) : ICONES;
    }, [q]);
    return (
        <fieldset className="space-y-1.5">
            <legend className="text-[13px] font-semibold">{label}</legend>
            <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Rechercher (ex. santé, emploi, formation…)"
                aria-label="Rechercher une icône"
                className="w-full rounded-lg border border-line px-3 py-1.5 text-sm focus:border-brand-500 focus:outline-none"
            />
            <div role="radiogroup" aria-label={label} className="grid max-h-44 grid-cols-6 gap-1.5 overflow-y-auto rounded-lg border border-line p-2 sm:grid-cols-9">
                {liste.map(({ cle, libelle, Icone }) => (
                    <button
                        key={cle}
                        type="button"
                        role="radio"
                        aria-checked={value === cle}
                        title={libelle}
                        onClick={() => onChange(cle)}
                        className={cn(
                            "flex aspect-square items-center justify-center rounded-lg border transition-colors",
                            value === cle ? "border-brand-600 bg-brand-50 text-brand-700" : "border-transparent text-slate-600 hover:bg-slate-100",
                        )}
                    >
                        <Icone className="size-5" aria-hidden />
                        <span className="sr-only">{libelle}</span>
                    </button>
                ))}
                {!liste.length && <p className="col-span-full py-2 text-center text-sm text-muted">Aucune icône pour « {q} ».</p>}
            </div>
            <p className="text-[12px] text-muted">{value ? <>Sélectionnée : <strong>{ICONES.find((i) => i.cle === value)?.libelle ?? value}</strong></> : "Aucune icône sélectionnée."}</p>
            {error && <p className="text-[13px] font-medium text-red-600" role="alert">{error}</p>}
        </fieldset>
    );
}
