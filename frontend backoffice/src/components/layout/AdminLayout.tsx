import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/cn";
import { api } from "@/lib/api";
import { peutVoir, type Module } from "@/constants";
import { useAuth } from "@/context/AuthContext";
import { Spinner } from "@/components/ui/Feedback";
import type { DemandeAdhesionResume, DemandePartenariat, Inscription, Paginated } from "@/types";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

const ECRAN_LARGE = "(min-width: 1024px)";
const INTERVALLE = 60_000;
const PAR_TYPE = 10;

export type NotifIcone = "user" | "handshake" | "calendar" | "oph";
export type Notif = { cle: string; type: string; titre: string; detail: string; date: string; lien: string; icone: NotifIcone; source: "formulaire" | "oph" };
export type NotificationsState = {
    items: Notif[];
    nonLues: number;
    peutVoirNotifs: boolean;
    estLue: (n: Notif) => boolean;
    marquerLue: (cle: string) => void;
    toutMarquerLu: () => void;
};

const cleLues = (userId: number) => `caph.notifications.lues.${userId}`;
const cleToutLuA = (userId: number) => `caph.notifications.toutLuA.${userId}`;
function lireSet(key: string): Set<string> { try { return new Set(JSON.parse(localStorage.getItem(key) ?? "[]") as string[]); } catch { return new Set(); } }
function ecrireSet(key: string, v: Set<string>) { try { localStorage.setItem(key, JSON.stringify([...v])); } catch {} }
function lireStr(key: string): string { try { return localStorage.getItem(key) ?? ""; } catch { return ""; } }
function ecrireStr(key: string, v: string) { try { localStorage.setItem(key, v); } catch {} }

type Source = { module: Module; chemin: string; params: Record<string, string>; versNotif: (x: any) => Notif };
const SOURCES: Source[] = [
    { module: "adhesions", chemin: "/admin/forms/memberships", params: { statut: "DEMANDE_RECUE" }, versNotif: (d: DemandeAdhesionResume) => ({ cle: `adh-${d.id}`, type: "Demande d'adhésion", titre: d.nomDemandeur, icone: "user", detail: `Dossier ${d.numeroDossier} · ${d.typeDemandeur === "PERSONNE_MORALE" ? "OPH" : "personne physique"}`, date: d.createdAt, lien: `/formulaire?onglet=adhesion&demande=${d.id}`, source: "formulaire" }) },
    // Réponse du demandeur à une demande de complément : le dossier repasse en vérification avec complementRecuLe renseigné
    { module: "adhesions", chemin: "/admin/forms/memberships", params: { complementRecu: "1" }, versNotif: (d: DemandeAdhesionResume) => ({ cle: `cpl-${d.id}-${d.complementRecuLe}`, type: "Complément reçu", titre: d.nomDemandeur, icone: "user", detail: `Dossier ${d.numeroDossier} · nouvelles pièces à vérifier`, date: d.complementRecuLe ?? d.createdAt, lien: `/formulaire?onglet=adhesion&demande=${d.id}`, source: "formulaire" }) },
    { module: "partenariats", chemin: "/admin/forms/partnerships", params: { statut: "NOUVELLE" }, versNotif: (d: DemandePartenariat) => ({ cle: `par-${d.id}`, type: "Demande de partenariat", titre: d.organisation, icone: "handshake", detail: `${d.domainePartenariat} · ${d.typeCollaboration}`, date: d.createdAt, lien: `/formulaire?onglet=partenariat&demande=${d.id}`, source: "formulaire" }) },
    { module: "inscriptions", chemin: "/admin/forms/registrations", params: { statut: "NOUVELLE" }, versNotif: (d: Inscription) => ({ cle: `ins-${d.id}`, type: "Inscription", titre: d.nomPrenoms, icone: "calendar", detail: d.evenement?.titre ?? d.formation?.titre ?? "—", date: d.createdAt, lien: "/formulaire?onglet=inscription", source: "formulaire" }) },
];

type OphCarteNotif = { id: number; denomination: string | null; sigle: string | null; totalEnAttente?: number; enAttente?: Record<string, number> };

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
    const userId = user?.id ?? 0;

    // --- notifications / badges ---
    const sources = SOURCES.filter((s) => peutVoir(user, s.module));
    const [lues, setLues] = useState<Set<string>>(() => lireSet(cleLues(userId)));
    const [toutLuA, setToutLuA] = useState<string>(() => lireStr(cleToutLuA(userId)));
    useEffect(() => { setLues(lireSet(cleLues(userId))); setToutLuA(lireStr(cleToutLuA(userId))); }, [userId]);

    const { data } = useQuery({
        queryKey: ["notifications", "forms", userId, sources.map((s) => `${s.module}:${JSON.stringify(s.params)}`).join(",")],
        enabled: sources.length > 0,
        refetchInterval: INTERVALLE,
        refetchOnWindowFocus: true,
        queryFn: async () => {
            const res = await Promise.all(sources.map(async (s) => {
                const r = (await api.get<Paginated<any>>(s.chemin, { params: { ...s.params, limit: PAR_TYPE } })).data;
                return { total: r.meta.total, items: r.items.map((x: any) => s.versNotif(x)) as Notif[] };
            }));
            return { horsListe: res.reduce((t, r) => t + Math.max(0, r.total - r.items.length), 0), items: res.flatMap((r) => r.items).sort((a, b) => b.date.localeCompare(a.date)) };
        },
    });

    const peutOph = peutVoir(user, "oph");
    const { data: ophCartes } = useQuery({
        queryKey: ["notifications", "oph", userId],
        enabled: peutOph,
        refetchInterval: INTERVALLE,
        refetchOnWindowFocus: true,
        queryFn: async () => (await api.get<OphCarteNotif[]>("/admin/oph")).data,
    });

    const ophNotifs = useMemo<Notif[]>(() => {
        if (!peutOph) return [];
        return (ophCartes ?? [])
            .filter((o) => (o.totalEnAttente ?? 0) > 0)
            .map((o) => {
                const total = o.totalEnAttente ?? 0;
                const nom = o.denomination ?? o.sigle ?? `OPH #${o.id}`;
                const detailParts = Object.entries(o.enAttente ?? {}).filter(([, n]) => (n ?? 0) > 0).map(([k, n]) => `${n} ${k}`);
                return {
                    cle: `oph-${o.id}-${total}`,
                    type: "OPH à valider",
                    titre: nom,
                    detail: detailParts.length ? `${total} élément(s) en attente : ${detailParts.join(", ")}` : `${total} élément(s) en attente`,
                    date: new Date().toISOString(), // pas de date précise fournie par l'API
                    lien: `/oph`,
                    icone: "oph" as const,
                    source: "oph" as const,
                };
            });
    }, [ophCartes, peutOph]);

    const ophBadge = peutOph ? (ophCartes ?? []).reduce((t, c) => t + (c.totalEnAttente ?? 0), 0) : 0;

    const formItems = data?.items ?? [];
    const items = useMemo(() => [...formItems, ...ophNotifs].sort((a, b) => b.date.localeCompare(a.date)), [formItems, ophNotifs]);

    const estLue = useCallback((n: Notif) => lues.has(n.cle) || (!!toutLuA && n.date <= toutLuA && n.source === "formulaire"), [lues, toutLuA]);
    const marquerLue = useCallback((cle: string) => {
        setLues((prev) => {
            const presentes = new Set(items.map((n) => n.cle));
            const apres = new Set([...prev].filter((c) => presentes.has(c))); apres.add(cle);
            ecrireSet(cleLues(userId), apres); return apres;
        });
    }, [items, userId]);
    const toutMarquerLu = useCallback(() => {
        const maintenant = new Date().toISOString();
        setToutLuA(maintenant); ecrireStr(cleToutLuA(userId), maintenant);
        const apres = new Set(items.map((n) => n.cle));
        setLues(apres); ecrireSet(cleLues(userId), apres);
    }, [items, userId]);

    // total non-lues (cloche) = formulaires non lus + OPH non lues
    const formNonLues = formItems.filter((n) => !estLue(n)).length + (toutLuA ? 0 : (data?.horsListe ?? 0));
    const ophNonLues = ophNotifs.filter((n) => !lues.has(n.cle)).length;
    const nonLues = formNonLues + ophNonLues;

    // badge sidebar : Formulaire = formulaires non lus, OPH = éléments en attente réels
    const formulaireBadge = formNonLues;
    const notifications = useMemo<NotificationsState>(() => ({ items, nonLues, peutVoirNotifs: sources.length > 0 || peutOph, estLue, marquerLue, toutMarquerLu }), [items, nonLues, sources.length, peutOph, estLue, marquerLue, toutMarquerLu]);

    // --- layout mobile/desktop (inchangé) ---
    const [ouverteMobile, setOuverteMobile] = useState(false);
    const ouverte = large || ouverteMobile;
    const fermerMobile = useCallback(() => { setOuverteMobile((o) => { if (o) requestAnimationFrame(() => bouton.current?.focus()); return false; }); }, []);
    useEffect(() => { if (large) setOuverteMobile(false); }, [large]);
    useEffect(() => fermerMobile(), [location.pathname, fermerMobile]);
    useEffect(() => { if (large || !ouverteMobile) return; const touche = (e: KeyboardEvent) => e.key === "Escape" && fermerMobile(); document.addEventListener("keydown", touche); return () => document.removeEventListener("keydown", touche); }, [large, ouverteMobile, fermerMobile]);

    if (loading) return <div className="flex min-h-screen items-center justify-center"><Spinner /></div>;
    if (!user) return <Navigate to="/connexion" replace state={{ from: location.pathname }} />;

    return (
        <div className="min-h-screen">
            <a href="#contenu" className="sr-only z-[100] rounded-lg bg-white px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Aller au contenu</a>
            {!large && ouverteMobile && <div className="animate-fade fixed inset-0 z-40 bg-[#0b1e45]/50 motion-reduce:animate-none" onClick={fermerMobile} aria-hidden />}
            <Sidebar open={ouverte} mobile={!large} onNavigate={() => !large && fermerMobile()} badges={{ oph: ophBadge, formulaire: formulaireBadge }} />
            <div className={cn("transition-[padding] duration-200 motion-reduce:transition-none", large && "lg:pl-[240px]")}>
                <Topbar boutonRef={bouton} boutonMenu={!large} menuOuvert={ouverteMobile} onOuvrirMenu={() => setOuverteMobile(true)} notifications={notifications} />
                <main id="contenu" tabIndex={-1} className="mx-auto w-full max-w-[1480px] px-4 py-6 outline-none sm:px-6 lg:px-8 lg:py-8">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}