import { useState } from "react";
import { Eye, Plus } from "lucide-react";
import { peutModifier, STATUTS } from "@/constants";
import { useAuth } from "@/context/AuthContext";
import { useAction, useDonnee, useListe } from "@/hooks/useApi";
import { useFormulaire } from "@/hooks/useFormulaire";
import { formatDateTime } from "@/lib/format";
import { StatusBadge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { InfoRow } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { Alert, EmptyState } from "@/components/ui/Feedback";
import { Input, SearchInput, Select, Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { Barre, EffacerFiltres, Erreur, Grille } from "@/components/shared";
import type { CabinetService, DemandeDevis, StatutDevis } from "@/types";

const API = "/admin/consulting/quotes";
const STATUTS_DEVIS = STATUTS.devis;

export function DevisVue() {
    const { user } = useAuth();
    const gestion = peutModifier(user, "cabinet");
    const [q, setQ] = useState("");
    const [statut, setStatut] = useState("");
    const [page, setPage] = useState(1);
    const [ouvert, setOuvert] = useState<DemandeDevis | null>(null);
    const [saisie, setSaisie] = useState(false);
    const dq = q; // délai de saisie géré par SearchInput
    const { data, isLoading, error, refetch } = useListe<DemandeDevis>(API, { q: dq, statut, page });

    return (
        <>
            <Barre>
                <SearchInput value={q} onChange={(v) => (setQ(v), setPage(1))} className="sm:w-72" label="Rechercher une demande" />
                <Select label="Statut" options={STATUTS_DEVIS} placeholder="Tous" value={statut} onChange={(e) => (setStatut(e.target.value), setPage(1))} className="sm:w-44" />
                {gestion && <Button className="sm:ml-auto" icon={<Plus className="size-4" />} onClick={() => setSaisie(true)}>Ajouter un devis</Button>}
                <EffacerFiltres actif={!!(q || statut)} onClick={() => { setQ(""); setStatut(""); setPage(1); }} />
            </Barre>
            {error ? (
                <Erreur erreur={error} onRetry={refetch} />
            ) : (
                <DataTable<DemandeDevis>
                    caption="Demandes de devis"
                    loading={isLoading}
                    rows={data?.items ?? []}
                    empty={<EmptyState title="Aucune demande de devis" />}
                    onRowClick={setOuvert}
                    columns={[
                        { key: "ref", header: "Référence", render: (d) => <span className="font-mono text-xs">{d.reference}</span> },
                        { key: "org", header: "Demandeur", render: (d) => <span><span className="font-medium">{d.organisation}</span><span className="block text-xs text-muted">{d.nomContact}</span></span> },
                        { key: "service", header: "Service", hideOnMobile: true, render: (d) => d.expertise?.titre ?? "—" },
                        { key: "date", header: "Reçue le", hideOnMobile: true, render: (d) => formatDateTime(d.createdAt) },
                        { key: "statut", header: "Statut", render: (d) => <StatusBadge options={STATUTS_DEVIS} value={d.statut} /> },
                    ]}
                    rowActions={(d) => <div className="flex justify-end"><IconButton size="sm" label={`Ouvrir ${d.reference}`} onClick={() => setOuvert(d)}><Eye className="size-4" /></IconButton></div>}
                />
            )}
            <Pagination meta={data?.meta} onPage={setPage} />
            {ouvert && <TraitementDevis d={ouvert} gestion={gestion} onClose={() => setOuvert(null)} />}
            {saisie && <SaisieDevis onClose={() => setSaisie(false)} />}
        </>
    );
}

function TraitementDevis({ d, gestion, onClose }: { d: DemandeDevis; gestion: boolean; onClose: () => void }) {
    const action = useAction([API]);
    const f = useFormulaire({ statut: d.statut as StatutDevis, noteInterne: d.noteInterne ?? "" });
    const enregistrer = async () => {
        const ok = await f.soumettre(() => action.mutateAsync({ method: "patch", path: `${API}/${d.id}`, data: f.valeurs, succes: "Demande de devis mise à jour", silencieux: true }), () => ({}));
        if (ok) onClose();
    };
    return (
        <Modal open onClose={onClose} size="lg" title={`Demande de devis ${d.reference}`} footer={gestion ? <><Button variant="secondary" onClick={onClose}>Annuler</Button><Button onClick={enregistrer} loading={action.isPending}>Enregistrer</Button></> : <Button variant="secondary" onClick={onClose}>Fermer</Button>}>
            <div className="space-y-4">
                {f.erreurGlobale && <Alert kind="error">{f.erreurGlobale}</Alert>}
                <dl className="grid gap-x-6 sm:grid-cols-2">
                    <InfoRow label="Organisation">{d.organisation}</InfoRow>
                    <InfoRow label="Contact">{[d.nomContact, d.fonction].filter(Boolean).join(" — ")}</InfoRow>
                    <InfoRow label="Téléphone"><a href={`tel:${d.telephone}`} className="text-brand-600 underline">{d.telephone}</a></InfoRow>
                    <InfoRow label="E-mail"><a href={`mailto:${d.email}`} className="text-brand-600 underline">{d.email}</a></InfoRow>
                    <InfoRow label="Service">{d.expertise?.titre ?? "—"}</InfoRow>
                    <InfoRow label="Délai souhaité">{d.delaiSouhaite ?? "—"}</InfoRow>
                    <InfoRow label="Reçue le">{formatDateTime(d.createdAt)}</InfoRow>
                    <InfoRow label="Traitée par">{d.traiteePar ? `${d.traiteePar.prenoms} ${d.traiteePar.nom}` : "—"}</InfoRow>
                </dl>
                <section>
                    <h3 className="mb-1 text-sm font-semibold">Besoin exprimé</h3>
                    <p className="whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm">{d.besoin}</p>
                </section>
                {gestion && (
                    <>
                        <Select label="Statut" options={STATUTS_DEVIS} value={f.valeurs.statut} onChange={(e) => f.set("statut", e.target.value as StatutDevis)} />
                        <Textarea label="Note interne" rows={3} help="Visible uniquement par l'équipe CAPH-CI." value={f.valeurs.noteInterne} onChange={(e) => f.set("noteInterne", e.target.value)} />
                    </>
                )}
            </div>
        </Modal>
    );
}

/** Saisie manuelle d'une demande (ex. reçue par téléphone) : mêmes champs que le formulaire du site. */
function SaisieDevis({ onClose }: { onClose: () => void }) {
    const action = useAction([API]);
    const { data: services } = useDonnee<CabinetService[]>("/admin/consulting/services");
    const f = useFormulaire({ organisation: "", nomContact: "", fonction: "", telephone: "", email: "", expertiseId: "", besoin: "", delaiSouhaite: "" });
    const v = f.valeurs;
    const enregistrer = async () => {
        const ok = await f.soumettre(
            () => action.mutateAsync({ method: "post", path: API, data: { ...v, expertiseId: v.expertiseId ? Number(v.expertiseId) : null }, succes: "Demande de devis enregistrée", silencieux: true }),
            () => ({
                organisation: v.organisation.trim().length < 2 ? "L'organisation est obligatoire." : "",
                nomContact: v.nomContact.trim().length < 2 ? "Le nom du contact est obligatoire." : "",
                telephone: v.telephone.trim().length < 8 ? "Téléphone invalide." : "",
                email: !/^\S+@\S+\.\S+$/.test(v.email.trim()) ? "Adresse e-mail invalide." : "",
                besoin: v.besoin.trim().length < 10 ? "Décrivez le besoin (10 caractères minimum)." : "",
            }),
        );
        if (ok) onClose();
    };
    return (
        <Modal open onClose={onClose} size="lg" title="Ajouter une demande de devis" footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button onClick={enregistrer} loading={action.isPending}>Enregistrer</Button></>}>
            <div className="space-y-4">
                {f.erreurGlobale && <Alert kind="error">{f.erreurGlobale}</Alert>}
                <Grille cols={3}>
                    <Input label="Organisation" required value={v.organisation} onChange={(e) => f.set("organisation", e.target.value)} error={f.erreurs.organisation} data-autofocus />
                    <Input label="Nom du contact" required value={v.nomContact} onChange={(e) => f.set("nomContact", e.target.value)} error={f.erreurs.nomContact} />
                    <Input label="Fonction" value={v.fonction} onChange={(e) => f.set("fonction", e.target.value)} />
                    <Input label="Téléphone" required type="tel" value={v.telephone} onChange={(e) => f.set("telephone", e.target.value)} error={f.erreurs.telephone} />
                    <Input label="E-mail" required type="email" value={v.email} onChange={(e) => f.set("email", e.target.value)} error={f.erreurs.email} />
                    <Select label="Service" options={(services ?? []).filter((s) => s.actif).map((s) => ({ value: String(s.id), label: s.titre }))} placeholder="Non précisé" value={v.expertiseId} onChange={(e) => f.set("expertiseId", e.target.value)} />
                    <Input label="Délai souhaité" value={v.delaiSouhaite} onChange={(e) => f.set("delaiSouhaite", e.target.value)} />
                </Grille>
                <Textarea label="Besoin" required rows={4} value={v.besoin} onChange={(e) => f.set("besoin", e.target.value)} error={f.erreurs.besoin} />
            </div>
        </Modal>
    );
}
