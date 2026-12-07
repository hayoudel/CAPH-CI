import { useState } from "react";
import { Mail, Pencil, Phone, Plus } from "lucide-react";
import { peutModifier, STATUTS } from "@/constants";
import { useAuth } from "@/context/AuthContext";
import { useAction, useDonnee, useListe } from "@/hooks/useApi";
import { useDebounce } from "@/hooks/useDebounce";
import { useFormulaire } from "@/hooks/useFormulaire";
import { useReferentiels } from "@/hooks/useReferentiels";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, InfoRow } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { Alert, EmptyState, Spinner } from "@/components/ui/Feedback";
import { Input, SearchInput, Select, Textarea } from "@/components/ui/Field";
import { Drawer, Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { Barre, Erreur, FIL_CAPH, Grille, Page, versChaine, versId } from "@/components/shared";
import type { Delegation } from "@/types";

export default function DelegationsPage() {
    const { user } = useAuth();
    const gestion = peutModifier(user, "delegations");
    // Le Responsable de délégation ne voit que sa délégation (filtrée par l'API) : il met à jour sa fiche mais n'en crée pas
    const responsable = user?.role === "RESPONSABLE_DE_DELEGATION";
    const [q, setQ] = useState("");
    const [regionId, setRegionId] = useState("");
    const [statut, setStatut] = useState("");
    const [page, setPage] = useState(1);
    const [detailId, setDetailId] = useState<number | null>(null);
    const [edition, setEdition] = useState<Delegation | "nouvelle" | null>(null);
    const dq = useDebounce(q);
    const refs = useReferentiels();
    const { data, isLoading, error, refetch } = useListe<Delegation>("/admin/delegations", { q: dq, regionId, statut, page });
    const { data: detail } = useDonnee<Delegation>(detailId ? `/admin/delegations/${detailId}` : null);

    return (
        <Page titre="Délégations" fil={[FIL_CAPH, { label: "Délégations" }]} actions={gestion && !responsable && <Button icon={<Plus className="size-4" />} onClick={() => setEdition("nouvelle")}>Nouvelle délégation</Button>}>
            <Card padded={false}>
                <Barre>
                    <SearchInput value={q} onChange={(v) => (setQ(v), setPage(1))} placeholder="Nom, commune, responsable…" className="sm:w-72" label="Rechercher une délégation" />
                    <Select label="Région" options={refs.pourFiltre("REGION")} placeholder="Toutes" value={regionId} onChange={(e) => (setRegionId(e.target.value), setPage(1))} className="sm:w-56" />
                    <Select label="Statut" options={STATUTS.delegation} placeholder="Tous" value={statut} onChange={(e) => (setStatut(e.target.value), setPage(1))} className="sm:w-40" />
                </Barre>
                {error ? (
                    <Erreur erreur={error} onRetry={refetch} />
                ) : (
                    <DataTable<Delegation>
                        caption="Délégations"
                        loading={isLoading}
                        rows={data?.items ?? []}
                        onRowClick={(d) => setDetailId(d.id)}
                        empty={<EmptyState title="Aucune délégation" />}
                        columns={[
                            { key: "nom", header: "Délégation", render: (d) => <span className="font-medium">{d.nom}</span> },
                            { key: "region", header: "Région / commune", render: (d) => [d.region?.libelle, d.commune].filter(Boolean).join(" · ") || "—" },
                            { key: "resp", header: "Responsable", hideOnMobile: true, render: (d) => d.responsableNom ?? "—" },
                            { key: "contact", header: "Coordonnées", hideOnMobile: true, render: (d) => [d.telephone, d.email].filter(Boolean).join(" · ") || "—" },
                            { key: "oph", header: "OPH", align: "right", hideOnMobile: true, render: (d) => d._count.adherents },
                            { key: "statut", header: "Statut", render: (d) => <StatusBadge options={STATUTS.delegation} value={d.statut} /> },
                        ]}
                    />
                )}
                <Pagination meta={data?.meta} onPage={setPage} />
            </Card>
            {detailId && (
                <Drawer
                    open
                    onClose={() => setDetailId(null)}
                    title={detail?.nom ?? "Délégation"}
                    subtitle={detail && <StatusBadge options={STATUTS.delegation} value={detail.statut} />}
                    footer={gestion && detail ? <Button icon={<Pencil className="size-4" />} onClick={() => (setEdition(detail), setDetailId(null))}>Modifier</Button> : undefined}
                >
                    {!detail ? (
                        <div className="flex justify-center py-16"><Spinner /></div>
                    ) : (
                        <div className="space-y-5 p-5">
                            <dl className="divide-y divide-line">
                                <InfoRow label="Région">{detail.region?.libelle}</InfoRow>
                                <InfoRow label="Commune">{detail.commune}</InfoRow>
                                <InfoRow label="Responsable">{detail.responsableNom}</InfoRow>
                                <InfoRow label="Téléphone">{detail.telephone ? <a href={`tel:${detail.telephone}`} className="inline-flex items-center gap-1 text-brand-600 underline"><Phone className="size-3.5" aria-hidden />{detail.telephone}</a> : "—"}</InfoRow>
                                <InfoRow label="E-mail">{detail.email ? <a href={`mailto:${detail.email}`} className="inline-flex items-center gap-1 text-brand-600 underline"><Mail className="size-3.5" aria-hidden />{detail.email}</a> : "—"}</InfoRow>
                                <InfoRow label="Adresse">{detail.adresse}</InfoRow>
                            </dl>
                            {detail.description && <p className="whitespace-pre-line text-sm">{detail.description}</p>}
                            <div>
                                <h3 className="mb-2 font-semibold">Organisations membres ({detail.adherents?.length ?? 0})</h3>
                                {detail.adherents?.length ? (
                                    <ul className="divide-y divide-line rounded-lg border border-line">
                                        {detail.adherents.map((a) => <li key={a.id} className="px-3 py-2 text-sm">{a.denomination}{a.sigle && <span className="text-muted"> ({a.sigle})</span>}{a.ville && <span className="block text-xs text-muted">{a.ville}</span>}</li>)}
                                    </ul>
                                ) : <p className="text-sm text-muted">Aucune OPH rattachée.</p>}
                            </div>
                            {!!detail.users?.length && (
                                <div>
                                    <h3 className="mb-2 font-semibold">Comptes responsables</h3>
                                    <ul className="text-sm">{detail.users.map((u) => <li key={u.id}>{u.prenoms} {u.nom} · {u.email}</li>)}</ul>
                                </div>
                            )}
                        </div>
                    )}
                </Drawer>
            )}
            {edition && <FormulaireDelegation d={edition === "nouvelle" ? null : edition} restreint={responsable} onClose={() => setEdition(null)} />}
        </Page>
    );
}

/** restreint : nom, statut et région sont gérés par la Direction */
function FormulaireDelegation({ d, restreint, onClose }: { d: Delegation | null; restreint: boolean; onClose: () => void }) {
    const refs = useReferentiels();
    const action = useAction(["/admin/delegations"]);
    const f = useFormulaire({
        nom: d?.nom ?? "", regionId: versChaine(d?.regionId), commune: d?.commune ?? "", responsableNom: d?.responsableNom ?? "", telephone: d?.telephone ?? "",
        email: d?.email ?? "", adresse: d?.adresse ?? "", latitude: d?.latitude ?? "", longitude: d?.longitude ?? "", description: d?.description ?? "", statut: d?.statut ?? "ACTIVE",
    });
    const v = f.valeurs;
    const enregistrer = async () => {
        const ok = await f.soumettre(
            () => {
                const corps = { ...v, regionId: versId(v.regionId), email: v.email || null, latitude: v.latitude === "" ? null : Number(v.latitude), longitude: v.longitude === "" ? null : Number(v.longitude) };
                return d
                    ? action.mutateAsync({ method: "patch", path: `/admin/delegations/${d.id}`, data: corps, succes: "Délégation enregistrée", silencieux: true })
                    : action.mutateAsync({ method: "post", path: "/admin/delegations", data: corps, succes: "Délégation créée", silencieux: true });
            },
            () => ({ nom: v.nom.trim().length < 2 ? "Le nom est obligatoire." : "" }),
        );
        if (ok) onClose();
    };
    return (
        <Modal open onClose={onClose} size="lg" title={d ? "Modifier la délégation" : "Nouvelle délégation"} footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button onClick={enregistrer} loading={action.isPending}>Enregistrer</Button></>}>
            <div className="space-y-4">
                {f.erreurGlobale && <Alert kind="error">{f.erreurGlobale}</Alert>}
                <Grille>
                    <Input label="Nom" required value={v.nom} onChange={(e) => f.set("nom", e.target.value)} error={f.erreurs.nom} disabled={restreint} data-autofocus={!restreint || undefined} />
                    <Select label="Statut" options={STATUTS.delegation} value={v.statut} onChange={(e) => f.set("statut", e.target.value as Delegation["statut"])} disabled={restreint} />
                    <Select label="Région" options={refs.pourSaisie("REGION", d?.regionId)} placeholder="Choisir…" value={v.regionId} onChange={(e) => f.set("regionId", e.target.value)} disabled={restreint} />
                    <Input label="Commune" value={v.commune} onChange={(e) => f.set("commune", e.target.value)} />
                    <Input label="Responsable" value={v.responsableNom} onChange={(e) => f.set("responsableNom", e.target.value)} />
                    <Input label="Téléphone" type="tel" value={v.telephone} onChange={(e) => f.set("telephone", e.target.value)} />
                    <Input label="E-mail" type="email" value={v.email} onChange={(e) => f.set("email", e.target.value)} error={f.erreurs.email} />
                    <Input label="Adresse" value={v.adresse} onChange={(e) => f.set("adresse", e.target.value)} />
                    <Input label="Latitude" inputMode="decimal" value={v.latitude} onChange={(e) => f.set("latitude", e.target.value)} error={f.erreurs.latitude} help="Pour la carte du site (ex. 5.3600)" />
                    <Input label="Longitude" inputMode="decimal" value={v.longitude} onChange={(e) => f.set("longitude", e.target.value)} error={f.erreurs.longitude} help="Ex. -4.0083" />
                </Grille>
                <Textarea label="Présentation" rows={3} value={v.description} onChange={(e) => f.set("description", e.target.value)} />
            </div>
        </Modal>
    );
}
