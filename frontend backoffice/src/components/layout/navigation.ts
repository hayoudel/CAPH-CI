import { Building2, Clock, Inbox, Landmark, LayoutDashboard, Megaphone, Settings, Shield, type LucideIcon } from "lucide-react";
import type { Module } from "@/constants";

export type NavItem = { to: string; label: string; icon: LucideIcon; modules: Module[]; end?: boolean };
export type NavGroupe = { titre: string; taille: number; items: NavItem[] };

/** Tout en haut, hors des groupes */
export const NAV_TABLEAU: NavItem = { to: "/", label: "Tableau de bord", icon: LayoutDashboard, modules: ["tableau"], end: true };

export const NAV_GESTION: NavGroupe = {
    titre: "Espaces de gestion",
    taille: 18,
    items: [
        { to: "/oph", label: "OPH", icon: Building2, modules: ["oph"] },
        { to: "/formulaire", label: "Formulaire", icon: Inbox, modules: ["adhesions", "partenariats", "inscriptions"] },
        { to: "/communications", label: "Communications", icon: Megaphone, modules: ["communications"] },
    ],
};

/** Bas de la navigation */
export const NAV_ADMINISTRATION: NavGroupe = {
    titre: "Administration",
    taille: 16,
    items: [
        {
            to: "/caph-ci",
            label: "CAPH-CI",
            icon: Landmark,
            modules: ["actualites", "projets", "opportunites", "agenda", "delegations", "annuaire", "partenaires", "documents", "mediatheque", "indicateurs", "domaines", "cabinet"],
        },
        { to: "/utilisateurs", label: "Utilisateurs & rôles", icon: Shield, modules: ["utilisateurs"] },
        { to: "/journal", label: "Journal d'activité", icon: Clock, modules: ["journal"] },
        { to: "/parametres", label: "Paramètres", icon: Settings, modules: ["parametres"] },
    ],
};
