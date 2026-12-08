import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { labelOf, toneOf, type Option, type Tone } from "@/constants";

const TONES: Record<Tone, string> = {
    neutral: "bg-slate-100 text-slate-700 ring-slate-200",
    blue: "bg-brand-50 text-brand-700 ring-brand-100",
    sky: "bg-sky-50 text-sky-800 ring-sky-100",
    green: "bg-emerald-50 text-emerald-800 ring-emerald-100",
    amber: "bg-accent-50 text-accent-700 ring-accent-100",
    red: "bg-red-50 text-red-700 ring-red-100",
    violet: "bg-violet-50 text-violet-700 ring-violet-100",
};
const DOTS: Record<Tone, string> = {
    neutral: "bg-slate-400",
    blue: "bg-brand-500",
    sky: "bg-sky-500",
    green: "bg-emerald-500",
    amber: "bg-accent-500",
    red: "bg-red-500",
    violet: "bg-violet-500",
};

export function Badge({ tone = "neutral", children, dot = false, className }: { tone?: Tone; children: ReactNode; dot?: boolean; className?: string }) {
    return (
        <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset", TONES[tone], className)}>
            {dot && <span className={cn("size-1.5 rounded-full", DOTS[tone])} aria-hidden />}
            {children}
        </span>
    );
}

// Badge piloté par une liste d'options (statuts, priorités…)
export function StatusBadge({ options, value, dot = true }: { options: Option[]; value?: string | null; dot?: boolean }) {
    if (!value) return <span className="text-muted">—</span>;
    return (
        <Badge tone={toneOf(options, value)} dot={dot}>
            {labelOf(options, value)}
        </Badge>
    );
}

export function Chip({ children, onRemove }: { children: ReactNode; onRemove?: () => void }) {
    return (
        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
            {children}
            {onRemove && (
                <button type="button" onClick={onRemove} className="-mr-0.5 rounded px-0.5 text-slate-500 hover:bg-slate-200 hover:text-ink" aria-label={`Retirer ${String(children)}`}>
                    ×
                </button>
            )}
        </span>
    );
}
