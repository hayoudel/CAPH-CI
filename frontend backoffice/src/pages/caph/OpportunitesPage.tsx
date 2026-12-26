import { useState } from "react";
import { Archive, ExternalLink, Eye, Pencil, Plus, Send, Trash2 } from "lucide-react";
import { STATUTS } from "@/constants";
import { useAction, useListe } from "@/hooks/useApi";
import { useFormulaire } from "@/hooks/useFormulaire";
import { nomOrganisation, useOrganisations, useReferentiels } from "@/hooks/useReferentiels";
import { daysUntil, formatDate, toInputDate } from "@/lib/format";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, InfoRow } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { Alert, EmptyState } from "@/components/ui/Feedback";
import { Checkbox, Input, SearchInput, Select, Textarea } from "@/components/ui/Field";
import { Menu } from "@/components/ui/Menu";
import { Drawer, Modal, useConfirm } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { Barre, EffacerFiltres, Erreur, FIL_CAPH, Grille, Page, ValeurHistorique, versChaine, versId } from "@/components/shared";
import type { Opportunite, StatutPublication } from "@/types";

const ECHEANCES = [
    { value: "ouvertes", label: "Ouvertes" },
    { value: "bientot", label: "Se terminent sous 7 jours" },
    { value: "expirees", label: "Expirées" },
];

function Echeance({ date }: { date: string | null }) {
    if (!date) return <span className="text-muted">Sans date limite</span>;
    const j = daysUntil(date)!;
    return (
        <span className="flex flex-wrap items-center gap-1.5">
            {formatDate(date)}
            {j < 0 ? <Badge tone="neutral">Expirée</Badge> : j <= 7 ? <Badge tone="amber">{j === 0 ? "Aujourd'hui" : `J-${j}`}</Badge> : null}
        </span>
    );
}

export default function OpportunitesPage() {
    const [q, setQ] = useState("");
    const [filtres, setFiltres] = useState({ typeId: "", secteurId: "", regionId: "", echeance: "", statut: "", organisation: "" });
    const [page, setPage] = useState(1);
    const [edition, setEdition] = useState<Opportunite | "nouvelle" | null>(null);
    const [detail, setDetail] = useState<Opportunite | null>(null);
    const dq = q; // délai de saisie géré par SearchInput
    const refs = useReferentiels();
    const orgs = useOrganisations();
    const { data, isLoading, error, refetch } = useListe<Opportunite>("/admin/opportunities", { q: dq, ...filtres, page });
    const action = useAction(["/admin/opportunities"]);
    const { confirm, dialog } = useConfirm();
    const filtre = (cle: keyof typeof filtres) => (e: React.ChangeEvent<HTMLSelectElement>) => (setFiltres((f) => ({ ...f, [cle]: e.target.value })), setPage(1));

    const supprimer = (o: Opportunite) =>
        confirm({ title: "Supprimer l'opportunité", message: <>« {o.titre} » sera définitivement supprimée.</>, danger: true, confirmLabel: "Supprimer", onConfirm: () => action.mutateAsync({ method: "delete", path: `/admin/opportunities/${o.id}`, succes: "Opportunité supprimée" }).then(() => setDetail(null)) });

    return (
        <Page titre="Opportunités" fil={[FIL_CAPH, { label: "Opportunités" }]} actions={<Button icon={<Plus className="size-4" />} onClick={() => setEdition("nouvelle")}>Nouvelle opportunité</Button>}>
            <Card padded={false}>
                <Barre>
                    <SearchInput value={q} onChange={(v) => (setQ(v), setPage(1))} className="sm:w-64" label="Rechercher une opportunité" />
                    <Select label="Type" options={refs.pourFiltre("TYPE_OPPORTUNITE")} placeholder="Tous" value={filtres.typeId} onChange={filtre("typeId")} className="sm:w-48" />
                    <Select label="Secteur" options={refs.pourFiltre("SECTEUR")} placeholder="Tous" value={filtres.secteurId} onChange={filtre("secteurId")} className="sm:w-48" />
                    <Select searchable aucunResultat="Aucune région ne correspond à" label="Région" options={refs.pourFiltre("REGION")} placeholder="Toutes" value={filtres.regionId} onChange={filtre("regionId")} className="sm:w-48" />
                    <Select label="Échéance" options={ECHEANCES} placeholder="Toutes" value={filtres.echeance} onChange={filtre("echeance")} className="sm:w-52" />
                    <Select label="Statut" options={STATUTS.publication.filter((s) => s.value !== "PLANIFIEE")} placeholder="Tous" value={filtres.statut} onChange={filtre("statut")} className="sm:w-36" />
                    <Select label="Organisation" options={orgs.filtre} placeholder="Toutes" value={filtres.organisation} onChange={filtre("organisation")} className="sm:w-44" />
                    <EffacerFiltres actif={!!q || Object.values(filtres).some(Boolean)} onClick={() => { setQ(""); setFiltres({ typeId: "", secteurId: "", regionId: "", echeance: "", statut: "", organisation: "" }); setPage(1); }} />
                </Barre>
                {error ? (
                    <Erreur erreur={error} onRetry={refetch} />
                ) : (
                    <DataTable<Opportunite>
                        caption="Opportunités"
                        loading={isLoading}
                        rows={data?.items ?? []}
                        onRowClick={setDetail}
                        empty={<EmptyState title="Aucune opportunité" description="Créez une opportunité ou modifiez les filtres." />}
                        columns={[
                            { key: "titre", header: "Titre", render: (o) => <span className="font-medium">{o.titre}{o.reserveeMembres && <Badge tone="violet" className="ml-2">Réservée aux membres</Badge>}</span> },
                            { key: "type", header: "Type", hideOnMobile: true, render: (o) => o.type.libelle },
                            { key: "org", header: "Organisation", hideOnMobile: true, render: (o) => o.organisme ?? nomOrganisation(o.adherent) },
                            { key: "region", header: "Région", hideOnMobile: true, render: (o) => o.region?.libelle ?? "—" },
                            { key: "limite", header: "Date limite", render: (o) => <Echeance date={o.dateLimite} /> },
                            { key: "statut", header: "Statut", render: (o) => <StatusBadge options={STATUTS.publication} value={o.statut} /> },
                        ]}
                        rowActions={(o) => (
                            <Menu
                                label={`Actions pour « ${o.titre} »`}
                                items={[
                                    { label: "Détail", icon: <Eye className="size-4" />, onClick: () => setDetail(o) },
                                    { label: "Modifier", icon: <Pencil className="size-4" />, onClick: () => setEdition(o) },
                                    { label: "Publier", icon: <Send className="size-4" />, hidden: o.statut === "PUBLIEE", onClick: () => action.mutate({ method: "post", path: `/admin/opportunities/${o.id}/publish`, succes: "Opportunité publiée" }) },
                                    { label: "Archiver", icon: <Archive className="size-4" />, hidden: o.statut === "ARCHIVEE", onClick: () => action.mutate({ method: "post", path: `/admin/opportunities/${o.id}/archive`, succes: "Opportunité archivée" }) },
                                    "separator",
                                    { label: "Supprimer", icon: <Trash2 className="size-4" />, danger: true, onClick: () => supprimer(o) },
                                ]}
                            />
                        )}
                    />
                )}
                <Pagination meta={data?.meta} onPage={setPage} />
            </Card>
            {detail && (
                <Drawer
                    open
                    onClose={() => setDetail(null)}
                    title={detail.titre}
                    subtitle={<StatusBadge options={STATUTS.publication} value={detail.statut} />}
                    footer={<><Button variant="outline-danger" icon={<Trash2 className="size-4" />} onClick={() => supprimer(detail)}>Supprimer</Button><Button icon={<Pencil className="size-4" />} onClick={() => (setEdition(detail), setDetail(null))}>Modifier</Button></>}
                >
                    <div className="space-y-4 p-5">
                        <dl className="divide-y divide-line">
                            <InfoRow label="Type">{detail.type.libelle}</InfoRow>
                            <InfoRow label="Organisation">{detail.organisme ?? nomOrganisation(detail.adherent)}</InfoRow>
                            <InfoRow label="Secteur">{detail.secteur?.libelle}</InfoRow>
                            <InfoRow label="Région">{detail.region?.libelle}</InfoRow>
                            <InfoRow label="Date limite"><Echeance date={detail.dateLimite} /></InfoRow>
                            <InfoRow label="Contact">{detail.contactEmail}</InfoRow>
                            <InfoRow label="Candidature">{detail.lienCandidature ? <a href={detail.lienCandidature} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand-600 underline">Ouvrir le lien <ExternalLink className="size-3.5" aria-hidden /><span className="sr-only">(nouvel onglet)</span></a> : "—"}</InfoRow>
                            <InfoRow label="Visibilité">{detail.reserveeMembres ? "Réservée aux membres (espace membres)" : "Publique"}</InfoRow>
                        </dl>
                        <p className="whitespace-pre-line text-sm">{detail.description}</p>
                    </div>
                </Drawer>
            )}
            {edition && <FormulaireOpportunite opp={edition === "nouvelle" ? null : edition} onClose={() => setEdition(null)} />}
            {dialog}
        </Page>
    );
}

function FormulaireOpportunite({ opp: o, onClose }: { opp: Opportunite | null; onClose: () => void }) {
    const refs = useReferentiels();
    const orgs = useOrganisations();
    const action = useAction(["/admin/opportunities"]);
    const f = useFormulaire({
        titre: o?.titre ?? "", typeId: versChaine(o?.typeId), secteurId: versChaine(o?.secteurId), regionId: versChaine(o?.regionId),
        organisme: o?.organisme ?? "", adherentId: versChaine(o?.adherentId), dateLimite: toInputDate(o?.dateLimite), description: o?.description ?? "",
        lienCandidature: o?.lienCandidature ?? "", contactEmail: o?.contactEmail ?? "", reserveeMembres: o?.reserveeMembres ?? false,
        statut: (o?.statut === "PLANIFIEE" ? "BROUILLON" : (o?.statut ?? "BROUILLON")) as StatutPublication,
    });
    const v = f.valeurs;
    const enregistrer = async () => {
        const ok = await f.soumettre(
            () => {
                const corps = {
                    ...v, titre: v.titre.trim(), typeId: Number(v.typeId), secteurId: versId(v.secteurId), regionId: versId(v.regionId), adherentId: versId(v.adherentId),
                    dateLimite: v.dateLimite ? `${v.dateLimite}T23:59:59` : null, lienCandidature: v.lienCandidature || null, contactEmail: v.contactEmail || null,
                };
                return o
                    ? action.mutateAsync({ method: "patch", path: `/admin/opportunities/${o.id}`, data: corps, succes: "Opportunité enregistrée", silencieux: true })
                    : action.mutateAsync({ method: "post", path: "/admin/opportunities", data: corps, succes: "Opportunité créée", silencieux: true });
            },
            () => ({
                titre: v.titre.trim().length < 3 ? "Le titre doit contenir au moins 3 caractères." : "",
                typeId: !v.typeId ? "Choisissez un type." : "",
                description: !v.description.trim() ? "La description est obligatoire." : "",
            }),
        );
        if (ok) onClose();
    };
    return (
        <Modal open onClose={onClose} size="lg" title={o ? "Modifier l'opportunité" : "Nouvelle opportunité"} footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button onClick={enregistrer} loading={action.isPending}>Enregistrer</Button></>}>
            <div className="space-y-4">
                {f.erreurGlobale && <Alert kind="error">{f.erreurGlobale}</Alert>}
                <Input label="Titre" required value={v.titre} onChange={(e) => f.set("titre", e.target.value)} error={f.erreurs.titre} data-autofocus />
                <Grille cols={3}>
                    <div className="space-y-1.5">
                        <Select label="Type" required options={refs.pourSaisie("TYPE_OPPORTUNITE", o?.typeId)} placeholder="Choisir…" value={v.typeId} onChange={(e) => f.set("typeId", e.target.value)} error={f.erreurs.typeId} />
                        <ValeurHistorique visible={!!o && String(o.typeId) === v.typeId && refs.estInactif("TYPE_OPPORTUNITE", o.typeId)} libelle={o?.type.libelle ?? ""} />
                    </div>
                    <Select label="Secteur" options={refs.pourSaisie("SECTEUR", o?.secteurId)} placeholder="Choisir…" value={v.secteurId} onChange={(e) => f.set("secteurId", e.target.value)} />
                    <Input label="Organisation qui propose" value={v.organisme} onChange={(e) => f.set("organisme", e.target.value)} placeholder="Ex. : Orange Côte d'Ivoire" help="Laisser vide si l'opportunité vient de la CAPH-CI ou d'une OPH." />
                    <Select label="Publiée par" options={orgs.options} value={v.adherentId} onChange={(e) => f.set("adherentId", e.target.value)} />
                    <Select searchable aucunResultat="Aucune région ne correspond à" label="Région" options={refs.pourSaisie("REGION", o?.regionId)} placeholder="Toutes / national" value={v.regionId} onChange={(e) => f.set("regionId", e.target.value)} />
                    <Input type="date" label="Date limite" value={v.dateLimite} onChange={(e) => f.set("dateLimite", e.target.value)} />
                </Grille>
                <Textarea label="Description" required rows={3} value={v.description} onChange={(e) => f.set("description", e.target.value)} error={f.erreurs.description} />
                <Grille cols={3}>
                    <Input label="Lien de candidature" type="url" placeholder="https://…" value={v.lienCandidature} onChange={(e) => f.set("lienCandidature", e.target.value)} error={f.erreurs.lienCandidature} />
                    <Input label="E-mail de contact" type="email" value={v.contactEmail} onChange={(e) => f.set("contactEmail", e.target.value)} error={f.erreurs.contactEmail} />
                    <Select label="Statut" options={STATUTS.publication.filter((s) => s.value !== "PLANIFIEE")} value={v.statut} onChange={(e) => f.set("statut", e.target.value as StatutPublication)} />
                </Grille>
                <Checkbox label="Réservée aux membres" description="Visible uniquement dans l'espace membres (« Opportunités réservées »)." checked={v.reserveeMembres} onChange={(c) => f.set("reserveeMembres", c)} />
            </div>
        </Modal>
    );
}
