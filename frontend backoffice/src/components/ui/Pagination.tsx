import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import type { ListMeta } from "@/types";

export function Pagination({ meta, onPage, onLimit }: { meta?: ListMeta; onPage: (p: number) => void; onLimit?: (l: number) => void }) {
    if (!meta) return null;
    const { page, totalPages, total, limit } = meta;
    const from = total === 0 ? 0 : (page - 1) * limit + 1;
    const to = Math.min(page * limit, total);
    const pages: (number | "…")[] = [];
    for (let p = 1; p <= totalPages; p++) {
        if (p === 1 || p === totalPages || Math.abs(p - page) <= 1) pages.push(p);
        else if (pages[pages.length - 1] !== "…") pages.push("…");
    }
    return (
        <div className="flex flex-col items-center justify-between gap-3 border-t border-line px-4 py-3 text-sm sm:flex-row">
            <div className="flex items-center gap-3 text-muted">
                <span>
                    <span className="font-semibold text-ink tabular-nums">{from}–{to}</span> sur <span className="font-semibold text-ink tabular-nums">{total}</span>
                </span>
                {onLimit && (
                    <label className="flex items-center gap-1.5">
                        <span className="sr-only sm:not-sr-only">Lignes</span>
                        <select value={limit} onChange={(e) => onLimit(Number(e.target.value))} className="h-8 rounded-md border border-line bg-white px-2 text-sm">
                            {[10, 20, 50, 100].map((n) => (
                                <option key={n} value={n}>
                                    {n}
                                </option>
                            ))}
                        </select>
                    </label>
                )}
            </div>
            <nav aria-label="Pagination" className="flex items-center gap-1">
                <button onClick={() => onPage(page - 1)} disabled={page <= 1} className="flex size-8 items-center justify-center rounded-md text-muted hover:bg-slate-100 disabled:opacity-40" aria-label="Page précédente">
                    <ChevronLeft className="size-4" />
                </button>
                {pages.map((p, i) =>
                    p === "…" ? (
                        <span key={i} className="px-1 text-muted">
                            …
                        </span>
                    ) : (
                        <button key={i} onClick={() => onPage(p)} aria-current={p === page ? "page" : undefined} className={cn("h-8 min-w-8 rounded-md px-2 font-semibold tabular-nums", p === page ? "bg-brand-700 text-white" : "text-ink hover:bg-slate-100")}>
                            {p}
                        </button>
                    ),
                )}
                <button onClick={() => onPage(page + 1)} disabled={page >= totalPages} className="flex size-8 items-center justify-center rounded-md text-muted hover:bg-slate-100 disabled:opacity-40" aria-label="Page suivante">
                    <ChevronRight className="size-4" />
                </button>
            </nav>
        </div>
    );
}
