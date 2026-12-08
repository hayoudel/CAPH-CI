import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/cn";
import { Skeleton } from "./Feedback";

export function Card({ children, className, padded = true }: { children: ReactNode; className?: string; padded?: boolean }) {
    return <div className={cn("card", padded && "p-5", className)}>{children}</div>;
}

export function CardHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
    return (
        <div className="mb-4 flex items-start justify-between gap-3">
            <div>
                <h2 className="text-[15px] font-semibold">{title}</h2>
                {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
            </div>
            {action}
        </div>
    );
}

/** En-tête de carte avec séparateur (cartes de formulaire). */
export function CardHeaderBar({ title, icon }: { title: string; icon?: ReactNode }) {
    return (
        <div className="flex items-center gap-2 border-b border-slate-100 px-6 py-4">
            {icon}
            <h2 className="font-display text-sm font-semibold text-slate-800">{title}</h2>
        </div>
    );
}

export function CardBody({ children, className }: { children: ReactNode; className?: string }) {
    return <div className={cn("space-y-4 px-6 py-4", className)}>{children}</div>;
}

export function StatCard({
    label,
    value,
    icon: Icon,
    hint,
    trend,
    tone = "brand",
    loading,
    onClick,
}: {
    label: string;
    value: ReactNode;
    icon?: LucideIcon;
    hint?: string;
    trend?: { value: string; up: boolean };
    tone?: "brand" | "accent" | "green" | "red" | "violet" | "sky";
    loading?: boolean;
    onClick?: () => void;
}) {
    const toneCls = {
        brand: "bg-brand-50 text-brand-700",
        accent: "bg-accent-50 text-accent-700",
        green: "bg-emerald-50 text-emerald-700",
        red: "bg-red-50 text-red-700",
        violet: "bg-violet-50 text-violet-700",
        sky: "bg-sky-50 text-sky-700",
    }[tone];
    const Comp = onClick ? "button" : "div";
    return (
        <Comp onClick={onClick} className={cn("card flex items-start gap-4 p-4 text-left", onClick && "transition-colors hover:border-brand-200")}>
            {Icon && (
                <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg", toneCls)}>
                    <Icon className="size-5" aria-hidden />
                </span>
            )}
            <div className="min-w-0">
                <p className="text-[13px] font-medium text-muted">{label}</p>
                {loading ? <Skeleton className="mt-1.5 h-7 w-16" /> : <p className="mt-0.5 text-2xl font-bold tabular-nums text-ink">{value}</p>}
                {(hint || trend) && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                        {trend && (
                            <span className={cn("inline-flex items-center gap-0.5 font-semibold", trend.up ? "text-emerald-700" : "text-red-600")}>
                                {trend.up ? <TrendingUp className="size-3.5" aria-hidden /> : <TrendingDown className="size-3.5" aria-hidden />}
                                {trend.value}
                            </span>
                        )}
                        {hint}
                    </p>
                )}
            </div>
        </Comp>
    );
}

export function PageHeader({ title, description, actions, children }: { title: string; description?: string; actions?: ReactNode; children?: ReactNode }) {
    return (
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
                {children}
                <h1 className="text-[26px] font-bold leading-tight">{title}</h1>
                {description && <p className="mt-1 max-w-2xl text-[15px] text-muted">{description}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
    );
}

export function InfoRow({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="grid grid-cols-[minmax(120px,38%)_1fr] gap-3 py-2.5 text-sm">
            <dt className="text-muted">{label}</dt>
            <dd className="min-w-0 break-words font-medium text-ink">{children ?? "—"}</dd>
        </div>
    );
}
