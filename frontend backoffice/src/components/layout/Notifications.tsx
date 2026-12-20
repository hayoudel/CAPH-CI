import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, Building2, CalendarCheck, CheckCheck, Handshake, UserPlus } from "lucide-react";
import { cn } from "@/lib/cn";
import { relativeTime } from "@/lib/format";
import type { NotificationsState } from "./AdminLayout";

const ICONES = { user: UserPlus, handshake: Handshake, calendar: CalendarCheck, oph: Building2 } as const;

export function Notifications({ state }: { state: NotificationsState }) {
    const { items, nonLues, peutVoirNotifs, estLue, marquerLue, toutMarquerLu } = state;
    const navigate = useNavigate();
    const [ouvert, setOuvert] = useState(false);
    const zone = useRef<HTMLDivElement>(null);
    const bouton = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!ouvert) return;
        const dehors = (e: MouseEvent) => { if (!zone.current?.contains(e.target as Node)) setOuvert(false); };
        const touche = (e: KeyboardEvent) => { if (e.key === "Escape") { setOuvert(false); bouton.current?.focus(); } };
        document.addEventListener("mousedown", dehors);
        document.addEventListener("keydown", touche);
        return () => { document.removeEventListener("mousedown", dehors); document.removeEventListener("keydown", touche); };
    }, [ouvert]);

    if (!peutVoirNotifs) return null;

    const ouvrir = (lien: string, cle?: string) => { if (cle) marquerLue(cle); setOuvert(false); navigate(lien); };

    return (
        <div ref={zone} className="relative">
            <button ref={bouton} type="button" onClick={() => setOuvert((o) => !o)} aria-haspopup="dialog" aria-expanded={ouvert}
                aria-label={nonLues ? `Notifications : ${nonLues} non lue${nonLues > 1 ? "s" : ""}` : "Notifications : rien de non lu"}
                className="relative flex size-11 items-center justify-center rounded-lg text-muted hover:bg-slate-100 hover:text-ink">
                <Bell className="size-5" aria-hidden />
                {nonLues > 0 && <span className="absolute right-1.5 top-1.5 flex min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold leading-[18px] text-white" aria-hidden>{nonLues > 99 ? "99+" : nonLues}</span>}
            </button>

            {ouvert && (
                <div role="dialog" aria-label="Notifications" className="animate-pop absolute right-0 top-full z-[80] mt-2 w-[min(92vw,380px)] rounded-xl border border-line bg-white shadow-xl">
                    <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
                        <p className="text-sm font-semibold text-ink">Notifications</p>
                        {nonLues > 0 && (
                            <button type="button" onClick={toutMarquerLu} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-50">
                                <CheckCheck className="size-3.5" aria-hidden /> Tout marquer comme lu
                            </button>
                        )}
                    </div>

                    {!items.length ? (
                        <p className="px-4 py-8 text-center text-sm text-muted">Aucune nouvelle notification pour le moment.</p>
                    ) : (
                        <ul className="max-h-[60vh] divide-y divide-line overflow-y-auto">
                            {items.map((n) => {
                                const lue = estLue(n); const Icone = ICONES[n.icone];
                                return (
                                    <li key={n.cle}>
                                        <button type="button" onClick={() => ouvrir(n.lien, n.cle)} className={cn("flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-slate-50 focus:bg-slate-50 focus:outline-none", !lue && "bg-brand-50/40")}>
                                            <span className={cn("mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full", lue ? "bg-slate-100 text-muted" : "bg-brand-50 text-brand-600")}><Icone className="size-4" aria-hidden /></span>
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
                        <button type="button" onClick={() => ouvrir("/formulaire")} className="w-full rounded-lg px-3 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50">Voir les demandes</button>
                    </div>
                </div>
            )}
        </div>
    );
}