import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Bell, CalendarCheck, Handshake, UserPlus } from "lucide-react";
import { peutVoir, type Module } from "@/constants";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { relativeTime } from "@/lib/format";
import type { DemandeAdhesionResume, DemandePartenariat, Inscription, Paginated } from "@/types";

/** Vérification des nouvelles demandes toutes les 60 secondes (et au retour sur l'onglet du navigateur) */
const INTERVALLE = 60_000;
const PAR_TYPE = 10;

/** Notifications déjà lues, mémorisées dans le navigateur pour chaque compte */
const cleLues = (userId: number) => `caph.notifications.lues.${userId}`;
function lireLues(userId: number): Set<string> {
    try {
        return new Set(JSON.parse(localStorage.getItem(cleLues(userId)) ?? "[]") as string[]);
    } catch {
        return new Set();
    }
}
function ecrireLues(userId: number, lues: Set<string>) {
    try {
        localStorage.setItem(cleLues(userId), JSON.stringify([...lues]));
    } catch {
        /* stockage indisponible : la notification restera non lue */
    }
}

type Notif = { cle: string; type: string; titre: string; detail: string; date: string; lien: string; icone: typeof Bell };
type Source = { module: Module; chemin: string; statut: string; versNotif: (x: never) => Notif };

const SOURCES: Source[] = [
    {
        module: "adhesions",
        chemin: "/admin/forms/memberships",
        statut: "DEMANDE_RECUE",
        versNotif: (d: DemandeAdhesionResume) => ({
            cle: `adh-${d.id}`, type: "Demande d'adhésion", titre: d.nomDemandeur, icone: UserPlus,
            detail: `Dossier ${d.numeroDossier} · ${d.typeDemandeur === "PERSONNE_MORALE" ? "OPH" : "personne physique"}`,
            date: d.createdAt, lien: `/formulaire?onglet=adhesion&demande=${d.id}`,
        }),
    },
    {
        module: "partenariats",
        chemin: "/admin/forms/partnerships",
        statut: "NOUVELLE",
        versNotif: (d: DemandePartenariat) => ({
            cle: `par-${d.id}`, type: "Demande de partenariat", titre: d.organisation, icone: Handshake,
            detail: `${d.domainePartenariat} · ${d.typeCollaboration}`, date: d.createdAt, lien: `/formulaire?onglet=partenariat&demande=${d.id}`,
        }),
    },
    {
        module: "inscriptions",
        chemin: "/admin/forms/registrations",
        statut: "NOUVELLE",
        versNotif: (d: Inscription) => ({
            cle: `ins-${d.id}`, type: "Inscription", titre: d.nomPrenoms, icone: CalendarCheck,
            detail: d.evenement?.titre ?? d.formation?.titre ?? "—", date: d.createdAt, lien: "/formulaire?onglet=inscription",
        }),
    },
];

/**
 * Cloche de la barre du haut : nouvelles demandes reçues depuis le site (adhésion, partenariat, inscription).
 * Le badge compte les notifications non lues ; cliquer sur une notification la marque comme lue.
 */
export function Notifications() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [ouvert, setOuvert] = useState(false);
    const zone = useRef<HTMLDivElement>(null);
    const bouton = useRef<HTMLButtonElement>(null);
    const sources = SOURCES.filter((s) => peutVoir(user, s.module));
    const userId = user?.id ?? 0;
    // Le composant est recréé à chaque connexion : la liste lue est celle du compte connecté
    const [lues, setLues] = useState<Set<string>>(() => lireLues(userId));

    const { data } = useQuery({
        queryKey: ["notifications", sources.map((s) => s.module)],
        enabled: sources.length > 0,
        refetchInterval: INTERVALLE,
        refetchOnWindowFocus: true,
        queryFn: async () => {
            const res = await Promise.all(
                sources.map(async (s) => {
                    const r = (await api.get<Paginated<never>>(s.chemin, { params: { statut: s.statut, limit: PAR_TYPE } })).data;
                    return { total: r.meta.total, items: r.items.map((x) => s.versNotif(x)) };
                }),
            );
            return {
                // Demandes nouvelles au-delà de celles affichées : comptées comme non lues
                horsListe: res.reduce((t, r) => t + Math.max(0, r.total - r.items.length), 0),
                items: res.flatMap((r) => r.items).sort((a, b) => b.date.localeCompare(a.date)),
            };
        },
    });

    useEffect(() => {
        if (!ouvert) return;
        const dehors = (e: MouseEvent) => !zone.current?.contains(e.target as Node) && setOuvert(false);
        const touche = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setOuvert(false);
                bouton.current?.focus();
            }
        };
        document.addEventListener("mousedown", dehors);
        document.addEventListener("keydown", touche);
        return () => {
            document.removeEventListener("mousedown", dehors);
            document.removeEventListener("keydown", touche);
        };
    }, [ouvert]);

    const marquerLue = (cle: string) => {
        // Seules les notifications encore affichées sont gardées en mémoire (les demandes traitées disparaissent)
        const presentes = new Set(data?.items.map((n) => n.cle) ?? []);
        const apres = new Set([...lues].filter((c) => presentes.has(c))).add(cle);
        setLues(apres);
        ecrireLues(userId, apres);
    };

    if (!sources.length) return null;
    const total = (data?.items.filter((n) => !lues.has(n.cle)).length ?? 0) + (data?.horsListe ?? 0);
    const ouvrir = (lien: string, cle?: string) => {
        if (cle) marquerLue(cle);
        setOuvert(false);
        navigate(lien);
    };

    return (
        <div ref={zone} className="relative">
            <button
                ref={bouton}
                type="button"
                onClick={() => setOuvert((o) => !o)}
                aria-haspopup="dialog"
                aria-expanded={ouvert}
                aria-label={total ? `Notifications : ${total} non lue${total > 1 ? "s" : ""}` : "Notifications : rien de non lu"}
                className="relative flex size-11 items-center justify-center rounded-lg text-muted hover:bg-slate-100 hover:text-ink"
            >
                <Bell className="size-5" aria-hidden />
                {total > 0 && (
                    <span className="absolute right-1.5 top-1.5 flex min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold leading-[18px] text-white" aria-hidden>
                        {total > 99 ? "99+" : total}
                    </span>
                )}
            </button>

            {ouvert && (
                <div role="dialog" aria-label="Nouvelles demandes" className="animate-pop absolute right-0 top-full z-[80] mt-2 w-[min(92vw,380px)] rounded-xl border border-line bg-white shadow-xl">
                    <div className="flex items-center justify-between border-b border-line px-4 py-3">
                        <p className="text-sm font-semibold text-ink">Nouvelles demandes</p>
                    </div>
                    {!data?.items.length ? (
                        <p className="px-4 py-8 text-center text-sm text-muted">Aucune nouvelle demande pour le moment.</p>
                    ) : (
                        <ul className="max-h-[60vh] divide-y divide-line overflow-y-auto">
                            {data.items.map((n) => {
                                const lue = lues.has(n.cle);
                                return (
                                    <li key={n.cle}>
                                        <button
                                            type="button"
                                            onClick={() => ouvrir(n.lien, n.cle)}
                                            className={cn("flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-slate-50 focus:bg-slate-50 focus:outline-none", !lue && "bg-brand-50/40")}
                                        >
                                            <span className={cn("mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full", lue ? "bg-slate-100 text-muted" : "bg-brand-50 text-brand-600")}>
                                                <n.icone className="size-4" aria-hidden />
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <span className="block text-xs font-medium text-muted">{n.type}</span>
                                                <span className={cn("block truncate text-sm text-ink", lue ? "font-normal" : "font-semibold")}>{n.titre}</span>
                                                <span className="block truncate text-xs text-muted">{n.detail}</span>
                                            </span>
                                            <span className="flex shrink-0 flex-col items-end gap-1.5">
                                                <span className="text-xs text-muted">{relativeTime(n.date)}</span>
                                                {!lue && <span className="size-2 rounded-full bg-brand-600" aria-label="Non lue" />}
                                            </span>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                    <div className="border-t border-line p-2">
                        <button type="button" onClick={() => ouvrir("/formulaire")} className={cn("w-full rounded-lg px-3 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50")}>
                            Voir toutes les demandes
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
