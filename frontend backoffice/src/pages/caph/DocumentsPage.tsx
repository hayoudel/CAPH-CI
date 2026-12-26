import { Fragment, useState, type ReactNode } from "react";
import { Archive, Download, FileText, Pencil, Plus, Send, Trash2 } from "lucide-react";
import { peutModifier, STATUTS } from "@/constants";
import { useAuth } from "@/context/AuthContext";
import { useAction, useListe } from "@/hooks/useApi";
import { useFormulaire } from "@/hooks/useFormulaire";
import { useReferentiels } from "@/hooks/useReferentiels";
import { apiError, downloadFile } from "@/lib/api";
import { formatDate, formatSize } from "@/lib/format";
import { useToast } from "@/context/ToastContext";
import { StatusBadge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { Alert, EmptyState } from "@/components/ui/Feedback";
import { Input, SearchInput, Select, Textarea } from "@/components/ui/Field";
import { FileDropzone } from "@/components/ui/FileDropzone";
import { Menu } from "@/components/ui/Menu";
import { Modal, useConfirm } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { Barre, EffacerFiltres, Erreur, FIL_CAPH, Grille, Page, ValeurHistorique, versChaine } from "@/components/shared";
import type { DocumentItem, FichierEnvoye, StatutPublication, Visibilite } from "@/types";

export default function DocumentsPage() {
    const { user } = useAuth();
    const gestion = peutModifier(user, "documents");
    const [edition, setEdition] = useState<DocumentItem | "nouveau" | null>(null);
    return (
        <Page titre="Documents & Ressources" fil={[FIL_CAPH, { label: "Documents & Ressources" }]} actions={gestion && <Button icon={<Plus className="size-4" />} onClick={() => setEdition("nouveau")}>Ajouter un document</Button>}>
            <ListeDocuments edition={edition} setEdition={setEdition} />
        </Page>
    );
}

/** Années sélectionnables : de l'année prochaine (documents publiés d'avance) jusqu'à 1960, la plus récente en premier. Recalculée à chaque ouverture du formulaire. */
const listeAnnees = () => {
    const max = new Date().getFullYear() + 1;
    return Array.from({ length: max - 1960 + 1 }, (_, i) => ({ value: String(max - i), label: String(max - i) }));
};

/**
 * Liste + formulaire des documents. Réutilisée telle quelle par Cabinet de conseil → Catalogue
 * avec une catégorie imposée (categorieFixe).
 */
export function ListeDocuments({ edition, setEdition, categorieFixe, integre, actionAjout }: { edition: DocumentItem | "nouveau" | null; setEdition: (e: DocumentItem | "nouveau" | null) => void; categorieFixe?: number; integre?: boolean; actionAjout?: ReactNode }) {
    const { user } = useAuth();
    const gestion = peutModifier(user, "documents");
    const toast = useToast();
    const [q, setQ] = useState("");
    const [filtres, setFiltres] = useState({ categorieId: categorieFixe ? String(categorieFixe) : "", statut: "", visibilite: "" });
    const [page, setPage] = useState(1);
    const dq = q; // délai de saisie géré par SearchInput
    const refs = useReferentiels();
    const { data, isLoading, error, refetch } = useListe<DocumentItem>("/admin/documents", { q: dq, ...filtres, page });
    const action = useAction(["/admin/documents"]);
    const { confirm, dialog } = useConfirm();
    const filtre = (cle: keyof typeof filtres) => (e: React.ChangeEvent<HTMLSelectElement>) => (setFiltres((f) => ({ ...f, [cle]: e.target.value })), setPage(1));
    const telecharger = (d: DocumentItem) => downloadFile(`/admin/documents/${d.id}/download`, undefined, d.nomFichier).catch((e) => toast.error("Téléchargement impossible", apiError(e).message));

    // « integre » : affichée dans une carte existante (Cabinet de conseil), sans seconde carte imbriquée
    const Conteneur = integre ? Fragment : Card;
    const propsConteneur = integre ? {} : { padded: false };
    return (
        <>
            <Conteneur {...propsConteneur}>
                <Barre>
                    <SearchInput value={q} onChange={(v) => (setQ(v), setPage(1))} className="sm:w-72" label="Rechercher un document" />
                    {!categorieFixe && <Select label="Catégorie" options={refs.pourFiltre("CATEGORIE_DOCUMENT")} placeholder="Toutes" value={filtres.categorieId} onChange={filtre("categorieId")} className="sm:w-60" />}
                    <Select label="Statut" options={STATUTS.publication.filter((s) => s.value !== "PLANIFIEE")} placeholder="Tous" value={filtres.statut} onChange={filtre("statut")} className="sm:w-40" />
                    <Select label="Accès" options={STATUTS.visibilite} placeholder="Tous" value={filtres.visibilite} onChange={filtre("visibilite")} className="sm:w-48" />
                    {actionAjout}
                    <EffacerFiltres actif={!!(q || filtres.statut || filtres.visibilite || (!categorieFixe && filtres.categorieId))} onClick={() => { setQ(""); setFiltres({ categorieId: categorieFixe ? String(categorieFixe) : "", statut: "", visibilite: "" }); setPage(1); }} />
                </Barre>
                {error ? (
                    <Erreur erreur={error} onRetry={refetch} />
                ) : (
                    <DataTable<DocumentItem>
                        caption="Documents"
                        loading={isLoading}
                        rows={data?.items ?? []}
                        empty={<EmptyState title="Aucun document" />}
                        columns={[
                            { key: "titre", header: "Document", render: (d) => <span className="flex items-start gap-2"><FileText className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden /><span><span className="font-medium">{d.titre}</span><span className="block text-xs text-muted">{d.nomFichier} · {formatSize(d.taille)}</span></span></span> },
                            { key: "cat", header: "Catégorie", hideOnMobile: true, render: (d) => <>{d.categorie.libelle}{!d.categorie.actif && <span className="ml-1 text-xs text-muted">(désactivée)</span>}</> },
                            { key: "acces", header: "Accès", hideOnMobile: true, render: (d) => <StatusBadge options={STATUTS.visibilite} value={d.visibilite} dot={false} /> },
                            { key: "statut", header: "Statut", render: (d) => <StatusBadge options={STATUTS.publication} value={d.statut} /> },
                            { key: "maj", header: "Mis à jour", hideOnMobile: true, render: (d) => formatDate(d.updatedAt) },
                        ]}
                        rowActions={(d) => (
                            <div className="flex items-center justify-end gap-1">
                                <IconButton label={`Télécharger ${d.titre}`} size="sm" onClick={() => telecharger(d)}><Download className="size-4" /></IconButton>
                                {gestion && (
                                    <Menu
                                        label={`Actions pour « ${d.titre} »`}
                                        items={[
                                            { label: "Modifier", icon: <Pencil className="size-4" />, onClick: () => setEdition(d) },
                                            { label: "Publier", icon: <Send className="size-4" />, hidden: d.statut === "PUBLIEE", onClick: () => action.mutate({ method: "patch", path: `/admin/documents/${d.id}`, data: { statut: "PUBLIEE" }, succes: "Document publié" }) },
                                            { label: "Archiver", icon: <Archive className="size-4" />, hidden: d.statut === "ARCHIVEE", onClick: () => action.mutate({ method: "patch", path: `/admin/documents/${d.id}`, data: { statut: "ARCHIVEE" }, succes: "Document archivé" }) },
                                            "separator",
                                            { label: "Supprimer", icon: <Trash2 className="size-4" />, danger: true, onClick: () => confirm({ title: "Supprimer le document", message: <>« {d.titre} » et son fichier seront définitivement supprimés.</>, danger: true, confirmLabel: "Supprimer", onConfirm: () => action.mutateAsync({ method: "delete", path: `/admin/documents/${d.id}`, succes: "Document supprimé" }) }) },
                                        ]}
                                    />
                                )}
                            </div>
                        )}
                    />
                )}
                <Pagination meta={data?.meta} onPage={setPage} />
            </Conteneur>
            {edition && <FormulaireDocument d={edition === "nouveau" ? null : edition} categorieFixe={categorieFixe} onClose={() => setEdition(null)} />}
            {dialog}
        </>
    );
}

function FormulaireDocument({ d, categorieFixe, onClose }: { d: DocumentItem | null; categorieFixe?: number; onClose: () => void }) {
    const refs = useReferentiels();
    const action = useAction(["/admin/documents"]);
    const [fichier, setFichier] = useState<FichierEnvoye | null>(null);
    const f = useFormulaire({
        titre: d?.titre ?? "", description: d?.description ?? "", categorieId: versChaine(d?.categorieId ?? categorieFixe),
        visibilite: (d?.visibilite ?? "PUBLIC") as Visibilite, statut: (d?.statut === "PLANIFIEE" ? "BROUILLON" : (d?.statut ?? "BROUILLON")) as StatutPublication,
        annee: d?.annee ? String(d.annee) : "",
    });
    const v = f.valeurs;
    const enregistrer = async () => {
        const ok = await f.soumettre(
            () => {
                const corps = {
                    ...v, categorieId: Number(v.categorieId), annee: v.annee ? Number(v.annee) : null,
                    ...(fichier && { fichierUrl: fichier.url, nomFichier: fichier.nomFichier, mimeType: fichier.mimeType, taille: fichier.taille }),
                };
                return d
                    ? action.mutateAsync({ method: "patch", path: `/admin/documents/${d.id}`, data: corps, succes: "Document enregistré", silencieux: true })
                    : action.mutateAsync({ method: "post", path: "/admin/documents", data: corps, succes: "Document ajouté", silencieux: true });
            },
            () => ({
                titre: v.titre.trim().length < 2 ? "Le titre est obligatoire." : "",
                categorieId: !v.categorieId ? "Choisissez une catégorie." : "",
                fichierUrl: !d && !fichier ? "Déposez le fichier." : "",
            }),
        );
        if (ok) onClose();
    };
    return (
        <Modal open onClose={onClose} size="lg" title={d ? "Modifier le document" : "Ajouter un document"} footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button onClick={enregistrer} loading={action.isPending}>Enregistrer</Button></>}>
            <div className="space-y-4">
                {f.erreurGlobale && <Alert kind="error">{f.erreurGlobale}</Alert>}
                <div className="space-y-1.5">
                    <p className="text-[13px] font-semibold">Fichier{!d && <span className="ml-0.5 text-red-600" aria-hidden>*</span>}</p>
                    {fichier ? (
                        <p className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm"><FileText className="size-4 text-brand-600" aria-hidden />{fichier.nomFichier} · {formatSize(fichier.taille)}<Button variant="link" className="ml-auto" onClick={() => setFichier(null)}>Changer</Button></p>
                    ) : (
                        <>
                            {d && <p className="text-sm text-muted">Fichier actuel : {d.nomFichier} ({formatSize(d.taille)}). Déposez un fichier pour le remplacer.</p>}
                            <FileDropzone compact prive accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.csv,.zip" hint="PDF, Word, Excel, PowerPoint, CSV ou ZIP — 25 Mo maximum" onUploaded={setFichier} />
                        </>
                    )}
                    {f.erreurs.fichierUrl && <p className="text-[13px] font-medium text-red-600" role="alert">{f.erreurs.fichierUrl}</p>}
                </div>
                <Grille cols={3}>
                    <div className="sm:col-span-2">
                    <Input label="Titre" required value={v.titre} onChange={(e) => f.set("titre", e.target.value)} error={f.erreurs.titre} />
                    </div>
                    <Select label="Année" options={listeAnnees()} placeholder="Non précisée" value={v.annee} onChange={(e) => f.set("annee", e.target.value)} error={f.erreurs.annee} />
                </Grille>
                <Grille cols={3}>
                    <div className="space-y-1.5">
                        <Select label="Catégorie" required options={refs.pourSaisie("CATEGORIE_DOCUMENT", d?.categorieId)} placeholder="Choisir…" value={v.categorieId} onChange={(e) => f.set("categorieId", e.target.value)} error={f.erreurs.categorieId} />
                        <ValeurHistorique visible={!!d && String(d.categorieId) === v.categorieId && refs.estInactif("CATEGORIE_DOCUMENT", d.categorieId)} libelle={d?.categorie.libelle ?? ""} />
                    </div>
                    <Select label="Accès" options={STATUTS.visibilite} value={v.visibilite} onChange={(e) => f.set("visibilite", e.target.value as Visibilite)} help="Membres : visible dans l'espace membres. Interne : personnel CAPH-CI uniquement." />
                    <Select label="Statut" options={STATUTS.publication.filter((s) => s.value !== "PLANIFIEE")} value={v.statut} onChange={(e) => f.set("statut", e.target.value as StatutPublication)} />
                </Grille>
                <Textarea label="Description" rows={3} value={v.description} onChange={(e) => f.set("description", e.target.value)} />
            </div>
        </Modal>
    );
}
