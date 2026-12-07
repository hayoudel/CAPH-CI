import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { cn } from "@/lib/cn";
import { peutVoir } from "@/constants";
import { useAuth } from "@/context/AuthContext";
import { NAV_ADMINISTRATION, NAV_GESTION, type NavGroupe } from "./navigation";

function initiales(nom: string, prenoms: string) {
    return `${nom.trim()[0] ?? ""}${prenoms.trim()[0] ?? ""}`.toUpperCase();
}

function LogoIdentite() {
    const [erreur, setErreur] = useState(false);
    if (erreur) return null;
    return (
        <span className="flex size-11 shrink-0 items-center justify-center">
            <img src="/assets/caph-ci-logo.png" alt="Logo officiel de la CAPH-CI" onError={() => setErreur(true)} className="max-h-full max-w-full object-contain" />
        </span>
    );
}

type Props = {
    /** Ouverte : visible sur ordinateur, ou panneau superposé affiché sur mobile */
    open: boolean;
    mobile: boolean;
    onNavigate: () => void;
};

export function Sidebar({ open, mobile, onNavigate }: Props) {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const groupe = ({ titre, taille, items }: NavGroupe) => {
        const visibles = items.filter((it) => it.modules.some((m) => peutVoir(user, m)));
        if (!visibles.length) return null;
        return (
            <>
                <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-widest text-slate-300">{titre}</p>
                <ul className="space-y-1">
                    {visibles.map((it) => (
                        <li key={it.to}>
                            <NavLink
                                to={it.to}
                                end={it.end}
                                onClick={onNavigate}
                                className={({ isActive }) =>
                                    cn(
                                        "flex min-h-11 w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors motion-reduce:transition-none",
                                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b1e45]",
                                        isActive ? "bg-amber-400/15 text-amber-300" : "text-slate-200 hover:bg-white/10",
                                    )
                                }
                            >
                                <span className="flex w-[18px] shrink-0 justify-center">
                                    <it.icon size={taille} aria-hidden />
                                </span>
                                <span className="truncate">{it.label}</span>
                            </NavLink>
                        </li>
                    ))}
                </ul>
            </>
        );
    };

    const administration = groupe(NAV_ADMINISTRATION);

    return (
        <aside
            id="barre-laterale"
            aria-label="Navigation principale"
            // Fermée : retirée du parcours clavier et des lecteurs d'écran
            inert={!open}
            className={cn(
                "fixed inset-y-0 left-0 z-50 flex h-dvh w-[240px] flex-col bg-[#0b1e45] text-white transition-transform duration-200 motion-reduce:transition-none",
                open ? "translate-x-0" : "-translate-x-full",
                mobile && open && "shadow-2xl",
            )}
        >
            {/* Identité */}
            <div className="flex shrink-0 items-center gap-3 border-b border-white/10 px-5 py-5">
                <LogoIdentite />
                <div className="min-w-0 leading-tight">
                    <p className="font-display text-sm font-bold text-white">CAPH-CI</p>
                    <p className="mt-0.5 truncate text-xs text-slate-300">Portail Administration</p>
                </div>
            </div>

            {/* Navigation : seule zone qui défile */}
            <nav className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 py-4">
                <div>{groupe(NAV_GESTION)}</div>
                {administration && <div className="mt-auto border-t border-white/15 pt-5">{administration}</div>}
            </nav>

            {/* Utilisateur */}
            {user && (
                <div className="shrink-0 border-t border-white/10 px-3 py-3">
                    <div className="flex items-center gap-3 rounded-xl px-3 py-2.5">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-amber-400 text-xs font-bold text-[#0b1e45]" aria-hidden>
                            {initiales(user.nom, user.prenoms)}
                        </span>
                        <div className="min-w-0 flex-1 leading-tight">
                            <p className="truncate text-sm font-semibold text-white" title={`${user.nom} ${user.prenoms}`}>{`${user.nom} ${user.prenoms}`}</p>
                            <p className="mt-0.5 truncate text-xs text-slate-300">{user.roleLibelle}</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => logout().then(() => navigate("/connexion"))}
                            aria-label="Se déconnecter"
                            title="Se déconnecter"
                            className="-mr-2 flex size-11 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 motion-reduce:transition-none"
                        >
                            <LogOut size={14} aria-hidden />
                        </button>
                    </div>
                </div>
            )}
        </aside>
    );
}
