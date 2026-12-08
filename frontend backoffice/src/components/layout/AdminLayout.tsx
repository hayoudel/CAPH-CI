import { useCallback, useEffect, useRef, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { cn } from "@/lib/cn";
import { useAuth } from "@/context/AuthContext";
import { Spinner } from "@/components/ui/Feedback";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

const KEY = "caph.menu.ferme";
const ECRAN_LARGE = "(min-width: 1024px)";

function useEcranLarge() {
    const [large, setLarge] = useState(() => window.matchMedia(ECRAN_LARGE).matches);
    useEffect(() => {
        const mq = window.matchMedia(ECRAN_LARGE);
        const maj = () => setLarge(mq.matches);
        mq.addEventListener("change", maj);
        return () => mq.removeEventListener("change", maj);
    }, []);
    return large;
}

export function AdminLayout() {
    const { user, loading } = useAuth();
    const location = useLocation();
    const large = useEcranLarge();
    const bouton = useRef<HTMLButtonElement>(null);

    // Ordinateur : ouverte par défaut (choix mémorisé). Mobile : fermée par défaut.
    const [ouverteBureau, setOuverteBureau] = useState(() => {
        try {
            return localStorage.getItem(KEY) !== "1";
        } catch {
            return true;
        }
    });
    const [ouverteMobile, setOuverteMobile] = useState(false);
    const ouverte = large ? ouverteBureau : ouverteMobile;

    useEffect(() => {
        try {
            localStorage.setItem(KEY, ouverteBureau ? "0" : "1");
        } catch {
            /* stockage indisponible */
        }
    }, [ouverteBureau]);

    const fermerMobile = useCallback(() => {
        setOuverteMobile((o) => {
            if (o) requestAnimationFrame(() => bouton.current?.focus());
            return false;
        });
    }, []);

    useEffect(() => {
        if (large) setOuverteMobile(false);
    }, [large]);
    useEffect(() => fermerMobile(), [location.pathname, fermerMobile]);

    // Échap ferme le panneau mobile
    useEffect(() => {
        if (large || !ouverteMobile) return;
        const touche = (e: KeyboardEvent) => e.key === "Escape" && fermerMobile();
        document.addEventListener("keydown", touche);
        return () => document.removeEventListener("keydown", touche);
    }, [large, ouverteMobile, fermerMobile]);

    if (loading)
        return (
            <div className="flex min-h-screen items-center justify-center">
                <Spinner />
            </div>
        );
    if (!user) return <Navigate to="/connexion" replace state={{ from: location.pathname }} />;

    return (
        <div className="min-h-screen">
            <a href="#contenu" className="sr-only z-[100] rounded-lg bg-white px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
                Aller au contenu
            </a>
            {!large && ouverteMobile && <div className="animate-fade fixed inset-0 z-40 bg-[#0b1e45]/50 motion-reduce:animate-none" onClick={fermerMobile} aria-hidden />}
            <Sidebar open={ouverte} mobile={!large} onNavigate={() => !large && fermerMobile()} />
            <div className={cn("transition-[padding] duration-200 motion-reduce:transition-none", large && ouverteBureau && "lg:pl-[240px]")}>
                <Topbar
                    boutonRef={bouton}
                    menuOuvert={ouverte}
                    onBasculerMenu={() => (large ? setOuverteBureau((o) => !o) : ouverteMobile ? fermerMobile() : setOuverteMobile(true))}
                />
                <main id="contenu" tabIndex={-1} className="mx-auto w-full max-w-[1480px] px-4 py-6 outline-none sm:px-6 lg:px-8 lg:py-8">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
