import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Check, Download, FileText, MessageSquareWarning, Search, ShieldCheck, ThumbsDown, ThumbsUp } from "lucide-react";
import { STATUTS, TYPES, labelOf } from "@/constants";
import { useAction, useDonnee, useListe } from "@/hooks/useApi";
import { useDebounce } from "@/hooks/useDebounce";
import { useToast } from "@/context/ToastContext";
import { apiError, downloadFile } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDate, formatDateTime, formatSize } from "@/lib/format";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { InfoRow } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { Alert, EmptyState, Spinner } from "@/components/ui/Feedback";
import { SearchInput, Select } from "@/components/ui/Field";
import { Drawer, useConfirm } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { Barre, Erreur } from "@/components/shared";
import type { DemandeAdhesion, DemandeAdhesionResume, StatutDemandeAdhesion } from "@/types";

const ETAPES: StatutDemandeAdhesion[] = ["DEMANDE_RECUE", "VERIFICATION", "COMPLEMENT_DEMANDE", "VALIDATION_EN_COURS", "DECISION_COMMUNIQUEE"];

export function AdhesionsVue() {
    const [q, setQ] = useState("");
    const [filtres, setFiltres] = useState({ statut: "", typeDemandeur: "", nature: "" });
    const [page, setPage] = useState(1);
    const [ouvert, setOuvert] = useState<number | null>(null);
    // Ouverture depuis la cloche de notifications
    const [params, setParams] = useSearchParams();
    const demande = params.get("demande");
    useEffect(() => {
        if (demande) setOuvert(Number(demande));
    }, [demande]);
    const fermer = () => {
        setOuvert(null);
        if (demande) setParams((p) => (p.delete("demande"), p), { replace: true });
    };
    const dq = useDebounce(q);
    const { data, isLoading, error, refetch } = useListe<DemandeAdhesionResume>("/admin/forms/memberships", { q: dq, ...filtres, page });
    const filtre = (cle: keyof typeof filtres) => (e: React.ChangeEvent<HTMLSelectElement>) => (setFiltres((f) => ({ ...f, [cle]: e.target.value })), setPage(1));

    return (
        <>
            <Barre>
                <SearchInput value={q} onChange={(v) => (setQ(v), setPage(1))} placeholder="N° de dossier, nom, e-mail…" className="sm:w-72" label="Rechercher une demande" />
                <Select label="Étape" options={STATUTS.adhesion} placeholder="Toutes" value={filtres.statut} onChange={filtre("statut")} className="sm:w-52" />
                <Select label="Demandeur" options={TYPES.demandeur} placeholder="Tous" value={filtres.typeDemandeur} onChange={filtre("typeDemandeur")} className="sm:w-44" />
                <Select label="Nature" options={TYPES.nature} placeholder="Toutes" value={filtres.nature} onChange={filtre("nature")} className="sm:w-44" />
            </Barre>
            {error ? (
                <Erreur erreur={error} onRetry={refetch} />
            ) : (
                <DataTable<DemandeAdhesionResume>
                    caption="Demandes d'adhésion"
                    loading={isLoading}
                    rows={data?.items ?? []}
                    onRowClick={(d) => setOuvert(d.id)}
                    empty={<EmptyState title="Aucune demande d'adhésion" />}
                    columns={[
                        { key: "dossier", header: "Dossier", render: (d) => <span className="font-mono text-[13px]">{d.numeroDossier}</span> },
                        { key: "nom", header: "Demandeur", render: (d) => <span><span className="font-medium">{d.nomDemandeur}</span><span className="block text-xs text-muted">{labelOf(TYPES.demandeur, d.typeDemandeur)}{d.membreHonoraire && " · honoraire"}</span></span> },
                        { key: "nature", header: "Nature", hideOnMobile: true, render: (d) => labelOf(TYPES.nature, d.nature) },
                        { key: "deleg", header: "Délégation", hideOnMobile: true, render: (d) => d.delegationSollicitee?.nom ?? "—" },
                        { key: "date", header: "Reçue le", hideOnMobile: true, render: (d) => formatDate(d.createdAt) },
                        { key: "statut", header: "Étape", render: (d) => <span className="flex flex-wrap gap-1"><StatusBadge options={STATUTS.adhesion} value={d.statut} />{d.decision && <StatusBadge options={STATUTS.decision} value={d.decision} dot={false} />}</span> },
                    ]}
                />
            )}
            <Pagination meta={data?.meta} onPage={setPage} />
            {ouvert && <DetailAdhesion id={ouvert} onClose={fermer} />}
        </>
    );
}

function DetailAdhesion({ id, onClose }: { id: number; onClose: () => void }) {
    const { data: d, isLoading } = useDonnee<DemandeAdhesion>(`/admin/forms/memberships/${id}`);
    const action = useAction(["/admin/forms"]);
    const toast = useToast();
    const { confirm, dialog } = useConfirm();
    if (isLoading || !d) return <Drawer open onClose={onClose} title="Demande d'adhésion"><div className="flex justify-center py-16"><Spinner /></div></Drawer>;

    const termine = d.statut === "DECISION_COMMUNIQUEE";
    const morale = d.typeDemandeur === "PERSONNE_MORALE";
    const etape = (statut: "VERIFICATION" | "VALIDATION_EN_COURS") =>
        action.mutate({ method: "post", path: `/admin/forms/memberships/${id}/step`, data: { statut }, succes: `Dossier passé à l'étape « ${labelOf(STATUTS.adhesion, statut)} »` });
    const complement = () =>
        confirm({
            title: "Demander un complément",
            message: d.email ? `Le message sera envoyé à ${d.email}.` : "Aucun e-mail : contactez le demandeur par téléphone (" + d.telephone + ").",
            confirmLabel: "Envoyer la demande",
            requirePieces: true,
            onConfirm: (payload: any) => action.mutateAsync({ method: "post", path: `/admin/forms/memberships/${id}/step`, data: { statut: "COMPLEMENT_DEMANDE", ...payload }, succes: "Complément demandé" }),
        });
    const comptes = morale ? [d.representantEmail, d.secretaireEmail, d.tresorierEmail].filter(Boolean).length : d.email ? 1 : 0;
    const accepter = () =>
        confirm({
            title: d.nature === "RENOUVELLEMENT" ? "Accepter le renouvellement" : "Accepter l'adhésion",
            message: d.nature === "RENOUVELLEMENT"
                ? "L'adhérent sera réactivé."
                : `L'adhérent sera créé${comptes ? ` et ${comptes} compte${comptes > 1 ? "s" : ""} de l'espace membres ${comptes > 1 ? "seront invités" : "sera invité"} par e-mail` : ""}. Cette décision est définitive.`,
            confirmLabel: "Accepter",
            onConfirm: () => action.mutateAsync({ method: "post", path: `/admin/forms/memberships/${id}/decision`, data: { decision: "ACCEPTEE" }, succes: "Adhésion acceptée" }),
        });
    const refuser = () =>
        confirm({
            title: "Refuser la demande",
            message: "Le motif sera communiqué au demandeur. Cette décision est définitive.",
            danger: true,
            confirmLabel: "Refuser",
            requireReason: { label: "Motif du refus" },
            onConfirm: (motif) => action.mutateAsync({ method: "post", path: `/admin/forms/memberships/${id}/decision`, data: { decision: "REFUSEE", motif }, succes: "Demande refusée" }),
        });
    const piece = (p: DemandeAdhesion["pieces"][number]) =>
        downloadFile(`/admin/forms/memberships/${id}/attachments/${p.id}`, undefined, p.nomFichier).catch((e) => toast.error("Téléchargement impossible", apiError(e).message));

    return (
        <>
            <Drawer
                open
                onClose={onClose}
                width="max-w-3xl"
                title={d.nomDemandeur}
                subtitle={<span className="font-mono">{d.numeroDossier}</span>}
                footer={!termine ? (
                    <>
                        {d.statut !== "VERIFICATION" && <Button variant="secondary" icon={<Search className="size-4" />} onClick={() => etape("VERIFICATION")}>Vérification</Button>}
                        <Button variant="secondary" icon={<MessageSquareWarning className="size-4" />} onClick={complement}>Demander un complément</Button>
                        {d.statut !== "VALIDATION_EN_COURS" && <Button variant="secondary" icon={<ShieldCheck className="size-4" />} onClick={() => etape("VALIDATION_EN_COURS")}>Validation en cours</Button>}
                        <Button variant="outline-danger" icon={<ThumbsDown className="size-4" />} onClick={refuser}>Refuser</Button>
                        <Button icon={<ThumbsUp className="size-4" />} onClick={accepter}>Accepter</Button>
                    </>
                ) : undefined}
            >
                <div className="space-y-6 p-5">
                    <ol className="flex flex-wrap gap-x-1 gap-y-2 text-xs" aria-label="Suivi du dossier">
                        {ETAPES.map((e, i) => {
                            const fait = ETAPES.indexOf(d.statut) >= i;
                            const courant = d.statut === e;
                            return (
                                <li key={e} className="flex items-center gap-1" aria-current={courant ? "step" : undefined}>
                                    {i > 0 && <span className="h-px w-4 bg-line" aria-hidden />}
                                    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-1 font-semibold", courant ? "bg-brand-700 text-white" : fait ? "bg-brand-50 text-brand-700" : "bg-slate-100 text-muted")}>
                                        {fait && !courant && <Check className="size-3" aria-hidden />}{labelOf(STATUTS.adhesion, e)}
                                    </span>
                                </li>
                            );
                        })}
                    </ol>
                    {d.decision && <Alert kind={d.decision === "ACCEPTEE" ? "success" : "error"} title={`Décision : ${labelOf(STATUTS.decision, d.decision)} le ${formatDate(d.dateDecision)}`}>{d.motifDecision ?? (d.adherent ? `Adhérent n° ${d.adherent.numeroAdherent}` : undefined)}</Alert>}
                    {d.statut === "COMPLEMENT_DEMANDE" && ((d.complementPieces?.length ?? 0) > 0 || d.complementDemande) && (
                        <Alert kind="warning" title="Complément demandé">
                            {(d.complementPieces?.length ?? 0) > 0 && (
                                <div>
                                    <p className="font-medium">Documents demandés :</p>
                                    <ul className="mt-1 list-disc pl-5">
                                        {d.complementPieces!.map((p) => <li key={p}>{p}</li>)}
                                    </ul>
                                </div>
                            )}
                            {d.complementDemande && <p className={d.complementPieces?.length ? "mt-2" : ""}><span className="font-medium">Précision :</span> {d.complementDemande}</p>}
                        </Alert>
                    )}

                    <section>
                        <h3 className="mb-1 font-semibold">Demande</h3>
                        <dl className="divide-y divide-line">
                            <InfoRow label="Nature">{labelOf(TYPES.nature, d.nature)}</InfoRow>
                            <InfoRow label="Demandeur">{labelOf(TYPES.demandeur, d.typeDemandeur)}{d.membreHonoraire && <Badge tone="amber" className="ml-2">Membre honoraire</Badge>}</InfoRow>
                            <InfoRow label="Reçue le">{formatDateTime(d.createdAt)}</InfoRow>
                            <InfoRow label="Téléphone / e-mail">{[d.telephone, d.email].filter(Boolean).join(" · ")}</InfoRow>
                            <InfoRow label="Délégation sollicitée">{d.delegationSollicitee?.nom}</InfoRow>
                            {d.delegationDerogatoire && <InfoRow label="Délégation dérogatoire">{`${d.delegationDerogatoire.nom}${d.motifDerogation ? ` — ${d.motifDerogation}` : ""}`}</InfoRow>}
                            {d.traiteePar && <InfoRow label="Dossier suivi par">{`${d.traiteePar.prenoms} ${d.traiteePar.nom}`}</InfoRow>}
                        </dl>
                    </section>

                    {morale ? (
                        <section>
                            <h3 className="mb-1 font-semibold">Personne morale</h3>
                            <dl className="divide-y divide-line">
                                <InfoRow label="Dénomination">{d.denomination}</InfoRow>
                                <InfoRow label="Siège / adresse">{d.siege}</InfoRow>
                                <InfoRow label="Domaine et zone d'intervention">{d.domaineZoneIntervention}</InfoRow>
                                <InfoRow label="N° récépissé / référence légale">{d.numeroRecepisse}</InfoRow>
                                <InfoRow label="Représentant habilité">{[d.representantNom, d.representantFonction, d.representantTelephone, d.representantEmail].filter(Boolean).join(" · ") || "—"}</InfoRow>
                                <InfoRow label="Secrétaire général">{[d.secretaireNom, d.secretaireTelephone, d.secretaireEmail].filter(Boolean).join(" · ") || "—"}</InfoRow>
                                <InfoRow label="Trésorier">{[d.tresorierNom, d.tresorierTelephone, d.tresorierEmail].filter(Boolean).join(" · ") || "—"}</InfoRow>
                            </dl>
                        </section>
                    ) : (
                        <section>
                            <h3 className="mb-1 font-semibold">Personne physique</h3>
                            <p className="mb-2 text-[13px] text-muted">Données personnelles sensibles : à ne pas diffuser.</p>
                            <dl className="divide-y divide-line">
                                <InfoRow label="Nom et prénoms">{`${d.prenoms ?? ""} ${d.nom ?? ""}`}</InfoRow>
                                <InfoRow label="Naissance">{[d.dateNaissance && formatDate(d.dateNaissance), d.lieuNaissance].filter(Boolean).join(" à ") || "—"}</InfoRow>
                                <InfoRow label="Adresse">{[d.quartier, d.commune, d.ville, d.pays].filter(Boolean).join(", ") || "—"}</InfoRow>
                                <InfoRow label="Profession">{d.profession}</InfoRow>
                                <InfoRow label="Catégorie">{[labelOf(TYPES.categoriePersonne, d.categoriePersonne), d.categoriePrecision].filter(Boolean).join(" — ") || "—"}</InfoRow>
                                <InfoRow label="Type de handicap">{d.typeHandicap?.libelle}</InfoRow>
                                <InfoRow label="Aménagements raisonnables">{d.besoinsAmenagement}</InfoRow>
                                {(d.tuteurNom || d.tuteurContact) && <InfoRow label="Parent / tuteur (mineur)">{[d.tuteurNom, d.tuteurContact].filter(Boolean).join(" · ")}</InfoRow>}
                            </dl>
                        </section>
                    )}

                    <section>
                        <h3 className="mb-2 font-semibold">Pièces jointes ({d.pieces.length})</h3>
                        {d.pieces.length ? (
                            <ul className="divide-y divide-line rounded-lg border border-line">
                                {d.pieces.map((p) => (
                                    <li key={p.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                                        <FileText className="size-4 text-brand-600" aria-hidden />
                                        <span className="min-w-0 flex-1"><span className="font-medium">{p.typePiece}</span><span className="block truncate text-xs text-muted">{p.nomFichier} · {formatSize(p.taille)}</span></span>
                                        <Button size="sm" variant="ghost" icon={<Download className="size-4" />} onClick={() => piece(p)}>Télécharger</Button>
                                    </li>
                                ))}
                            </ul>
                        ) : <p className="text-sm text-muted">Aucune pièce jointe.</p>}
                    </section>
                </div>
            </Drawer>
            {dialog}
        </>
    );
}
