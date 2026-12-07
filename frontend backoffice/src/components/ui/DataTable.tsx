import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Check, Minus } from "lucide-react";
import { cn } from "@/lib/cn";
import { TableSkeleton } from "./Feedback";

export type Column<T> = {
    key: string;
    header: string;
    render: (row: T) => ReactNode;
    sortable?: boolean;
    className?: string;
    hideOnMobile?: boolean;
    align?: "left" | "right" | "center";
};

type Props<T extends { id: number }> = {
    columns: Column<T>[];
    rows: T[];
    loading?: boolean;
    sort?: { key: string; dir: "asc" | "desc" };
    onSort?: (key: string) => void;
    selected?: number[];
    onSelect?: (ids: number[]) => void;
    onRowClick?: (row: T) => void;
    rowActions?: (row: T) => ReactNode;
    empty?: ReactNode;
    mobileCard?: (row: T) => ReactNode;
    caption: string;
};

function Box({ state, onClick, label }: { state: "on" | "off" | "mixed"; onClick: () => void; label: string }) {
    return (
        <button
            type="button"
            role="checkbox"
            aria-checked={state === "mixed" ? "mixed" : state === "on"}
            aria-label={label}
            onClick={(e) => {
                e.stopPropagation();
                onClick();
            }}
            className={cn("flex size-[18px] items-center justify-center rounded border transition-colors", state !== "off" ? "border-brand-700 bg-brand-700 text-white" : "border-slate-400 bg-white hover:border-brand-500")}
        >
            {state === "on" && <Check className="size-3.5" strokeWidth={3} />}
            {state === "mixed" && <Minus className="size-3.5" strokeWidth={3} />}
        </button>
    );
}

// Tableau de données : tri, sélection, actions de ligne ; bascule en cartes sur mobile
export function DataTable<T extends { id: number }>({ columns, rows, loading, sort, onSort, selected, onSelect, onRowClick, rowActions, empty, mobileCard, caption }: Props<T>) {
    const selectable = !!onSelect;
    const allIds = rows.map((r) => r.id);
    const allState = !selected?.length ? "off" : allIds.every((id) => selected.includes(id)) ? "on" : "mixed";
    const toggle = (id: number) => onSelect?.(selected!.includes(id) ? selected!.filter((x) => x !== id) : [...selected!, id]);

    if (loading && !rows.length) return <TableSkeleton cols={Math.min(columns.length, 5)} />;
    if (!rows.length) return <>{empty}</>;

    return (
        <>
            {/* Mobile : cartes */}
            {mobileCard && (
                <ul className={cn("divide-y divide-line md:hidden", loading && "opacity-60")}>
                    {rows.map((r) => (
                        <li key={r.id} className="flex items-start gap-3 px-4 py-3.5">
                            {selectable && (
                                <div className="pt-0.5">
                                    <Box state={selected!.includes(r.id) ? "on" : "off"} onClick={() => toggle(r.id)} label="Sélectionner la ligne" />
                                </div>
                            )}
                            <button type="button" className="min-w-0 flex-1 text-left" onClick={() => onRowClick?.(r)}>
                                {mobileCard(r)}
                            </button>
                            {rowActions && <div onClick={(e) => e.stopPropagation()}>{rowActions(r)}</div>}
                        </li>
                    ))}
                </ul>
            )}
            {/* Bureau : tableau avec défilement horizontal si nécessaire */}
            <div className={cn("overflow-x-auto", mobileCard && "max-md:hidden", loading && "opacity-60 transition-opacity")}>
                <table className="w-full min-w-[720px] border-collapse text-sm">
                    <caption className="sr-only">{caption}</caption>
                    <thead>
                        <tr className="border-b border-line bg-slate-50/80 text-left">
                            {selectable && (
                                <th scope="col" className="w-10 py-2.5 pl-4">
                                    <Box state={allState} onClick={() => onSelect!(allState === "on" ? [] : allIds)} label="Tout sélectionner" />
                                </th>
                            )}
                            {columns.map((c) => {
                                const active = sort?.key === c.key;
                                return (
                                    <th key={c.key} scope="col" aria-sort={active ? (sort!.dir === "asc" ? "ascending" : "descending") : undefined} className={cn("whitespace-nowrap px-4 py-2.5 text-[13px] font-semibold text-muted", c.align === "right" && "text-right", c.className)}>
                                        {c.sortable && onSort ? (
                                            <button type="button" onClick={() => onSort(c.key)} className={cn("inline-flex items-center gap-1 rounded hover:text-ink", active && "text-ink")}>
                                                {c.header}
                                                {active ? sort!.dir === "asc" ? <ArrowUp className="size-3.5" aria-hidden /> : <ArrowDown className="size-3.5" aria-hidden /> : <ArrowUpDown className="size-3.5 opacity-40" aria-hidden />}
                                            </button>
                                        ) : (
                                            c.header
                                        )}
                                    </th>
                                );
                            })}
                            {rowActions && (
                                <th scope="col" className="w-12 px-2">
                                    <span className="sr-only">Actions</span>
                                </th>
                            )}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                        {rows.map((r) => {
                            const isSel = selected?.includes(r.id);
                            return (
                                <tr
                                    key={r.id}
                                    onClick={() => onRowClick?.(r)}
                                    tabIndex={onRowClick ? 0 : undefined}
                                    onKeyDown={onRowClick ? (e) => {
                                        if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
                                            e.preventDefault();
                                            onRowClick(r);
                                        }
                                    } : undefined}
                                    className={cn("group transition-colors focus-visible:bg-brand-50", onRowClick && "cursor-pointer", isSel ? "bg-brand-50/70" : "hover:bg-slate-50")}
                                >
                                    {selectable && (
                                        <td className="py-3 pl-4">
                                            <Box state={isSel ? "on" : "off"} onClick={() => toggle(r.id)} label="Sélectionner la ligne" />
                                        </td>
                                    )}
                                    {columns.map((c) => (
                                        <td key={c.key} className={cn("px-4 py-3 align-middle", c.align === "right" && "text-right", c.className)}>
                                            {c.render(r)}
                                        </td>
                                    ))}
                                    {rowActions && (
                                        <td className="px-2 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                                            {rowActions(r)}
                                        </td>
                                    )}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </>
    );
}
