import { useState } from "react";
import { ExternalLink, Eye, EyeOff, Pencil, Plus } from "lucide-react";
import { peutModifier } from "@/constants";
import { useAuth } from "@/context/AuthContext";
import { useAction, useListe } from "@/hooks/useApi";
import { useFormulaire } from "@/hooks/useFormulaire";
import { useReferentiels } from "@/hooks/useReferentiels";
import { fileUrl } from "@/lib/api";
import { toInputDate } from "@/lib/format";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Alert, EmptyState, OrgLogo, Skeleton } from "@/components/ui/Feedback";
import { Checkbox, Input, SearchInput, Select, Textarea } from "@/components/ui/Field";
import { FileDropzone } from "@/components/ui/FileDropzone";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { Barre, EffacerFiltres, Erreur, FIL_CAPH, Grille, Page, ValeurHistorique, versChaine } from "@/components/shared";
import type { Partenaire } from "@/types";

const VISIBILITE = [{ value: "true", label: "Affichés sur le site" }, { value: "false", label: "Masqués" }];

export default function PartenairesPage() {
    const { user } = useAuth();
    const gestion = peutModifier(user, "partenaires");
    const [q, setQ] = useState("");
    const [typeId, setTypeId] = useState("");
    const [visible, setVisible] = useState("");
    const [page, setPage] = useState(1);
    const [edition, setEdition] = useState<Partenaire | "nouveau" | null>(null);
    const dq = q; // délai de saisie géré par SearchInput
    const refs = useReferentiels();
    const { data, isLoading, error, refetch } = useListe<Partenaire>("/admin/partners", { q: dq, typeId, visibleAccueil: visible, page, limit: 24 });
    const action = useAction(["/admin/partners"]);

    return (
        <Page titre="Partenaires" fil={[FIL_CAPH, { label: "Partenaires" }]} actions={gestion && <Button icon={<Plus className="size-4" />} onClick={() => setEdition("nouveau")}>Ajouter un partenaire</Button>}>
            <Card padded={false}>
                <Barre>
                    <SearchInput value={q} onChange={(v) => (setQ(v), setPage(1))} className="sm:w-72" label="Rechercher un partenaire" />
                    <Select label="Type" options={refs.pourFiltre("TYPE_PARTENAIRE")} placeholder="Tous" value={typeId} onChange={(e) => (setTypeId(e.target.value), setPage(1))} className="sm:w-60" />
                    <Select label="Visibilité" options={VISIBILITE} placeholder="Tous" value={visible} onChange={(e) => (setVisible(e.target.value), setPage(1))} className="sm:w-52" />
                    <EffacerFiltres actif={!!(q || typeId || visible)} onClick={() => { setQ(""); setTypeId(""); setVisible(""); setPage(1); }} />
                </Barre>
                {error ? (
                    <Erreur erreur={error} onRetry={refetch} />
                ) : isLoading && !data ? (
                    <div className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-36" />)}</div>
                ) : !data?.items.length ? (
                    <EmptyState title="Aucun partenaire" />
                ) : (
                    <ul className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
                        {data.items.map((p) => (
                            <li key={p.id} className="card flex flex-col p-4">
                                <div className="flex items-start gap-3">
                                    <OrgLogo sigle={p.sigle ?? p.nom} src={p.logoUrl ? fileUrl(p.logoUrl) : null} size="lg" />
                                    <div className="min-w-0 flex-1">
                                        <p className="font-semibold leading-snug">{p.nom}{p.sigle && <span className="text-muted"> ({p.sigle})</span>}</p>
                                        <p className="text-sm text-muted">{[p.type?.libelle, p.pays].filter(Boolean).join(" · ")}</p>
                                    </div>
                                </div>
                                <div className="mt-3 flex flex-wrap gap-2">
                                    <Badge tone={p.visibleAccueil ? "green" : "neutral"} dot>{p.visibleAccueil ? "Affiché sur le site" : "Masqué"}</Badge>
                                    {p._count.projets > 0 && <Badge tone="blue">{p._count.projets} projet{p._count.projets > 1 ? "s" : ""}</Badge>}
                                </div>
                                <div className="mt-auto flex flex-wrap gap-2 pt-4">
                                    {gestion && <Button size="sm" variant="secondary" icon={<Pencil className="size-4" />} onClick={() => setEdition(p)}>Modifier</Button>}
                                    {gestion && (
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            icon={p.visibleAccueil ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                                            loading={action.isPending && action.variables?.path === `/admin/partners/${p.id}`}
                                            onClick={() => action.mutate({ method: "patch", path: `/admin/partners/${p.id}`, data: { visibleAccueil: !p.visibleAccueil }, succes: p.visibleAccueil ? "Partenaire masqué sur le site" : "Partenaire affiché sur le site" })}
                                        >
                                            {p.visibleAccueil ? "Masquer" : "Afficher"}
                                        </Button>
                                    )}
                                    {p.siteWeb && <a href={p.siteWeb} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1 text-sm text-brand-600 underline">Site <ExternalLink className="size-3.5" aria-hidden /><span className="sr-only">(nouvel onglet)</span></a>}
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
                <Pagination meta={data?.meta} onPage={setPage} />
            </Card>
            {edition && <FormulairePartenaire p={edition === "nouveau" ? null : edition} onClose={() => setEdition(null)} />}
        </Page>
    );
}

function FormulairePartenaire({ p, onClose }: { p: Partenaire | null; onClose: () => void }) {
    const refs = useReferentiels();
    const action = useAction(["/admin/partners"]);
    const f = useFormulaire({
        nom: p?.nom ?? "", sigle: p?.sigle ?? "", typeId: versChaine(p?.typeId), pays: p?.pays ?? "Côte d'Ivoire", logoUrl: p?.logoUrl ?? "",
        siteWeb: p?.siteWeb ?? "", description: p?.description ?? "", dateDebut: toInputDate(p?.dateDebut), dateFin: toInputDate(p?.dateFin), visibleAccueil: p?.visibleAccueil ?? true,
    });
    const v = f.valeurs;
    const enregistrer = async () => {
        const ok = await f.soumettre(
            () => {
                const corps = { ...v, typeId: v.typeId ? Number(v.typeId) : null, logoUrl: v.logoUrl || null, siteWeb: v.siteWeb || null, dateDebut: v.dateDebut || null, dateFin: v.dateFin || null };
                return p
                    ? action.mutateAsync({ method: "patch", path: `/admin/partners/${p.id}`, data: corps, succes: "Partenaire enregistré", silencieux: true })
                    : action.mutateAsync({ method: "post", path: "/admin/partners", data: corps, succes: "Partenaire ajouté", silencieux: true });
            },
            () => ({
                nom: v.nom.trim().length < 2 ? "Le nom est obligatoire." : "",
                typeId: !v.typeId ? "Choisissez le type de partenaire." : "",
                description: !v.description.trim() ? "La description est obligatoire." : "",
                dateDebut: !v.dateDebut ? "La date de début est obligatoire." : "",
                dateFin: v.dateDebut && v.dateFin && v.dateFin < v.dateDebut ? "La date de fin ne peut pas être antérieure à la date de début." : "",
            }),
        );
        if (ok) onClose();
    };
    return (
        <Modal open onClose={onClose} size="lg" title={p ? "Modifier le partenaire" : "Ajouter un partenaire"} footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button onClick={enregistrer} loading={action.isPending}>Enregistrer</Button></>}>
            <div className="space-y-4">
                {f.erreurGlobale && <Alert kind="error">{f.erreurGlobale}</Alert>}
                <Grille cols={3}>
                    <Input label="Nom" required value={v.nom} onChange={(e) => f.set("nom", e.target.value)} error={f.erreurs.nom} data-autofocus />
                    <Input label="Sigle" value={v.sigle} onChange={(e) => f.set("sigle", e.target.value)} />
                    <div className="space-y-1.5">
                        <Select label="Type" required options={refs.pourSaisie("TYPE_PARTENAIRE", p?.typeId ?? undefined)} placeholder="Choisir…" value={v.typeId} onChange={(e) => f.set("typeId", e.target.value)} error={f.erreurs.typeId} />
                        <ValeurHistorique visible={!!p && p.typeId != null && String(p.typeId) === v.typeId && refs.estInactif("TYPE_PARTENAIRE", p.typeId)} libelle={p?.type?.libelle ?? ""} />
                    </div>
                </Grille>
                <Grille cols={3}>
                    <Input label="Date de début" required type="date" value={v.dateDebut} onChange={(e) => f.set("dateDebut", e.target.value)} error={f.erreurs.dateDebut} />
                    <Input label="Date de fin" type="date" value={v.dateFin} min={v.dateDebut || undefined} onChange={(e) => f.set("dateFin", e.target.value)} error={f.erreurs.dateFin} />
                    <Input label="Pays" value={v.pays} onChange={(e) => f.set("pays", e.target.value)} />
                </Grille>
                <Input label="Site internet" type="url" placeholder="https://…" value={v.siteWeb} onChange={(e) => f.set("siteWeb", e.target.value)} error={f.erreurs.siteWeb} />
                <div className="space-y-2">
                    <p className="text-[13px] font-semibold">Logo</p>
                    {v.logoUrl ? (
                        <div className="flex items-center gap-3">
                            <img src={fileUrl(v.logoUrl)} alt={`Logo ${v.nom}`} className="h-16 w-28 rounded border border-line bg-white object-contain p-1" />
                            <Button variant="ghost" size="sm" onClick={() => f.set("logoUrl", "")}>Retirer</Button>
                        </div>
                    ) : (
                        <FileDropzone compact accept="image/png,image/jpeg,image/webp" hint="PNG de préférence, fond transparent" onUploaded={(x) => f.set("logoUrl", x.url)} />
                    )}
                </div>
                <Textarea label="Description" required rows={3} value={v.description} onChange={(e) => f.set("description", e.target.value)} error={f.erreurs.description} />
                <Checkbox label="Afficher le logo dans « Nos partenaires » sur le site" checked={v.visibleAccueil} onChange={(c) => f.set("visibleAccueil", c)} />
            </div>
        </Modal>
    );
}
