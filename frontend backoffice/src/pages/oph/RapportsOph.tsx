import { useState } from "react";
import { BookOpenCheck, CheckCircle2, Download, FileText, MessageSquareWarning, Paperclip } from "lucide-react";
import { peutModifier, STATUTS, TYPES } from "@/constants";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { useAction, useDonnee, useListe } from "@/hooks/useApi";
import { apiError, downloadFile } from "@/lib/api";
import { formatDate, formatDateTime, formatSize } from "@/lib/format";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { InfoRow } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { Alert, EmptyState } from "@/components/ui/Feedback";
import { Select } from "@/components/ui/Field";
import { Drawer, useConfirm } from "@/components/ui/Modal";
import { VueDetail } from "./VueDetail";
import { Pagination } from "@/components/ui/Pagination";
import { Barre, Erreur } from "@/components/shared";
import type { Rapport } from "@/types";

/** Onglet « Rapports » de l'OPH sélectionnée dans l'Espace OPH. */
export function RapportsOph({ adherentId }: { adherentId: number }) {
    const [filtres, setFiltres] = useState({ statut: "", type: "" });
    const [page, setPage] = useState(1);
    const [detail, setDetail] = useState<number | null>(null);
    const { data, isLoading, error, refetch } = useListe<Rapport>("/admin/reports", { adherentId, ...filtres, page, limit: 10 });
    const filtre = (cle: keyof typeof filtres) => (e: React.ChangeEvent<HTMLSelectElement>) => (setFiltres((f) => ({ ...f, [cle]: e.target.value })), setPage(1));

    return (
        <>
            <Barre>
                <Select label="Statut" options={STATUTS.rapport} placeholder="Tous" value={filtres.statut} onChange={filtre("statut")} className="sm:w-48" />
                <Select label="Type" options={TYPES.rapport} placeholder="Tous" value={filtres.type} onChange={filtre("type")} className="sm:w-48" />
            </Barre>
            {error ? (
                <Erreur erreur={error} onRetry={refetch} />
            ) : (
                <DataTable<Rapport>
                    caption="Rapports de l'OPH"
                    loading={isLoading}
                    rows={data?.items ?? []}
                    onRowClick={(r) => setDetail(r.id)}
                    empty={<EmptyState title="Aucun rapport" description="Cette OPH n'a transmis aucun rapport pour ces critères." />}
                    columns={[
                        { key: "titre", header: "Rapport", render: (r) => <span><span className="font-medium">{r.titre}</span><span className="block text-xs text-muted">Période : {r.periode}</span></span> },
                        { key: "type", header: "Type", hideOnMobile: true, render: (r) => TYPES.rapport.find((t) => t.value === r.type)?.label },
                        { key: "par", header: "Transmis par", hideOnMobile: true, render: (r) => (r.soumisPar ? `${r.soumisPar.prenoms} ${r.soumisPar.nom}` : "—") },
                        { key: "recu", header: "Reçu le", hideOnMobile: true, render: (r) => formatDate(r.createdAt) },
                        { key: "statut", header: "Statut", render: (r) => <StatusBadge options={STATUTS.rapport} value={r.statut} /> },
                    ]}
                />
            )}
            <Pagination meta={data?.meta} onPage={setPage} />
            <Drawer open={detail !== null} onClose={() => setDetail(null)} width="max-w-3xl" title="Détail du rapport">
                {detail !== null && <DetailRapport key={detail} id={detail} onClose={() => setDetail(null)} />}
            </Drawer>
        </>
    );
}

function DetailRapport({ id, onClose }: { id: number; onClose: () => void }) {
    const { user } = useAuth();
    const toast = useToast();
    const gestion = peutModifier(user, "rapports");
    const { data: r } = useDonnee<Rapport>(`/admin/reports/${id}`);
    const action = useAction(["/admin/reports", "/admin/oph"]);
    const { confirm, dialog } = useConfirm();
    if (!r) return null;
    const telecharger = (chemin: string, nom: string) => downloadFile(chemin, undefined, nom).catch((e) => toast.error("Téléchargement impossible", apiError(e).message));
    const traiter = (statut: "EN_LECTURE" | "VALIDE" | "A_COMPLETER", commentaire?: string, succes?: string) =>
        action.mutateAsync({ method: "post", path: `/admin/reports/${r.id}/review`, data: { statut, ...(commentaire ? { commentaire } : {}) }, succes });

    const valider = () =>
        confirm({
            title: "Valider le rapport",
            message: <>« {r.titre} » sera marqué comme validé. L'OPH sera prévenue par e-mail.</>,
            confirmLabel: "Valider",
            onConfirm: () => traiter("VALIDE", undefined, "Rapport validé"),
        });
    const completer = () =>
        confirm({
            title: "Demander un complément",
            message: <>Le rapport repasse à l'OPH, qui pourra le modifier. Votre message lui est envoyé par e-mail.</>,
            confirmLabel: "Envoyer la demande",
            requireReason: { label: "Ce qu'il faut compléter", placeholder: "Ex. : ajoutez la liste des bénéficiaires et les pièces justificatives." },
            onConfirm: (motif) => traiter("A_COMPLETER", motif, "Complément demandé à l'OPH"),
        });

    const modifiable = gestion && r.statut !== "VALIDE";
    return (
        <>
            <VueDetail
                onRetour={onClose}
                titre={r.titre}
                statut={<StatusBadge options={STATUTS.rapport} value={r.statut} />}
                actions={
                    modifiable ? (
                        <>
                            {r.statut === "SOUMIS" && <Button variant="secondary" icon={<BookOpenCheck className="size-4" />} onClick={() => traiter("EN_LECTURE", undefined, "Rapport pris en lecture")}>Prendre en lecture</Button>}
                            <Button variant="outline-danger" icon={<MessageSquareWarning className="size-4" />} onClick={completer}>Demander un complément</Button>
                            <Button icon={<CheckCircle2 className="size-4" />} onClick={valider}>Valider</Button>
                        </>
                    ) : undefined
                }
            >
                <>
                    {!gestion && <Alert kind="info">Votre rôle permet de consulter ce rapport, pas de le traiter.</Alert>}
                    {r.statut === "A_COMPLETER" && r.commentaire && <Alert kind="warning" title="Complément demandé">{r.commentaire}</Alert>}
                    {r.statut === "VALIDE" && <Alert kind="success" title="Rapport validé">{`Le ${formatDateTime(r.traiteLe)}${r.traitePar ? ` par ${r.traitePar.prenoms} ${r.traitePar.nom}` : ""}.`}</Alert>}
                    <dl className="divide-y divide-line">
                        <InfoRow label="OPH">{r.adherent.denomination}{r.adherent.sigle ? ` (${r.adherent.sigle})` : ""}</InfoRow>
                        <InfoRow label="Délégations de l'OPH">{r.adherent.delegationsOph.map((d) => d.nom).join(", ") || "—"}</InfoRow>
                        <InfoRow label="Type">{TYPES.rapport.find((t) => t.value === r.type)?.label}</InfoRow>
                        <InfoRow label="Période">{r.periode}</InfoRow>
                        <InfoRow label="Transmis par">{r.soumisPar ? `${r.soumisPar.prenoms} ${r.soumisPar.nom}` : "—"}</InfoRow>
                        <InfoRow label="Reçu le">{formatDateTime(r.createdAt)}</InfoRow>
                        <InfoRow label="Dernière mise à jour">{formatDateTime(r.updatedAt)}</InfoRow>
                    </dl>
                    {r.description && <p className="whitespace-pre-line text-sm">{r.description}</p>}
                    <div>
                        <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><Paperclip className="size-4" aria-hidden />Fichiers</h3>
                        <ul className="divide-y divide-line rounded-lg border border-line">
                            {[{ id: 0, nomFichier: r.nomFichier, taille: r.taille, chemin: `/admin/reports/${r.id}/download`, principal: true }, ...r.piecesJointes.map((p) => ({ ...p, chemin: `/admin/reports/${r.id}/attachments/${p.id}/download`, principal: false }))].map((f) => (
                                <li key={`${f.principal}-${f.id}`} className="flex items-center gap-3 px-3 py-2 text-sm">
                                    <FileText className="size-4 shrink-0 text-brand-600" aria-hidden />
                                    <span className="min-w-0 flex-1 truncate">{f.principal ? <strong>Rapport : </strong> : "Annexe : "}{f.nomFichier} <span className="text-xs text-muted">· {formatSize(f.taille)}</span></span>
                                    <Button variant="secondary" size="sm" icon={<Download className="size-4" />} onClick={() => telecharger(f.chemin, f.nomFichier)}>Télécharger</Button>
                                </li>
                            ))}
                        </ul>
                    </div>
                </>
            </VueDetail>
            {dialog}
        </>
    );
}
