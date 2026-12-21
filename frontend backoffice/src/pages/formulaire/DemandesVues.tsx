import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { STATUTS } from "@/constants";
import { useAction, useDonnee, useListe } from "@/hooks/useApi";
import { formatDate, formatDateTime } from "@/lib/format";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { InfoRow } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/Feedback";
import { SearchInput, Select, Textarea } from "@/components/ui/Field";
import { Drawer } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { Barre, EffacerFiltres, Erreur } from "@/components/shared";
import type { DemandePartenariat, Inscription, StatutTraitement } from "@/types";

export function PartenariatsVue() {
    const [q, setQ] = useState("");
    const [statut, setStatut] = useState("");
    const [page, setPage] = useState(1);
    const [ouvert, setOuvert] = useState<DemandePartenariat | null>(null);
    const dq = q; // délai de saisie géré par SearchInput
    // Ouverture depuis la cloche de notifications
    const [params, setParams] = useSearchParams();
    const demande = params.get("demande");
    const { data: cible } = useDonnee<DemandePartenariat>(demande ? `/admin/forms/partnerships/${demande}` : null);
    useEffect(() => {
        if (cible) setOuvert(cible);
    }, [cible]);
    const fermer = () => {
        setOuvert(null);
        if (demande) setParams((p) => (p.delete("demande"), p), { replace: true });
    };
    const { data, isLoading, error, refetch } = useListe<DemandePartenariat>("/admin/forms/partnerships", { q: dq, statut, page });
    return (
        <>
            <Barre>
                <SearchInput value={q} onChange={(v) => (setQ(v), setPage(1))} placeholder="Organisation, responsable, e-mail…" className="sm:w-72" label="Rechercher une demande" />
                <Select label="Statut" options={STATUTS.traitement} placeholder="Tous" value={statut} onChange={(e) => (setStatut(e.target.value), setPage(1))} className="sm:w-48" />
                <EffacerFiltres actif={!!(q || statut)} onClick={() => { setQ(""); setStatut(""); setPage(1); }} />
            </Barre>
            {error ? <Erreur erreur={error} onRetry={refetch} /> : (
                <DataTable<DemandePartenariat>
                    caption="Demandes de partenariat"
                    loading={isLoading}
                    rows={data?.items ?? []}
                    onRowClick={setOuvert}
                    empty={<EmptyState title="Aucune demande de partenariat" />}
                    columns={[
                        { key: "org", header: "Organisation", render: (d) => <span className="font-medium">{d.organisation}</span> },
                        { key: "resp", header: "Responsable", hideOnMobile: true, render: (d) => `${d.responsable}${d.fonction ? ` (${d.fonction})` : ""}` },
                        { key: "dom", header: "Domaine", hideOnMobile: true, render: (d) => d.domainePartenariat },
                        { key: "date", header: "Reçue le", hideOnMobile: true, render: (d) => formatDate(d.createdAt) },
                        { key: "statut", header: "Statut", render: (d) => <StatusBadge options={STATUTS.traitement} value={d.statut} /> },
                    ]}
                />
            )}
            <Pagination meta={data?.meta} onPage={setPage} />
            {ouvert && <DetailPartenariat d={ouvert} onClose={fermer} />}
        </>
    );
}

function DetailPartenariat({ d, onClose }: { d: DemandePartenariat; onClose: () => void }) {
    const [statut, setStatut] = useState<StatutTraitement>(d.statut);
    const [note, setNote] = useState(d.noteInterne ?? "");
    const action = useAction(["/admin/forms"]);
    const modifie = statut !== d.statut || note !== (d.noteInterne ?? "");
    const enregistrer = () => action.mutateAsync({ method: "patch", path: `/admin/forms/partnerships/${d.id}`, data: { statut, noteInterne: note }, succes: "Demande mise à jour" }).then(onClose).catch(() => undefined);
    return (
        <Drawer open onClose={onClose} title={d.organisation} subtitle={`Reçue le ${formatDateTime(d.createdAt)}`} footer={<><Button variant="secondary" onClick={onClose}>Fermer</Button><Button onClick={enregistrer} disabled={!modifie} loading={action.isPending}>Enregistrer</Button></>}>
            <div className="space-y-5 p-5">
                <dl className="divide-y divide-line">
                    <InfoRow label="Responsable">{`${d.responsable}${d.fonction ? ` — ${d.fonction}` : ""}`}</InfoRow>
                    <InfoRow label="Téléphone"><a href={`tel:${d.telephone}`} className="text-brand-600 underline">{d.telephone}</a></InfoRow>
                    <InfoRow label="E-mail"><a href={`mailto:${d.email}`} className="text-brand-600 underline">{d.email}</a></InfoRow>
                    <InfoRow label="Domaine de partenariat">{d.domainePartenariat}</InfoRow>
                    <InfoRow label="Collaboration envisagée">{d.typeCollaboration}</InfoRow>
                    {d.traiteePar && <InfoRow label="Suivie par">{`${d.traiteePar.prenoms} ${d.traiteePar.nom}`}</InfoRow>}
                </dl>
                <div><h3 className="mb-1 font-semibold">Message</h3><p className="whitespace-pre-line text-sm">{d.message}</p></div>
                <Select label="Statut" options={STATUTS.traitement} value={statut} onChange={(e) => setStatut(e.target.value as StatutTraitement)} />
                <Textarea label="Note interne" rows={3} value={note} onChange={(e) => setNote(e.target.value)} help="Visible uniquement dans le back-office." />
            </div>
        </Drawer>
    );
}

export function InscriptionsVue() {
    const [q, setQ] = useState("");
    const [statut, setStatut] = useState("");
    const [page, setPage] = useState(1);
    const dq = q; // délai de saisie géré par SearchInput
    const { data, isLoading, error, refetch } = useListe<Inscription>("/admin/forms/registrations", { q: dq, statut, page });
    const action = useAction(["/admin/forms"]);
    return (
        <>
            <Barre>
                <SearchInput value={q} onChange={(v) => (setQ(v), setPage(1))} placeholder="Nom, e-mail, organisation…" className="sm:w-72" label="Rechercher une inscription" />
                <Select label="Statut" options={STATUTS.traitement} placeholder="Tous" value={statut} onChange={(e) => (setStatut(e.target.value), setPage(1))} className="sm:w-48" />
                <EffacerFiltres actif={!!(q || statut)} onClick={() => { setQ(""); setStatut(""); setPage(1); }} />
            </Barre>
            {error ? <Erreur erreur={error} onRetry={refetch} /> : (
                <DataTable<Inscription>
                    caption="Inscriptions"
                    loading={isLoading}
                    rows={data?.items ?? []}
                    empty={<EmptyState title="Aucune inscription" />}
                    columns={[
                        { key: "nom", header: "Participant", render: (i) => <span><span className="font-medium">{i.nomPrenoms}</span><span className="block text-xs text-muted">{[i.email, i.telephone].filter(Boolean).join(" · ")}</span></span> },
                        { key: "pour", header: "Événement / formation", render: (i) => i.evenement ? `${i.evenement.titre} (${formatDate(i.evenement.dateDebut)})` : i.formation ? `Formation : ${i.formation.titre}` : "—" },
                        { key: "org", header: "Organisation", hideOnMobile: true, render: (i) => i.organisation ?? "—" },
                        { key: "acc", header: "Besoins d'accessibilité", hideOnMobile: true, render: (i) => i.besoinsAccessibilite ?? "—" },
                        { key: "date", header: "Reçue le", hideOnMobile: true, render: (i) => formatDate(i.createdAt) },
                        {
                            key: "statut", header: "Statut",
                            render: (i) => (
                                <select
                                    aria-label={`Statut de l'inscription de ${i.nomPrenoms}`}
                                    value={i.statut}
                                    onChange={(e) => action.mutate({ method: "patch", path: `/admin/forms/registrations/${i.id}`, data: { statut: e.target.value }, succes: "Statut de l'inscription mis à jour" })}
                                    className="h-8 rounded-md border border-line bg-white px-2 text-sm"
                                >
                                    {STATUTS.traitement.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                                </select>
                            ),
                        },
                    ]}
                />
            )}
            <Pagination meta={data?.meta} onPage={setPage} />
        </>
    );
}
