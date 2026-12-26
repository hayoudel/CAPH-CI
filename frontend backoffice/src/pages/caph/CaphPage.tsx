import { Link } from "react-router-dom";
import { BarChart3, BookUser, Briefcase, CalendarDays, FileStack, FolderKanban, Handshake, Image, Layers, Lightbulb, MapPinned, Megaphone, type LucideIcon } from "lucide-react";
import { peutVoir, type Module } from "@/constants";
import { useAuth } from "@/context/AuthContext";
import { Page } from "@/components/shared";

const MODULES_CAPH: { m: Module; to: string; titre: string; description: string; icon: LucideIcon }[] = [
    { m: "actualites", to: "actualites", titre: "Actualités & Publicités", description: "Articles, communiqués, nouvelles du réseau et annonces en popup.", icon: Megaphone },
    { m: "projets", to: "projets", titre: "Projets & Programmes", description: "Fiches projets, partenaires, résultats.", icon: FolderKanban },
    { m: "opportunites", to: "opportunites", titre: "Opportunités", description: "Emplois, stages, bourses, appels à projets.", icon: Briefcase },
    { m: "agenda", to: "agenda", titre: "Agenda", description: "Réunions, formations, forums et journées.", icon: CalendarDays },
    { m: "delegations", to: "delegations", titre: "Délégations", description: "Implantations territoriales et responsables.", icon: MapPinned },
    { m: "annuaire", to: "annuaire", titre: "Annuaire OPH", description: "Fiches des organisations affiliées (consultation).", icon: BookUser },
    { m: "partenaires", to: "partenaires", titre: "Partenaires", description: "Logos et informations des partenaires.", icon: Handshake },
    { m: "documents", to: "documents", titre: "Documents & Ressources", description: "Rapports, guides, textes, outils.", icon: FileStack },
    { m: "mediatheque", to: "mediatheque", titre: "Médiathèque", description: "Photos, vidéos et galeries.", icon: Image },
    { m: "indicateurs", to: "indicateurs", titre: "Chiffres clés & Impact", description: "KPI et graphiques publiés sur le site.", icon: BarChart3 },
    { m: "domaines", to: "domaines", titre: "Domaines", description: "Domaines d'intervention affichés sur le site.", icon: Layers },
    { m: "cabinet", to: "cabinet", titre: "Cabinet de conseil", description: "Devis, services, formations, catalogue et informations.", icon: Lightbulb },
];

export default function CaphPage() {
    const { user } = useAuth();
    const modules = MODULES_CAPH.filter((x) => peutVoir(user, x.m));
    return (
        <Page titre="Espace CAPH-CI" description="Gestion des contenus institutionnels publiés sur le site.">
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {modules.map((x) => (
                    <li key={x.to}>
                        <Link to={x.to} className="card flex h-full items-start gap-4 p-5 transition-colors hover:border-brand-300 focus-visible:border-brand-500">
                            <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700"><x.icon className="size-5" aria-hidden /></span>
                            <span>
                                <span className="block font-display font-semibold text-ink">{x.titre}</span>
                                <span className="mt-0.5 block text-sm text-muted">{x.description}</span>
                            </span>
                        </Link>
                    </li>
                ))}
            </ul>
        </Page>
    );
}
