import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export type TabItem = { id: string; label: string; count?: number; icon?: ReactNode };

export function Tabs({ tabs, value, onChange, className }: { tabs: TabItem[]; value: string; onChange: (id: string) => void; className?: string }) {
    const refs = useRef<(HTMLButtonElement | null)[]>([]);
    const onKey = (e: React.KeyboardEvent, i: number) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const next = (i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
        onChange(tabs[next].id);
        refs.current[next]?.focus();
    };
    return (
        <div role="tablist" className={cn("-mb-px flex gap-1 overflow-x-auto border-b border-line", className)}>
            {tabs.map((t, i) => {
                const active = t.id === value;
                return (
                    <button
                        key={t.id}
                        ref={(el) => {
                            refs.current[i] = el;
                        }}
                        role="tab"
                        aria-selected={active}
                        tabIndex={active ? 0 : -1}
                        onClick={() => onChange(t.id)}
                        onKeyDown={(e) => onKey(e, i)}
                        className={cn(
                            "flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors",
                            active ? "border-accent-500 text-brand-800" : "border-transparent text-muted hover:text-ink",
                        )}
                    >
                        {t.icon}
                        {t.label}
                        {t.count !== undefined && <span className={cn("rounded-full px-1.5 text-xs tabular-nums", active ? "bg-brand-50 text-brand-700" : "bg-slate-100")}>{t.count}</span>}
                    </button>
                );
            })}
        </div>
    );
}

// Sélecteur segmenté (vue tableau / cartes, mois / semaine / liste)
export function Segmented<T extends string>({ options, value, onChange, label }: { options: { value: T; label: string; icon?: ReactNode }[]; value: T; onChange: (v: T) => void; label: string }) {
    return (
        <div role="group" aria-label={label} className="inline-flex rounded-lg border border-line bg-white p-0.5">
            {options.map((o) => (
                <button
                    key={o.value}
                    type="button"
                    aria-pressed={o.value === value}
                    onClick={() => onChange(o.value)}
                    className={cn("flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-semibold transition-colors", o.value === value ? "bg-brand-700 text-white" : "text-muted hover:text-ink")}
                >
                    {o.icon}
                    <span className={cn(o.icon && "max-sm:sr-only")}>{o.label}</span>
                </button>
            ))}
        </div>
    );
}

/** Barre d'onglets « pilule » (fond gris, onglet actif blanc) — passe à la ligne sur petit écran. */
export function TabBar({ tabs, value, onChange, label }: { tabs: TabItem[]; value: string; onChange: (id: string) => void; label?: string }) {
    const refs = useRef<(HTMLButtonElement | null)[]>([]);
    const onKey = (e: React.KeyboardEvent, i: number) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const next = (i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
        onChange(tabs[next].id);
        refs.current[next]?.focus();
    };
    return (
        <div role="tablist" aria-label={label} className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
            {tabs.map((t, i) => {
                const active = t.id === value;
                return (
                    <button
                        key={t.id}
                        ref={(el) => {
                            refs.current[i] = el;
                        }}
                        role="tab"
                        type="button"
                        aria-selected={active}
                        tabIndex={active ? 0 : -1}
                        onClick={() => onChange(t.id)}
                        onKeyDown={(e) => onKey(e, i)}
                        className={cn(
                            "rounded-lg px-4 py-2 text-sm font-medium transition-colors",
                            active ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800",
                        )}
                    >
                        {t.label}
                    </button>
                );
            })}
        </div>
    );
}
