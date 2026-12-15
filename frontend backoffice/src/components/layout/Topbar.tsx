import { Link, useNavigate } from "react-router-dom";
import type { RefObject } from "react";
import { LogOut, Menu as MenuIcon, UserRound } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Avatar } from "@/components/ui/Feedback";
import { Menu } from "@/components/ui/Menu";
import { Notifications } from "./Notifications";

type Props = {
    boutonRef: RefObject<HTMLButtonElement | null>;
    /** Bouton menu affiché sur mobile seulement : sur ordinateur, la barre latérale est toujours visible */
    boutonMenu: boolean;
    menuOuvert: boolean;
    onOuvrirMenu: () => void;
};

export function Topbar({ boutonRef, boutonMenu, menuOuvert, onOuvrirMenu }: Props) {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    if (!user) return null;
    const nom = `${user.prenoms} ${user.nom}`;
    return (
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
            {boutonMenu && (
                <button
                    ref={boutonRef}
                    type="button"
                    onClick={onOuvrirMenu}
                    aria-controls="barre-laterale"
                    aria-expanded={menuOuvert}
                    aria-label="Ouvrir le menu"
                    className="flex size-11 items-center justify-center rounded-lg text-muted hover:bg-slate-100 hover:text-ink"
                >
                    <MenuIcon className="size-5" />
                </button>
            )}
            <div className="ml-auto flex items-center gap-2">
                <Notifications />
                <Menu
                    label="Mon compte"
                    trigger={
                        <span className="flex items-center gap-2.5 rounded-lg py-1 pl-1 pr-2 hover:bg-slate-100">
                            <Avatar name={nom} src={user.avatarUrl} size="sm" />
                            <span className="hidden text-left sm:block">
                                <span className="block text-sm font-semibold leading-tight text-ink">{nom}</span>
                                <span className="block text-xs leading-tight text-muted">{user.roleLibelle}</span>
                            </span>
                        </span>
                    }
                    items={[
                        { label: "Mon profil", icon: <UserRound className="size-4" />, onClick: () => navigate("/profil") },
                        "separator",
                        { label: "Se déconnecter", icon: <LogOut className="size-4" />, danger: true, onClick: () => logout().then(() => navigate("/connexion")) },
                    ]}
                />
            </div>
            <Link to="/profil" className="sr-only">Mon profil</Link>
        </header>
    );
}
