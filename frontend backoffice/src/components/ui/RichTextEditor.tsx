import { useEffect, useRef } from "react";
import { Bold, Heading2, Italic, Link2, List, ListOrdered, Quote, Underline } from "lucide-react";
import { cn } from "@/lib/cn";
import { Field } from "./Field";

// Éditeur de contenu riche léger (contentEditable) — sortie HTML
export function RichTextEditor({ label, value, onChange, error, required, compact }: { label?: string; value: string; onChange: (html: string) => void; error?: string; required?: boolean; compact?: boolean }) {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (ref.current && ref.current.innerHTML !== value) ref.current.innerHTML = value || "";
    }, [value]);

    const exec = (cmd: string, arg?: string) => {
        ref.current?.focus();
        document.execCommand(cmd, false, arg);
        onChange(ref.current?.innerHTML ?? "");
    };

    const tools = [
        { icon: Bold, label: "Gras", run: () => exec("bold") },
        { icon: Italic, label: "Italique", run: () => exec("italic") },
        { icon: Underline, label: "Souligné", run: () => exec("underline") },
        { icon: Heading2, label: "Intertitre", run: () => exec("formatBlock", "h2") },
        { icon: List, label: "Liste à puces", run: () => exec("insertUnorderedList") },
        { icon: ListOrdered, label: "Liste numérotée", run: () => exec("insertOrderedList") },
        { icon: Quote, label: "Citation", run: () => exec("formatBlock", "blockquote") },
        {
            icon: Link2,
            label: "Insérer un lien",
            run: () => {
                const url = window.prompt("Adresse du lien (https://…)");
                if (url) exec("createLink", url);
            },
        },
    ];

    return (
        <Field label={label} error={error} required={required}>
            <div className={cn("overflow-hidden rounded-lg border bg-white focus-within:border-brand-500 focus-within:ring-3 focus-within:ring-brand-100", error ? "border-red-400" : "border-slate-300")}>
                <div role="toolbar" aria-label="Mise en forme" className="flex flex-wrap gap-0.5 border-b border-line bg-slate-50 p-1">
                    {tools.map((t) => (
                        <button key={t.label} type="button" onMouseDown={(e) => e.preventDefault()} onClick={t.run} title={t.label} aria-label={t.label} className="rounded-md p-1.5 text-slate-600 hover:bg-white hover:text-ink">
                            <t.icon className="size-4" />
                        </button>
                    ))}
                </div>
                <div
                    ref={ref}
                    contentEditable
                    role="textbox"
                    aria-multiline="true"
                    aria-label={label ?? "Contenu"}
                    onInput={(e) => onChange((e.target as HTMLDivElement).innerHTML)}
                    className={`prose-content ${compact ? "min-h-[110px]" : "min-h-[220px]"} px-3.5 py-3 text-sm leading-relaxed outline-none [&_blockquote]:border-l-4 [&_blockquote]:border-accent-400 [&_blockquote]:pl-3 [&_blockquote]:italic`}
                />
            </div>
        </Field>
    );
}
