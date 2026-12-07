import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

export function Breadcrumb({ items, separator = "chevron" }: { items: { label: string; to?: string }[]; separator?: "chevron" | "slash" }) {
    return (
        <nav aria-label="Fil d'Ariane" className="mb-2">
            <ol className="flex flex-wrap items-center gap-1 text-[13px] text-muted">
                {items.map((it, i) => (
                    <li key={i} className="flex items-center gap-1">
                        {i > 0 && (separator === "slash" ? <span aria-hidden className="text-slate-300">/</span> : <ChevronRight className="size-3.5" aria-hidden />)}
                        {it.to ? (
                            <Link to={it.to} className="hover:text-brand-700 hover:underline">
                                {it.label}
                            </Link>
                        ) : (
                            <span aria-current="page" className="font-medium text-ink">
                                {it.label}
                            </span>
                        )}
                    </li>
                ))}
            </ol>
        </nav>
    );
}
