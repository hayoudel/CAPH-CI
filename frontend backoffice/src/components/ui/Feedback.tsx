import { useState, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, Loader2, SearchX, XCircle } from "lucide-react";
import { cn } from "@/lib/cn";
import { initials } from "@/lib/format";

export function Spinner({ className, label = "Chargement" }: { className?: string; label?: string }) {
    return <Loader2 className={cn("size-5 animate-spin text-brand-600", className)} aria-label={label} role="status" />;
}

export function Skeleton({ className }: { className?: string }) {
    return <div className={cn("animate-pulse rounded-md bg-slate-200/70", className)} aria-hidden />;
}

export function TableSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
    return (
        <div className="divide-y divide-line" aria-busy="true" aria-label="Chargement des données">
            {Array.from({ length: rows }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 px-4 py-4">
                    <Skeleton className="size-4" />
                    {Array.from({ length: cols }).map((__, j) => (
                        <Skeleton key={j} className={cn("h-4", j === 0 ? "w-1/3" : "w-1/6")} />
                    ))}
                </div>
            ))}
        </div>
    );
}

export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description?: string; action?: ReactNode }) {
    return (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">{icon ?? <SearchX className="size-6" aria-hidden />}</div>
            <h3 className="text-base font-semibold">{title}</h3>
            {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}

const ALERT = {
    info: { icon: Info, cls: "bg-brand-50 border-brand-100 text-brand-800" },
    success: { icon: CheckCircle2, cls: "bg-emerald-50 border-emerald-100 text-emerald-800" },
    warning: { icon: AlertTriangle, cls: "bg-accent-50 border-accent-100 text-accent-700" },
    error: { icon: XCircle, cls: "bg-red-50 border-red-100 text-red-800" },
};
export function Alert({ kind = "info", title, children, className }: { kind?: keyof typeof ALERT; title?: string; children?: ReactNode; className?: string }) {
    const { icon: Icon, cls } = ALERT[kind];
    return (
        <div role={kind === "error" ? "alert" : undefined} className={cn("flex gap-3 rounded-lg border p-3.5 text-sm", cls, className)}>
            <Icon className="mt-0.5 size-4.5 shrink-0" aria-hidden />
            <div>
                {title && <p className="font-semibold">{title}</p>}
                {children && <div className={cn(title && "mt-0.5", "opacity-90")}>{children}</div>}
            </div>
        </div>
    );
}

export function ProgressBar({ value, tone = "brand", size = "md", label }: { value: number; tone?: "brand" | "accent" | "green" | "red"; size?: "sm" | "md"; label?: string }) {
    const v = Math.max(0, Math.min(100, value));
    const color = { brand: "bg-brand-600", accent: "bg-accent-500", green: "bg-emerald-600", red: "bg-red-500" }[tone];
    return (
        <div className={cn("w-full overflow-hidden rounded-full bg-slate-100", size === "sm" ? "h-1.5" : "h-2")} role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
            <div className={cn("h-full rounded-full transition-[width] duration-500", color)} style={{ width: `${v}%` }} />
        </div>
    );
}

export function Tooltip({ content, children }: { content: string; children: ReactNode }) {
    const [open, setOpen] = useState(false);
    return (
        <span className="relative inline-flex" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}>
            {children}
            {open && (
                <span role="tooltip" className="animate-fade pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-brand-900 px-2 py-1 text-xs font-medium text-white shadow-lg">
                    {content}
                </span>
            )}
        </span>
    );
}

const AVATAR_COLORS = ["bg-brand-100 text-brand-800", "bg-accent-100 text-accent-700", "bg-emerald-100 text-emerald-800", "bg-violet-100 text-violet-800", "bg-sky-100 text-sky-800", "bg-rose-100 text-rose-800"];
export function Avatar({ name, src, size = "md" }: { name: string; src?: string | null; size?: "sm" | "md" | "lg" }) {
    const sz = { sm: "size-7 text-[11px]", md: "size-9 text-xs", lg: "size-14 text-base" }[size];
    const color = AVATAR_COLORS[(name.charCodeAt(0) + name.length) % AVATAR_COLORS.length];
    if (src) return <img src={src} alt="" className={cn("shrink-0 rounded-full object-cover", sz)} />;
    return (
        <span className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-bold", sz, color)} aria-hidden>
            {initials(name)}
        </span>
    );
}

// Monogramme d'organisation quand aucun logo n'est disponible
export function OrgLogo({ sigle, src, size = "md" }: { sigle: string; src?: string | null; size?: "sm" | "md" | "lg" }) {
    const sz = { sm: "size-8 text-[10px]", md: "size-10 text-[11px]", lg: "size-16 text-sm" }[size];
    if (src) return <img src={src} alt={`Logo ${sigle}`} className={cn("shrink-0 rounded-lg border border-line object-contain", sz)} />;
    return (
        <span className={cn("inline-flex shrink-0 items-center justify-center rounded-lg bg-brand-700 font-bold tracking-tight text-white", sz)} aria-hidden>
            {sigle.slice(0, 5)}
        </span>
    );
}
