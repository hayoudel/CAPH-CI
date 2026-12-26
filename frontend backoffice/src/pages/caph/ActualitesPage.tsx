import { useState } from "react";
import { Archive, Eye, FilePen, Pencil, Plus, Send, Trash2 } from "lucide-react";
import { STATUTS } from "@/constants";
import { useAction, useListe } from "@/hooks/useApi";
import { useFormulaire } from "@/hooks/useFormulaire";
import { nomOrganisation, useOrganisations, useReferentiels } from "@/hooks/useReferentiels";
import { fileUrl } from "@/lib/api";
import { formatDate, formatDateTime, toInputDateTime } from "@/lib/format";
import { htmlSur } from "@/lib/html";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { Alert, EmptyState } from "@/components/ui/Feedback";
import { Checkbox, Input, RadioGroup, SearchInput, Select, Textarea } from "@/components/ui/Field";
import { FileDropzone } from "@/components/ui/FileDropzone";
import { Menu } from "@/components/ui/Menu";
import { Modal, useConfirm } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { RichTextEditor } from "@/components/ui/RichTextEditor";
import { Barre, EffacerFiltres, Erreur, FIL_CAPH, Grille, Page, ValeurHistorique, versChaine, versId } from "@/components/shared";
import { Tabs } from "@/components/ui/Tabs";
import type { Actualite, Publicite } from "@/types";
import { ApercuPublicite, FormulairePublicite, PublicitesPanel } from "./PublicitesPanel";

export default function ActualitesPage() {
    const [q, setQ] = useState("");
    const [filtres, setFiltres] = useState({ statut: "", categorieId: "", organisation: "" });
    const [page, setPage] = useState(1);
    const [edition, setEdition] = useState<Actualite | "nouvelle" | null>(null);
    const [apercu, setApercu] = useState<Actualite | null>(null);
    const [onglet, setOnglet] = useState<"actualites" | "publicites">("actualites");
    const [pubEdition, setPubEdition] = useState<Publicite | "nouvelle" | null>(null);
    const [pubApercu, setPubApercu] = useState<Publicite | null>(null);
    const dq = q; // délai de saisie géré par SearchInput
    const refs = useReferentiels();
    const orgs = useOrganisations();
    const { data, isLoading, error, refetch } = useListe<Actualite>("/admin/news", { q: dq, ...filtres, page });
    const action = useAction(["/admin/news"]);
    const { confirm, dialog } = useConfirm();
    const filtre = (cle: keyof typeof filtres) => (e: React.ChangeEvent<HTMLSelectElement>) => (setFiltres((f) => ({ ...f, [cle]: e.target.value })), setPage(1));

    const changer = (a: Actualite, statut: "publish" | "draft" | "archive") => {
        const libelles = { publish: "Actualité publiée", draft: "Actualité repassée en brouillon", archive: "Actualité archivée" };
        action.mutate({ method: "post", path: `/admin/news/${a.id}/${statut}`, succes: libelles[statut] });
    };
    const supprimer = (a: Actualite) =>
        confirm({
            title: "Supprimer l'actualité",
            message: <>« {a.titre} » sera définitivement supprimée.</>,
            confirmLabel: "Supprimer",
            danger: true,
            onConfirm: () => action.mutateAsync({ method: "delete", path: `/admin/news/${a.id}`, succes: "Actualité supprimée" }),
        });

    return (
        <Page
            titre="Actualités & Publicités"
            fil={[FIL_CAPH, { label: "Actualités & Publicités" }]}
            actions={
                <>
                    {onglet === "actualites" && <Button icon={<Plus className="size-4" />} onClick={() => setEdition("nouvelle")}>Nouvelle actualité</Button>}
                    {onglet === "publicites" && <Button icon={<Plus className="size-4" />} onClick={() => setPubEdition("nouvelle")}>Nouvelle publicité</Button>}
                </>
            }
        >
            <Tabs
                className="mb-4"
                value={onglet}
                onChange={(id) => setOnglet(id as "actualites" | "publicites")}
                tabs={[{ id: "actualites", label: "Actualités" }, { id: "publicites", label: "Publicités" }]}
            />
            {onglet === "publicites" && <PublicitesPanel onModifier={setPubEdition} onApercu={setPubApercu} />}
            {onglet === "actualites" && <Card padded={false}>
                <Barre>
                    <SearchInput value={q} onChange={(v) => (setQ(v), setPage(1))} className="sm:w-72" label="Rechercher une actualité" />
                    <Select label="Statut" options={STATUTS.publication} placeholder="Tous" value={filtres.statut} onChange={filtre("statut")} className="sm:w-44" />
                    <Select label="Catégorie" options={refs.pourFiltre("CATEGORIE_ACTUALITE")} placeholder="Toutes" value={filtres.categorieId} onChange={filtre("categorieId")} className="sm:w-56" />
                    <Select label="Organisation" options={orgs.filtre} placeholder="Toutes" value={filtres.organisation} onChange={filtre("organisation")} className="sm:w-48" />
                    <EffacerFiltres actif={!!q || Object.values(filtres).some(Boolean)} onClick={() => { setQ(""); setFiltres({ statut: "", categorieId: "", organisation: "" }); setPage(1); }} />
                </Barre>
                {error ? (
                    <Erreur erreur={error} onRetry={refetch} />
                ) : (
                    <DataTable<Actualite>
                        caption="Actualités"
                        loading={isLoading}
                        rows={data?.items ?? []}
                        onRowClick={setApercu}
                        empty={<EmptyState title="Aucune actualité" description="Créez une actualité ou modifiez les filtres." />}
                        columns={[
                            { key: "titre", header: "Titre", render: (a) => <span className="font-medium">{a.titre}</span> },
                            { key: "cat", header: "Catégorie", hideOnMobile: true, render: (a) => <>{a.categorie.libelle}{!a.categorie.actif && <span className="ml-1 text-xs text-muted">(désactivée)</span>}</> },
                            { key: "org", header: "Organisation", hideOnMobile: true, render: (a) => nomOrganisation(a.adherent) },
                            { key: "statut", header: "Statut", render: (a) => <StatusBadge options={STATUTS.publication} value={a.statut} /> },
                            { key: "date", header: "Publication", hideOnMobile: true, render: (a) => (a.statut === "PLANIFIEE" ? `Prévue le ${formatDate(a.datePlanifiee)}` : formatDate(a.datePublication)) },
                        ]}
                        rowActions={(a) => (
                            <Menu
                                label={`Actions pour « ${a.titre} »`}
                                items={[
                                    { label: "Aperçu", icon: <Eye className="size-4" />, onClick: () => setApercu(a) },
                                    { label: "Modifier", icon: <Pencil className="size-4" />, onClick: () => setEdition(a) },
                                    { label: "Publier", icon: <Send className="size-4" />, onClick: () => changer(a, "publish"), hidden: a.statut === "PUBLIEE" },
                                    { label: "Repasser en brouillon", icon: <FilePen className="size-4" />, onClick: () => changer(a, "draft"), hidden: a.statut === "BROUILLON" },
                                    { label: "Archiver", icon: <Archive className="size-4" />, onClick: () => changer(a, "archive"), hidden: a.statut === "ARCHIVEE" },
                                    "separator",
                                    { label: "Supprimer", icon: <Trash2 className="size-4" />, danger: true, onClick: () => supprimer(a) },
                                ]}
                            />
                        )}
                    />
                )}
                <Pagination meta={data?.meta} onPage={setPage} />
            </Card>}
            {pubEdition && <FormulairePublicite publicite={pubEdition === "nouvelle" ? null : pubEdition} onClose={() => setPubEdition(null)} />}
            {pubApercu && <ApercuPublicite publicite={pubApercu} onClose={() => setPubApercu(null)} onModifier={() => (setPubEdition(pubApercu), setPubApercu(null))} />}
            {edition && <FormulaireActualite actualite={edition === "nouvelle" ? null : edition} onClose={() => setEdition(null)} />}
            {apercu && <Apercu actualite={apercu} onClose={() => setApercu(null)} onModifier={() => (setEdition(apercu), setApercu(null))} />}
            {dialog}
        </Page>
    );
}

type Mode = "BROUILLON" | "PUBLIEE" | "PLANIFIEE";

function FormulaireActualite({ actualite, onClose }: { actualite: Actualite | null; onClose: () => void }) {
    const refs = useReferentiels();
    const action = useAction(["/admin/news"]);
    const a = actualite;
    const f = useFormulaire({
        titre: a?.titre ?? "",
        resume: a?.resume ?? "",
        contenu: a?.contenu ?? "",
        imageUrl: a?.imageUrl ?? "",
        texteAlternatif: a?.texteAlternatif ?? "",
        categorieId: versChaine(a?.categorieId),
        domaineId: versChaine(a?.domaineId),
        adherentId: versChaine(a?.adherentId),
        mode: (a?.statut === "ARCHIVEE" ? "BROUILLON" : (a?.statut ?? "BROUILLON")) as Mode,
        datePlanifiee: toInputDateTime(a?.datePlanifiee),
        misEnAvant: a?.misEnAvant ?? false,
    });
    const v = f.valeurs;

    const enregistrer = async () => {
        const ok = await f.soumettre(
            () => {
                const corps = {
                    titre: v.titre.trim(), resume: v.resume, contenu: v.contenu, imageUrl: v.imageUrl || null, texteAlternatif: v.texteAlternatif,
                    categorieId: Number(v.categorieId), domaineId: versId(v.domaineId), adherentId: versId(v.adherentId), misEnAvant: v.misEnAvant,
                    // L'archivage d'un contenu existant ne se modifie pas depuis ce formulaire
                    ...(a?.statut !== "ARCHIVEE" && { statut: v.mode }),
                    datePlanifiee: v.mode === "PLANIFIEE" && v.datePlanifiee ? new Date(v.datePlanifiee).toISOString() : null,
                };
                return a
                    ? action.mutateAsync({ method: "patch", path: `/admin/news/${a.id}`, data: corps, succes: "Actualité enregistrée", silencieux: true })
                    : action.mutateAsync({ method: "post", path: "/admin/news", data: corps, succes: "Actualité créée", silencieux: true });
            },
            () => ({
                titre: v.titre.trim().length < 3 ? "Le titre doit contenir au moins 3 caractères." : "",
                contenu: !v.contenu.replace(/<[^>]+>/g, "").trim() ? "Le contenu est obligatoire." : "",
                categorieId: !v.categorieId ? "Choisissez une catégorie." : "",
                datePlanifiee: v.mode === "PLANIFIEE" && !v.datePlanifiee ? "Indiquez la date de publication programmée." : "",
                texteAlternatif: v.imageUrl && !v.texteAlternatif.trim() ? "Décrivez l'image pour les personnes qui ne la voient pas." : "",
            }),
        );
        if (ok) onClose();
    };

    return (
        <Modal
            open
            onClose={onClose}
            size="lg"
            title={a ? "Modifier l'actualité" : "Nouvelle actualité"}
            footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button onClick={enregistrer} loading={action.isPending}>Enregistrer</Button></>}
        >
            <div className="space-y-4">
                {f.erreurGlobale && <Alert kind="error">{f.erreurGlobale}</Alert>}
                <Input label="Titre" required value={v.titre} onChange={(e) => f.set("titre", e.target.value)} error={f.erreurs.titre} maxLength={200} data-autofocus />
                <Textarea label="Résumé" value={v.resume} onChange={(e) => f.set("resume", e.target.value)} rows={2} maxLength={400} showCount />
                <RichTextEditor compact label="Contenu" required value={v.contenu} onChange={(h) => f.set("contenu", h)} error={f.erreurs.contenu} />
                <Grille>
                    <div className="space-y-1.5">
                        <Select label="Catégorie" required options={refs.pourSaisie("CATEGORIE_ACTUALITE", a?.categorieId)} placeholder="Choisir…" value={v.categorieId} onChange={(e) => f.set("categorieId", e.target.value)} error={f.erreurs.categorieId} />
                        <ValeurHistorique visible={!!a && String(a.categorieId) === v.categorieId && refs.estInactif("CATEGORIE_ACTUALITE", a.categorieId)} libelle={a?.categorie.libelle ?? ""} />
                    </div>
                    <div className="space-y-1.5">
                        <Select label="Domaine d'intervention" options={refs.domainesSaisie(a?.domaineId)} placeholder="Aucun" value={v.domaineId} onChange={(e) => f.set("domaineId", e.target.value)} />
                        <ValeurHistorique visible={!!a?.domaineId && String(a.domaineId) === v.domaineId && refs.domaineInactif(a.domaineId)} libelle={a?.domaine?.titre ?? ""} />
                    </div>
                </Grille>
                {v.imageUrl ? (
                    <Grille>
                        <div className="space-y-2">
                            <p className="text-[13px] font-semibold">Image</p>
                            <div className="flex items-center gap-3">
                                <img src={fileUrl(v.imageUrl)} alt={v.texteAlternatif || "Aperçu de l'image"} className="h-16 w-24 rounded-lg border border-line object-cover" />
                                <Button variant="ghost" size="sm" onClick={() => f.set("imageUrl", "")}>Retirer l'image</Button>
                            </div>
                        </div>
                        {v.imageUrl && <Input label="Texte alternatif" required value={v.texteAlternatif} onChange={(e) => f.set("texteAlternatif", e.target.value)} error={f.erreurs.texteAlternatif} help="Ce que montre l'image, pour les lecteurs d'écran." />}
                    </Grille>
                ) : (
                    <div className="space-y-2">
                        <p className="text-[13px] font-semibold">Image</p>
                        <FileDropzone compact accept="image/jpeg,image/png,image/webp" hint="JPG, PNG ou WebP — 25 Mo maximum" onUploaded={(x) => f.set("imageUrl", x.url)} />
                    </div>
                )}
                <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
                    {a?.statut === "ARCHIVEE" ? (
                        <Alert kind="info">Cette actualité est archivée. Utilisez les actions de la liste pour la republier.</Alert>
                    ) : (
                    <RadioGroup
                        name="mode"
                        label="Publication"
                        inline
                        value={v.mode}
                        onChange={(m) => f.set("mode", m as Mode)}
                        options={[
                            { value: "BROUILLON", label: "Brouillon" },
                            { value: "PUBLIEE", label: "Publier maintenant" },
                            { value: "PLANIFIEE", label: "Programmer" },
                        ]}
                    />
                    )}
                    {v.mode === "PLANIFIEE" && a?.statut !== "ARCHIVEE" && <div className="min-w-[12.5rem] max-w-64 flex-1"><Input type="datetime-local" label="Date de publication programmée" required value={v.datePlanifiee} onChange={(e) => f.set("datePlanifiee", e.target.value)} error={f.erreurs.datePlanifiee} /></div>}
                </div>
                <Checkbox label="Mettre en avant sur la page d'accueil" checked={v.misEnAvant} onChange={(c) => f.set("misEnAvant", c)} />
            </div>
        </Modal>
    );
}

function Apercu({ actualite: a, onClose, onModifier }: { actualite: Actualite; onClose: () => void; onModifier: () => void }) {
    return (
        <Modal open onClose={onClose} size="lg" title="Aperçu de l'actualité" footer={<><Button variant="secondary" onClick={onClose}>Fermer</Button><Button icon={<Pencil className="size-4" />} onClick={onModifier}>Modifier</Button></>}>
            <article>
                <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
                    <StatusBadge options={STATUTS.publication} value={a.statut} />
                    <span>{a.categorie.libelle}</span>·<span>{nomOrganisation(a.adherent)}</span>
                    {a.statut === "PLANIFIEE" ? <span>· prévue le {formatDateTime(a.datePlanifiee)}</span> : a.datePublication && <span>· {formatDate(a.datePublication)}</span>}
                </div>
                <h3 className="mt-2 text-2xl font-bold">{a.titre}</h3>
                {a.imageUrl && <img src={fileUrl(a.imageUrl)} alt={a.texteAlternatif ?? ""} className="mt-4 max-h-80 w-full rounded-lg object-cover" />}
                {a.resume && <p className="mt-4 text-[17px] font-medium">{a.resume}</p>}
                <div className="prose-content mt-4" dangerouslySetInnerHTML={htmlSur(a.contenu)} />
            </article>
        </Modal>
    );
}
