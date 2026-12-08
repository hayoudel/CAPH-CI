import { useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Award, BarChart3, Building2, Calendar, GraduationCap, HandHeart, Handshake, Heart, MapPin, Pencil, Plus, Trash2, Users, type LucideIcon } from "lucide-react";
import { peutModifier } from "@/constants";
import { useAuth } from "@/context/AuthContext";
import { useAction, useDonnee } from "@/hooks/useApi";
import { useFormulaire } from "@/hooks/useFormulaire";
import { cn } from "@/lib/cn";
import { formatDate, formatNumber } from "@/lib/format";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Alert, EmptyState, Spinner } from "@/components/ui/Feedback";
import { Checkbox, Input, Select, Textarea } from "@/components/ui/Field";
import { Modal, useConfirm } from "@/components/ui/Modal";
import { Erreur, FIL_CAPH, Grille, Page } from "@/components/shared";
import type { Indicateur } from "@/types";

const ICONES: Record<string, LucideIcon> = {
    users: Users, "map-pin": MapPin, "building-2": Building2, calendar: Calendar, "graduation-cap": GraduationCap,
    handshake: Handshake, heart: Heart, "hand-heart": HandHeart, award: Award, "bar-chart": BarChart3,
};
const LIBELLES_ICONES: Record<string, string> = {
    users: "Personnes", "map-pin": "Lieu", "building-2": "Organisation", calendar: "Date", "graduation-cap": "Formation",
    handshake: "Partenariat", heart: "Solidarité", "hand-heart": "Soutien", award: "Distinction", "bar-chart": "Statistique",
};
// Couleurs contrastées sur fond clair (texte des chiffres)
const COULEURS = [
    { value: "#163370", label: "Bleu marine" }, { value: "#B45309", label: "Ambre" }, { value: "#047857", label: "Vert" },
    { value: "#6D28D9", label: "Violet" }, { value: "#BE123C", label: "Rouge" }, { value: "#0369A1", label: "Bleu ciel" },
];

const valeurAffichee = (k: Pick<Indicateur, "valeur" | "prefixe" | "unite">) => `${k.prefixe ?? ""}${formatNumber(k.valeur)}${k.unite ? ` ${k.unite}` : ""}`;

function CarteKpi({ k, children }: { k: Pick<Indicateur, "libelle" | "valeur" | "prefixe" | "unite" | "icone" | "couleur" | "description">; children?: React.ReactNode }) {
    const Icone = ICONES[k.icone ?? ""] ?? BarChart3;
    const couleur = k.couleur ?? "#163370";
    return (
        <div className="card flex h-full flex-col p-4">
            <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg" style={{ backgroundColor: `${couleur}14`, color: couleur }}><Icone className="size-5" aria-hidden /></span>
                <div className="min-w-0 flex-1">
                    <p className="font-display text-2xl font-bold tabular-nums" style={{ color: couleur }}>{valeurAffichee(k)}</p>
                    <p className="text-sm font-medium">{k.libelle || "Libellé"}</p>
                    {k.description && <p className="mt-1 text-[13px] text-muted">{k.description}</p>}
                </div>
            </div>
            {children}
        </div>
    );
}

export default function IndicateursPage() {
    const { user } = useAuth();
    const gestion = peutModifier(user, "indicateurs");
    const { data, isLoading, error, refetch } = useDonnee<Indicateur[]>("/admin/indicators");
    const [edition, setEdition] = useState<Indicateur | "nouveau" | null>(null);
    const [choix, setChoix] = useState("");
    const action = useAction(["/admin/indicators"]);
    const { confirm, dialog } = useConfirm();
    const selection = data?.find((k) => String(k.id) === choix) ?? data?.find((k) => k.historique.length > 1) ?? data?.[0];
    const publics = data?.filter((k) => k.public) ?? [];

    if (error) return <Erreur erreur={error} onRetry={refetch} />;
    return (
        <Page titre="Chiffres clés & Impact" fil={[FIL_CAPH, { label: "Chiffres clés & Impact" }]} actions={gestion && <Button icon={<Plus className="size-4" />} onClick={() => setEdition("nouveau")}>Ajouter un KPI</Button>}>
            {isLoading ? (
                <div className="flex justify-center py-20"><Spinner /></div>
            ) : !data?.length ? (
                <EmptyState title="Aucun KPI" />
            ) : (
                <>
                    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        {data.map((k) => (
                            <li key={k.id}>
                                <CarteKpi k={k}>
                                    <div className="mt-3 flex items-center gap-2 border-t border-line pt-3">
                                        <Badge tone={k.public ? "green" : "neutral"}>{k.public ? "Publié sur le site" : "Interne"}</Badge>
                                        {gestion && (
                                            <span className="ml-auto flex">
                                                <IconButton size="sm" label={`Modifier ${k.libelle}`} onClick={() => setEdition(k)}><Pencil className="size-4" /></IconButton>
                                                <IconButton size="sm" label={`Supprimer ${k.libelle}`} onClick={() => confirm({ title: "Supprimer le KPI", message: <>« {k.libelle} » et son historique seront supprimés.</>, danger: true, confirmLabel: "Supprimer", onConfirm: () => action.mutateAsync({ method: "delete", path: `/admin/indicators/${k.id}`, succes: "KPI supprimé" }) })}><Trash2 className="size-4" /></IconButton>
                                            </span>
                                        )}
                                    </div>
                                </CarteKpi>
                            </li>
                        ))}
                    </ul>

                    <div className="mt-8 grid gap-6 xl:grid-cols-5">
                        <Card className="xl:col-span-3">
                            <CardHeader
                                title="Évolution d'un indicateur"
                                description="Un seul KPI à la fois : les valeurs d'unités différentes ne sont jamais mélangées."
                                action={<Select aria-label="Indicateur affiché" options={data.map((k) => ({ value: String(k.id), label: k.libelle }))} value={String(selection?.id ?? "")} onChange={(e) => setChoix(e.target.value)} className="w-56" />}
                            />
                            {selection && selection.historique.length > 1 ? (
                                <>
                                    <div className="h-64" aria-hidden>
                                        <ResponsiveContainer>
                                            <LineChart data={selection.historique.map((h) => ({ periode: h.periode, valeur: h.valeur }))} margin={{ left: 0, right: 12 }}>
                                                <CartesianGrid vertical={false} stroke="#e3e7ee" />
                                                <XAxis dataKey="periode" tick={{ fontSize: 12 }} />
                                                <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => formatNumber(v)} width={70} />
                                                <Tooltip formatter={(v) => [`${formatNumber(Number(v))}${selection.unite ? ` ${selection.unite}` : ""}`, selection.libelle]} />
                                                <Line type="monotone" dataKey="valeur" stroke={selection.couleur ?? "#163370"} strokeWidth={2.5} dot={{ r: 4 }} />
                                            </LineChart>
                                        </ResponsiveContainer>
                                    </div>
                                    <table className="sr-only">
                                        <caption>Évolution : {selection.libelle}</caption>
                                        <tbody>{selection.historique.map((h) => <tr key={h.id}><th>{h.periode}</th><td>{h.valeur}</td></tr>)}</tbody>
                                    </table>
                                </>
                            ) : (
                                <EmptyState title="Pas encore d'historique" description="L'évolution apparaît dès que la valeur du KPI a été mise à jour au moins une fois." />
                            )}
                            {selection && selection.historique.length > 0 && (
                                <details className="mt-3 text-sm">
                                    <summary className="cursor-pointer font-medium text-brand-700">Historique des valeurs ({selection.historique.length})</summary>
                                    <ul className="mt-2 divide-y divide-line">
                                        {[...selection.historique].reverse().map((h) => <li key={h.id} className="flex justify-between py-1.5"><span>{h.periode}{h.source && <span className="text-muted"> · {h.source}</span>}</span><span className="tabular-nums">{formatNumber(h.valeur)} <span className="text-xs text-muted">({formatDate(h.createdAt)})</span></span></li>)}
                                    </ul>
                                </details>
                            )}
                        </Card>
                        <Card className="xl:col-span-2">
                            <CardHeader title="Aperçu sur le site public" description="Section « La CAPH-CI en chiffres » de la page d'accueil." />
                            {publics.length ? (
                                <div className="rounded-xl bg-brand-900 p-5 text-white">
                                    <ul className="grid grid-cols-2 gap-5">
                                        {publics.map((k) => <li key={k.id}><p className="font-display text-2xl font-extrabold text-accent-400">{valeurAffichee(k)}</p><p className="text-sm text-brand-100">{k.libelle}</p></li>)}
                                    </ul>
                                </div>
                            ) : (
                                <p className="text-sm text-muted">Aucun KPI publié.</p>
                            )}
                        </Card>
                    </div>
                </>
            )}
            {edition && <FormulaireKpi k={edition === "nouveau" ? null : edition} existants={data ?? []} onClose={() => setEdition(null)} />}
            {dialog}
        </Page>
    );
}

function FormulaireKpi({ k, existants, onClose }: { k: Indicateur | null; existants: Indicateur[]; onClose: () => void }) {
    const action = useAction(["/admin/indicators"]);
    const f = useFormulaire({
        libelle: k?.libelle ?? "", valeur: k ? String(k.valeur) : "", prefixe: k?.prefixe ?? "", unite: k?.unite ?? "", description: k?.description ?? "",
        icone: k?.icone ?? "bar-chart", couleur: k?.couleur ?? "#163370", public: k?.public ?? true, periode: String(new Date().getFullYear()), source: "",
    });
    const v = f.valeurs;
    const valeur = Number(v.valeur.replace(",", "."));
    const doublon = useMemo(() => existants.some((x) => x.id !== k?.id && x.libelle.trim().toLowerCase() === v.libelle.trim().toLowerCase()), [existants, k, v.libelle]);
    const valeurChange = k && v.valeur !== "" && valeur !== k.valeur;

    const enregistrer = async () => {
        const ok = await f.soumettre(
            () => {
                const corps = { ...v, libelle: v.libelle.trim(), valeur, periode: v.periode || undefined, source: v.source || undefined };
                return k
                    ? action.mutateAsync({ method: "patch", path: `/admin/indicators/${k.id}`, data: corps, succes: "KPI enregistré", silencieux: true })
                    : action.mutateAsync({ method: "post", path: "/admin/indicators", data: corps, succes: "KPI ajouté", silencieux: true });
            },
            () => ({
                libelle: !v.libelle.trim() ? "Le libellé est obligatoire." : doublon ? "Un KPI porte déjà ce libellé." : "",
                valeur: v.valeur === "" || Number.isNaN(valeur) ? "La valeur est obligatoire et doit être un nombre." : "",
            }),
        );
        if (ok) onClose();
    };

    return (
        <Modal open onClose={onClose} size="lg" title={k ? "Modifier le KPI" : "Ajouter un KPI"} footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button onClick={enregistrer} loading={action.isPending}>Enregistrer</Button></>}>
            <div className="grid gap-6 md:grid-cols-[1fr_260px]">
                <div className="space-y-4">
                    {f.erreurGlobale && <Alert kind="error">{f.erreurGlobale}</Alert>}
                    <Input label="Libellé" required value={v.libelle} onChange={(e) => f.set("libelle", e.target.value)} error={f.erreurs.libelle || (doublon ? "Un KPI porte déjà ce libellé." : undefined)} data-autofocus />
                    <Grille cols={3}>
                        <Input label="Préfixe" value={v.prefixe} onChange={(e) => f.set("prefixe", e.target.value)} placeholder="+" maxLength={5} />
                        <Input label="Valeur" required inputMode="decimal" value={v.valeur} onChange={(e) => f.set("valeur", e.target.value)} error={f.erreurs.valeur} />
                        <Input label="Unité" value={v.unite} onChange={(e) => f.set("unite", e.target.value)} placeholder="personnes" maxLength={30} />
                    </Grille>
                    {(!k || valeurChange) && (
                        <Grille>
                            <Input label="Période de la valeur" value={v.periode} onChange={(e) => f.set("periode", e.target.value)} help="Ex. 2026, T1 2026" />
                            <Input label="Source" value={v.source} onChange={(e) => f.set("source", e.target.value)} placeholder="Rapport annuel…" />
                        </Grille>
                    )}
                    <Textarea label="Description" rows={2} maxLength={300} value={v.description} onChange={(e) => f.set("description", e.target.value)} />
                    <Grille>
                        <Select label="Icône" options={Object.keys(ICONES).map((i) => ({ value: i, label: LIBELLES_ICONES[i] }))} value={v.icone} onChange={(e) => f.set("icone", e.target.value)} />
                        <fieldset>
                            <legend className="mb-1.5 text-[13px] font-semibold">Couleur</legend>
                            <div className="flex flex-wrap gap-2">
                                {COULEURS.map((c) => (
                                    <label key={c.value} className={cn("cursor-pointer rounded-full p-0.5 ring-2", v.couleur === c.value ? "ring-brand-500" : "ring-transparent")}>
                                        <input type="radio" name="couleur" value={c.value} checked={v.couleur === c.value} onChange={() => f.set("couleur", c.value)} className="sr-only" />
                                        <span className="block size-7 rounded-full" style={{ backgroundColor: c.value }} />
                                        <span className="sr-only">{c.label}</span>
                                    </label>
                                ))}
                            </div>
                        </fieldset>
                    </Grille>
                    <Checkbox label="Publier sur le site" description="Affiché dans « La CAPH-CI en chiffres »." checked={v.public} onChange={(c) => f.set("public", c)} />
                </div>
                <div>
                    <p className="mb-2 text-[13px] font-semibold">Aperçu</p>
                    <CarteKpi k={{ ...v, valeur: Number.isNaN(valeur) ? 0 : valeur }} />
                    {valeurChange && <p className="mt-2 text-[13px] text-muted">La nouvelle valeur sera ajoutée à l'historique ({formatNumber(k!.valeur)} → {formatNumber(valeur)}).</p>}
                </div>
            </div>
        </Modal>
    );
}
