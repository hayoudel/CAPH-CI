import { forwardRef, useEffect, useId, useRef, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Option } from "@/constants";
import { Chip } from "./Badge";
import { DELAI_RECHERCHE } from "@/hooks/useDebounce";

const inputBase =
    "w-full rounded-lg border bg-white px-3 text-sm text-ink placeholder:text-slate-400 transition-colors focus:border-brand-500 focus:outline-none focus:ring-3 focus:ring-brand-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-muted";
const inputState = (error?: string) => (error ? "border-red-400 focus:border-red-500 focus:ring-red-100" : "border-slate-300 hover:border-slate-400");

type FieldProps = { label?: string; error?: string; help?: string; required?: boolean; id?: string; children: ReactNode; className?: string; labelAction?: ReactNode };

export function Field({ label, error, help, required, id, children, className, labelAction }: FieldProps) {
    return (
        <div className={cn("flex flex-col gap-1.5", className)}>
            {label && (
                <div className="flex items-center justify-between gap-2">
                    <label htmlFor={id} className="text-[13px] font-semibold text-ink">
                        {label}
                        {required && (
                            <span className="ml-0.5 text-red-600" aria-hidden>
                                *
                            </span>
                        )}
                    </label>
                    {labelAction}
                </div>
            )}
            {children}
            {error ? (
                <p id={id ? `${id}-error` : undefined} className="text-[13px] font-medium text-red-600" role="alert">
                    {error}
                </p>
            ) : (
                help && (
                    <p id={id ? `${id}-help` : undefined} className="text-[13px] text-muted">
                        {help}
                    </p>
                )
            )}
        </div>
    );
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string; help?: string; leftIcon?: ReactNode; rightSlot?: ReactNode; labelAction?: ReactNode };

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ label, error, help, leftIcon, rightSlot, className, id, required, labelAction, ...rest }, ref) {
    const autoId = useId();
    const fid = id ?? autoId;
    return (
        <Field label={label} error={error} help={help} required={required} id={fid} className={className} labelAction={labelAction}>
            <div className="relative">
                {leftIcon && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 [&>svg]:size-4">{leftIcon}</span>}
                <input
                    ref={ref}
                    id={fid}
                    required={required}
                    aria-invalid={!!error}
                    aria-describedby={error ? `${fid}-error` : help ? `${fid}-help` : undefined}
                    className={cn(inputBase, inputState(error), "h-10", leftIcon && "pl-9", rightSlot && "pr-10")}
                    {...rest}
                />
                {rightSlot && <span className="absolute right-1.5 top-1/2 -translate-y-1/2">{rightSlot}</span>}
            </div>
        </Field>
    );
});

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; error?: string; help?: string; showCount?: boolean };
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea({ label, error, help, className, id, required, showCount, maxLength, ...rest }, ref) {
    const autoId = useId();
    const fid = id ?? autoId;
    const len = String(rest.value ?? "").length;
    return (
        <Field
            label={label}
            error={error}
            help={help}
            required={required}
            id={fid}
            className={className}
            labelAction={showCount && maxLength ? <span className={cn("text-xs tabular-nums", len > maxLength * 0.9 ? "text-accent-700" : "text-muted")}>{len} / {maxLength}</span> : undefined}
        >
            <textarea ref={ref} id={fid} required={required} maxLength={maxLength} aria-invalid={!!error} className={cn(inputBase, inputState(error), "min-h-[88px] py-2.5 leading-relaxed")} {...rest} />
        </Field>
    );
});

/** `searchable` : liste déroulante avec un champ de recherche (longues listes, ex. régions). Même valeur et même onChange. */
type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & { label?: string; error?: string; help?: string; options: Option[]; placeholder?: string; searchable?: boolean; aucunResultat?: string };
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select({ label, error, help, options, placeholder, className, id, required, searchable, aucunResultat, ...rest }, ref) {
    const autoId = useId();
    const fid = id ?? autoId;
    if (searchable) return <SelectRecherche id={fid} label={label} error={error} help={help} options={options} placeholder={placeholder} className={className} required={required} value={String(rest.value ?? "")} disabled={rest.disabled} onChange={rest.onChange} aucunResultat={aucunResultat} />;
    return (
        <Field label={label} error={error} help={help} required={required} id={fid} className={className}>
            <div className="relative">
                <select ref={ref} id={fid} required={required} aria-invalid={!!error} className={cn(inputBase, inputState(error), "h-10 appearance-none pr-9")} {...rest}>
                    {placeholder !== undefined && <option value="">{placeholder}</option>}
                    {options.map((o) => (
                        <option key={o.value} value={o.value}>
                            {o.label}
                        </option>
                    ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" aria-hidden />
            </div>
        </Field>
    );
});

const sansAccents = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Liste déroulante à choix unique avec recherche (utilisée par <Select searchable>). */
function SelectRecherche({ id, label, error, help, options, placeholder, className, required, value, disabled, onChange, aucunResultat = "Aucun résultat pour" }: {
    id: string; label?: string; error?: string; help?: string; options: Option[]; placeholder?: string; className?: string; required?: boolean; value: string; disabled?: boolean;
    onChange?: SelectHTMLAttributes<HTMLSelectElement>["onChange"]; aucunResultat?: string;
}) {
    const [open, setOpen] = useState(false);
    const [q, setQ] = useState("");
    const [actif, setActif] = useState(0);
    const ref = useRef<HTMLDivElement>(null);
    const bouton = useRef<HTMLButtonElement>(null);
    const listeId = `${id}-liste`;
    useEffect(() => {
        if (!open) return;
        const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
        document.addEventListener("mousedown", close);
        return () => document.removeEventListener("mousedown", close);
    }, [open]);

    // Option vide (« Toutes », « Choisir… ») en tête, puis les options filtrées par nom (sans tenir compte des accents)
    const toutes: Option[] = placeholder !== undefined ? [{ value: "", label: placeholder }, ...options] : options;
    const filtrees = q.trim() ? options.filter((o) => sansAccents(o.label).includes(sansAccents(q.trim()))) : toutes;
    const choisie = options.find((o) => o.value === value);

    const ouvrir = () => { if (disabled) return; setQ(""); setActif(Math.max(0, toutes.findIndex((o) => o.value === value))); setOpen(true); };
    const choisir = (v: string) => {
        onChange?.({ target: { value: v }, currentTarget: { value: v } } as React.ChangeEvent<HTMLSelectElement>);
        setOpen(false);
        bouton.current?.focus();
    };
    const clavier = (e: React.KeyboardEvent) => {
        if (e.key === "ArrowDown") { e.preventDefault(); setActif((i) => Math.min(filtrees.length - 1, i + 1)); }
        else if (e.key === "ArrowUp") { e.preventDefault(); setActif((i) => Math.max(0, i - 1)); }
        else if (e.key === "Enter") { e.preventDefault(); if (filtrees[actif]) choisir(filtrees[actif].value); }
        else if (e.key === "Escape") { e.stopPropagation(); setOpen(false); bouton.current?.focus(); }
    };

    return (
        <Field label={label} error={error} help={help} required={required} id={id} className={className}>
            <div ref={ref} className="relative">
                <button
                    ref={bouton}
                    id={id}
                    type="button"
                    disabled={disabled}
                    aria-haspopup="listbox"
                    aria-expanded={open}
                    aria-invalid={!!error}
                    onClick={() => (open ? setOpen(false) : ouvrir())}
                    onKeyDown={(e) => { if (!open && (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ")) { e.preventDefault(); ouvrir(); } }}
                    className={cn(inputBase, inputState(error), "flex h-10 items-center pr-9 text-left")}
                >
                    <span className={cn("truncate", !choisie && "text-slate-400")}>{choisie?.label ?? placeholder ?? "Choisir…"}</span>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" aria-hidden />
                </button>
                {open && (
                    <div className="animate-pop absolute z-50 mt-1 w-full min-w-56 rounded-lg border border-line bg-white p-1 shadow-xl">
                        <div className="relative mb-1">
                            <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
                            <input
                                autoFocus
                                value={q}
                                onChange={(e) => (setQ(e.target.value), setActif(0))}
                                onKeyDown={clavier}
                                placeholder="Rechercher…"
                                aria-label={`Rechercher ${label ? `une option de « ${label} »` : "une option"}`}
                                aria-controls={listeId}
                                aria-activedescendant={filtrees[actif] ? `${listeId}-${actif}` : undefined}
                                className="h-9 w-full rounded-md border border-line pl-8 pr-2 text-sm focus:border-brand-500 focus:outline-none"
                            />
                        </div>
                        <ul id={listeId} role="listbox" aria-label={label} className="max-h-60 overflow-y-auto">
                            {filtrees.map((o, i) => (
                                <li
                                    key={o.value || "__vide"}
                                    id={`${listeId}-${i}`}
                                    role="option"
                                    aria-selected={o.value === value}
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => choisir(o.value)}
                                    onMouseEnter={() => setActif(i)}
                                    className={cn("flex cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-2 text-sm", i === actif && "bg-slate-100", !o.value && "text-muted")}
                                >
                                    <span>{o.label}</span>
                                    {o.value === value && <Check className="size-4 text-brand-700" aria-hidden />}
                                </li>
                            ))}
                            {!filtrees.length && <li className="px-3 py-2 text-sm text-muted">{aucunResultat} « {q.trim()} ».</li>}
                        </ul>
                    </div>
                )}
            </div>
        </Field>
    );
}

export function Checkbox({ label, checked, onChange, description, disabled, id }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void; description?: string; disabled?: boolean; id?: string }) {
    const autoId = useId();
    const fid = id ?? autoId;
    return (
        <label htmlFor={fid} className={cn("flex cursor-pointer items-start gap-2.5", disabled && "cursor-not-allowed opacity-60")}>
            <input id={fid} type="checkbox" className="peer sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
            <span
                className={cn(
                    "mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded border transition-colors peer-focus-visible:ring-3 peer-focus-visible:ring-brand-200",
                    checked ? "border-brand-700 bg-brand-700 text-white" : "border-slate-400 bg-white",
                )}
                aria-hidden
            >
                {checked && <Check className="size-3.5" strokeWidth={3} />}
            </span>
            <span className="text-sm">
                <span className="font-medium text-ink">{label}</span>
                {description && <span className="block text-[13px] text-muted">{description}</span>}
            </span>
        </label>
    );
}

export function RadioGroup({ label, options, value, onChange, name, error, inline }: { label?: string; options: (Option & { description?: string })[]; value?: string; onChange: (v: string) => void; name: string; error?: string; inline?: boolean }) {
    return (
        <fieldset>
            {label && <legend className="mb-2 text-[13px] font-semibold text-ink">{label}</legend>}
            <div className={cn("flex gap-2", inline ? "flex-wrap" : "flex-col")}>
                {options.map((o) => (
                    <label key={o.value} className={cn("flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2.5 transition-colors", value === o.value ? "border-brand-500 bg-brand-50/60" : "border-line hover:border-slate-300")}>
                        <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="mt-1 size-4 accent-brand-700" />
                        <span className="text-sm">
                            <span className="font-medium">{o.label}</span>
                            {o.description && <span className="block text-[13px] text-muted">{o.description}</span>}
                        </span>
                    </label>
                ))}
            </div>
            {error && <p className="mt-1.5 text-[13px] font-medium text-red-600">{error}</p>}
        </fieldset>
    );
}

export function Switch({ checked, onChange, label, description, disabled }: { checked: boolean; onChange: (v: boolean) => void; label?: string; description?: string; disabled?: boolean }) {
    const id = useId();
    return (
        <div className="flex items-start justify-between gap-4">
            {label && (
                <label htmlFor={id} className="cursor-pointer text-sm">
                    <span className="font-semibold text-ink">{label}</span>
                    {description && <span className="block text-[13px] text-muted">{description}</span>}
                </label>
            )}
            <button
                id={id}
                type="button"
                role="switch"
                aria-checked={checked}
                aria-label={label ? undefined : "Activer"}
                disabled={disabled}
                onClick={() => onChange(!checked)}
                className={cn("relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50", checked ? "bg-brand-700" : "bg-slate-300")}
            >
                <span className={cn("inline-block size-5 rounded-full bg-white shadow transition-transform", checked ? "translate-x-[22px]" : "translate-x-0.5")} />
            </button>
        </div>
    );
}

// Sélecteur multiple avec recherche
export function MultiSelect({ label, options, value, onChange, placeholder = "Sélectionner…", error, help, required }: { label?: string; options: Option[]; value: string[]; onChange: (v: string[]) => void; placeholder?: string; error?: string; help?: string; required?: boolean }) {
    const [open, setOpen] = useState(false);
    const [q, setQ] = useState("");
    const ref = useRef<HTMLDivElement>(null);
    const id = useId();
    useEffect(() => {
        const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
        document.addEventListener("mousedown", close);
        return () => document.removeEventListener("mousedown", close);
    }, []);
    const toggle = (v: string) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
    const filtered = options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase()));
    return (
        <Field label={label} error={error} help={help} required={required} id={id}>
            <div ref={ref} className="relative" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
                <button
                    id={id}
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={open}
                    onClick={() => setOpen((o) => !o)}
                    className={cn(inputBase, inputState(error), "flex min-h-10 flex-wrap items-center gap-1 py-1.5 pr-9 text-left")}
                >
                    {value.length === 0 && <span className="text-slate-400">{placeholder}</span>}
                    {value.map((v) => (
                        <Chip key={v}>{options.find((o) => o.value === v)?.label ?? v}</Chip>
                    ))}
                    <ChevronDown className="absolute right-3 top-3 size-4 text-slate-500" aria-hidden />
                </button>
                {open && (
                    <div className="animate-pop absolute z-40 mt-1 w-full rounded-lg border border-line bg-white p-1 shadow-xl">
                        {options.length > 6 && (
                            <div className="relative mb-1">
                                <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
                                <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher…" aria-label="Rechercher une option" className="h-9 w-full rounded-md border border-line pl-8 pr-2 text-sm focus:border-brand-500 focus:outline-none" />
                            </div>
                        )}
                        <ul role="listbox" aria-multiselectable="true" className="max-h-60 overflow-y-auto">
                            {filtered.map((o) => {
                                const sel = value.includes(o.value);
                                return (
                                    <li key={o.value}>
                                        <button type="button" role="option" aria-selected={sel} onClick={() => toggle(o.value)} className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm hover:bg-slate-100 focus:bg-slate-100 focus:outline-none">
                                            <span className={cn("flex size-4 items-center justify-center rounded border", sel ? "border-brand-700 bg-brand-700 text-white" : "border-slate-400")}>{sel && <Check className="size-3" strokeWidth={3} />}</span>
                                            {o.label}
                                        </button>
                                    </li>
                                );
                            })}
                            {!filtered.length && <li className="px-3 py-2 text-sm text-muted">Aucune option</li>}
                        </ul>
                    </div>
                )}
            </div>
        </Field>
    );
}

// Saisie libre de plusieurs valeurs (tags, participants, objectifs…)
export function TagInput({ label, value, onChange, placeholder = "Saisir puis Entrée", error, help, suggestions }: { label?: string; value: string[]; onChange: (v: string[]) => void; placeholder?: string; error?: string; help?: string; suggestions?: string[] }) {
    const [draft, setDraft] = useState("");
    const id = useId();
    const add = (v: string) => {
        const t = v.trim();
        if (t && !value.includes(t)) onChange([...value, t]);
        setDraft("");
    };
    return (
        <Field label={label} error={error} help={help ?? "Appuyez sur Entrée pour ajouter"} id={id}>
            <div className={cn(inputBase, inputState(error), "flex min-h-10 flex-wrap items-center gap-1 py-1.5 focus-within:border-brand-500 focus-within:ring-3 focus-within:ring-brand-100")}>
                {value.map((v) => (
                    <Chip key={v} onRemove={() => onChange(value.filter((x) => x !== v))}>
                        {v}
                    </Chip>
                ))}
                <input
                    id={id}
                    list={suggestions ? `${id}-list` : undefined}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === ",") {
                            e.preventDefault();
                            add(draft);
                        } else if (e.key === "Backspace" && !draft && value.length) onChange(value.slice(0, -1));
                    }}
                    onBlur={() => draft && add(draft)}
                    placeholder={value.length ? "" : placeholder}
                    className="min-w-[120px] flex-1 bg-transparent py-0.5 text-sm outline-none"
                />
                {suggestions && (
                    <datalist id={`${id}-list`}>
                        {suggestions.map((s) => (
                            <option key={s} value={s} />
                        ))}
                    </datalist>
                )}
            </div>
        </Field>
    );
}

/**
 * Barre de recherche. La valeur n'est transmise à `onChange` que 5 s après la dernière frappe
 * (chaque frappe relance le délai) : pas de requête à chaque lettre.
 * Entrée lance la recherche tout de suite ; la croix vide le champ et relance immédiatement.
 * Si `value` est changée de l'extérieur (ex. « Effacer le filtre »), le champ se met à jour.
 */
export function SearchInput({ value, onChange, placeholder = "Rechercher…", className, label = "Rechercher", delai = DELAI_RECHERCHE }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string; label?: string; delai?: number }) {
    const [texte, setTexte] = useState(value);
    const transmis = useRef(value);
    const rappel = useRef(onChange);
    rappel.current = onChange;

    // Valeur modifiée de l'extérieur : on l'affiche sans la renvoyer
    useEffect(() => {
        if (value !== transmis.current) {
            transmis.current = value;
            setTexte(value);
        }
    }, [value]);

    const transmettre = (v: string) => {
        if (v === transmis.current) return;
        transmis.current = v;
        rappel.current(v);
    };

    // Délai après la dernière frappe ; le minuteur précédent est annulé à chaque frappe et au démontage
    useEffect(() => {
        if (texte === transmis.current) return;
        const t = setTimeout(() => transmettre(texte), delai);
        return () => clearTimeout(t);
    }, [texte, delai]);

    return (
        <div className={cn("relative", className)}>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
            <input
                type="search"
                value={texte}
                onChange={(e) => setTexte(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === "Enter") {
                        e.preventDefault();
                        transmettre(texte);
                    }
                }}
                placeholder={placeholder}
                aria-label={label}
                title="La recherche se lance 5 secondes après la saisie, ou tout de suite avec Entrée"
                className={cn(inputBase, "h-10 border-slate-300 pl-9 pr-8 [&::-webkit-search-cancel-button]:hidden")}
            />
            {texte && (
                <button type="button" onClick={() => (setTexte(""), transmettre(""))} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-ink" aria-label="Effacer la recherche">
                    <X className="size-3.5" />
                </button>
            )}
        </div>
    );
}
