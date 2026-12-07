import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/cn";

export type MenuItem = { label: string; icon?: ReactNode; onClick: () => void; danger?: boolean; disabled?: boolean; hidden?: boolean } | "separator";

// Menu contextuel accessible (clavier : flèches, Échap)
export function Menu({ items, trigger, label = "Actions", align = "right" }: { items: MenuItem[]; trigger?: ReactNode; label?: string; align?: "left" | "right" }) {
    const [open, setOpen] = useState(false);
    const [pos, setPos] = useState({ top: 0, left: 0 });
    const btnRef = useRef<HTMLButtonElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const visible = items.filter((i) => i === "separator" || !i.hidden);

    const place = () => {
        const r = btnRef.current!.getBoundingClientRect();
        const width = 220;
        const left = align === "right" ? Math.max(8, r.right - width) : Math.min(r.left, window.innerWidth - width - 8);
        const estimated = visible.length * 38 + 12;
        const top = r.bottom + estimated > window.innerHeight - 8 ? Math.max(8, r.top - estimated - 4) : r.bottom + 4;
        setPos({ top, left });
    };

    useEffect(() => {
        if (!open) return;
        const close = (e: MouseEvent) => {
            if (!menuRef.current?.contains(e.target as Node) && !btnRef.current?.contains(e.target as Node)) setOpen(false);
        };
        const onScroll = () => setOpen(false);
        document.addEventListener("mousedown", close);
        window.addEventListener("scroll", onScroll, true);
        menuRef.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
        return () => {
            document.removeEventListener("mousedown", close);
            window.removeEventListener("scroll", onScroll, true);
        };
    }, [open]);

    const onKeyDown = (e: React.KeyboardEvent) => {
        const btns = [...(menuRef.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? [])];
        const idx = btns.indexOf(document.activeElement as HTMLButtonElement);
        if (e.key === "Escape") {
            setOpen(false);
            btnRef.current?.focus();
        } else if (e.key === "ArrowDown") {
            e.preventDefault();
            btns[(idx + 1) % btns.length]?.focus();
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            btns[(idx - 1 + btns.length) % btns.length]?.focus();
        } else if (e.key === "Tab") setOpen(false);
    };

    return (
        <>
            <button
                ref={btnRef}
                type="button"
                aria-haspopup="menu"
                aria-expanded={open}
                aria-label={trigger ? undefined : label}
                onClick={(e) => {
                    e.stopPropagation();
                    place();
                    setOpen((o) => !o);
                }}
                className={cn(!trigger && "inline-flex size-8 items-center justify-center rounded-lg text-muted hover:bg-slate-100 hover:text-ink")}
            >
                {trigger ?? <MoreHorizontal className="size-4.5" aria-hidden />}
            </button>
            {open &&
                createPortal(
                    <div ref={menuRef} role="menu" onKeyDown={onKeyDown} style={{ top: pos.top, left: pos.left }} className="animate-pop fixed z-[80] w-[220px] rounded-lg border border-line bg-white p-1 shadow-xl">
                        {visible.map((item, i) =>
                            item === "separator" ? (
                                <div key={i} className="my-1 h-px bg-line" role="separator" />
                            ) : (
                                <button
                                    key={i}
                                    role="menuitem"
                                    disabled={item.disabled}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setOpen(false);
                                        item.onClick();
                                    }}
                                    className={cn(
                                        "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm font-medium outline-none disabled:opacity-45",
                                        item.danger ? "text-red-700 hover:bg-red-50 focus:bg-red-50" : "text-ink hover:bg-slate-100 focus:bg-slate-100",
                                    )}
                                >
                                    <span className="[&>svg]:size-4 [&>svg]:shrink-0" aria-hidden>
                                        {item.icon}
                                    </span>
                                    {item.label}
                                </button>
                            ),
                        )}
                    </div>,
                    document.body,
                )}
        </>
    );
}
