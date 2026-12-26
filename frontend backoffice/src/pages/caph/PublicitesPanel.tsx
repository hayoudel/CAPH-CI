import { useState } from "react";
import { Archive, Eye, FilePen, Pencil, Send, Trash2, X } from "lucide-react";
import { STATUTS } from "@/constants";
import { useAction, useListe } from "@/hooks/useApi";
import { useFormulaire } from "@/hooks/useFormulaire";
import { fileUrl } from "@/lib/api";
import { formatDate, toInputDateTime } from "@/lib/format";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { Alert, EmptyState } from "@/components/ui/Feedback";
import { Input, RadioGroup, SearchInput, Select } from "@/components/ui/Field";
import { FileDropzone } from "@/components/ui/FileDropzone";
import { Menu } from "@/components/ui/Menu";
import { Modal, useConfirm } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { Barre, EffacerFiltres, Erreur, Grille } from "@/components/shared";
import type { Publicite, TypePublicite } from "@/types";

const TYPES: { value: TypePublicite; label: string }[] = [
    { value: "IMAGE_TEXTE", label: "Image et texte" },
    { value: "IMAGE_SEULE", label: "Image seule" },
];
const libelleType = (t: TypePublicite) => TYPES.find((x) => x.value === t)?.label ?? t;

const periode = (p: Publicite) => (p.dateDebut || p.dateFin ? `${p.dateDebut ? `Du ${formatDate(p.dateDebut)}` : "Dès la publication"}${p.dateFin ? ` au ${formatDate(p.dateFin)}` : ""}` : "Sans limite");

/** Rendu fidèle du popup tel que le visiteur le voit : carte centrée, croix en haut à droite, bandeau de texte sous l'image. */
export function PopupApercu({ type, imageUrl, texteAlternatif, texte }: { type: TypePublicite; imageUrl: string; texteAlternatif: string; texte: string }) {
    return (
        <div className="rounded-xl bg-slate-900/70 p-6">
            <div className="relative mx-auto w-full max-w-xs overflow-hidden rounded-2xl bg-white shadow-xl">
                {imageUrl ? (
                    <img src={fileUrl(imageUrl)} alt={texteAlternatif} className="block w-full" />
                ) : (
                    <div className="flex aspect-square items-center justify-center bg-slate-100 text-sm text-muted">Image à ajouter</div>
                )}
                <span aria-hidden className="absolute right-2 top-2 flex size-8 items-center justify-center rounded-full bg-white shadow"><X className="size-4" /></span>
                {type === "IMAGE_TEXTE" && <p className="bg-slate-50 px-4 py-4 text-center text-lg font-bold">{texte || <span className="font-normal text-muted">Texte du bandeau…</span>}</p>}
            </div>
        </div>
    );
}

export function PublicitesPanel({ onModifier, onApercu }: { onModifier: (p: Publicite) => void; onApercu: (p: Publicite) => void }) {
    const [q, setQ] = useState("");
    const [filtres, setFiltres] = useState({ statut: "", type: "" });
    const [page, setPage] = useState(1);
    const { data, isLoading, error, refetch } = useListe<Publicite>("/admin/ads", { q, ...filtres, page });
    const action = useAction(["/admin/ads"]);
    const { confirm, dialog } = useConfirm();
    const filtre = (cle: keyof typeof filtres) => (e: React.ChangeEvent<HTMLSelectElement>) => (setFiltres((f) => ({ ...f, [cle]: e.target.value })), setPage(1));

    const changer = (p: Publicite, statut: "publish" | "draft" | "archive") => {
        const libelles = { publish: "Publicité publiée", draft: "Publicité repassée en brouillon", archive: "Publicité archivée" };
        action.mutate({ method: "post", path: `/admin/ads/${p.id}/${statut}`, succes: libelles[statut] });
    };
    const supprimer = (p: Publicite) =>
        confirm({
            title: "Supprimer la publicité",
            message: <>« {p.titre} » sera définitivement supprimée.</>,
            confirmLabel: "Supprimer",
            danger: true,
            onConfirm: () => action.mutateAsync({ method: "delete", path: `/admin/ads/${p.id}`, succes: "Publicité supprimée" }),
        });

    return (
        <Card padded={false}>
            <Barre>
                <SearchInput value={q} onChange={(v) => (setQ(v), setPage(1))} className="sm:w-72" label="Rechercher une publicité" />
                <Select label="Statut" options={STATUTS.publication.filter((o) => o.value !== "PLANIFIEE")} placeholder="Tous" value={filtres.statut} onChange={filtre("statut")} className="sm:w-44" />
                <Select label="Format" options={TYPES} placeholder="Tous" value={filtres.type} onChange={filtre("type")} className="sm:w-48" />
                <EffacerFiltres actif={!!q || Object.values(filtres).some(Boolean)} onClick={() => { setQ(""); setFiltres({ statut: "", type: "" }); setPage(1); }} />
            </Barre>
            {error ? (
                <Erreur erreur={error} onRetry={refetch} />
            ) : (
                <DataTable<Publicite>
                    caption="Publicités"
                    loading={isLoading}
                    rows={data?.items ?? []}
                    onRowClick={onApercu}
                    empty={<EmptyState title="Aucune publicité" description="Créez une publicité avec le bouton « Nouvelle publicité »." />}
                    columns={[
                        { key: "img", header: "Image", render: (p) => <img src={fileUrl(p.imageUrl)} alt="" className="size-12 rounded-md border border-line object-cover" /> },
                        { key: "titre", header: "Titre", render: (p) => <span className="font-medium">{p.titre}</span> },
                        { key: "type", header: "Format", hideOnMobile: true, render: (p) => libelleType(p.type) },
                        { key: "statut", header: "Statut", render: (p) => <StatusBadge options={STATUTS.publication} value={p.statut} /> },
                        { key: "periode", header: "Affichage", hideOnMobile: true, render: (p) => periode(p) },
                    ]}
                    rowActions={(p) => (
                        <Menu
                            label={`Actions pour « ${p.titre} »`}
                            items={[
                                { label: "Aperçu", icon: <Eye className="size-4" />, onClick: () => onApercu(p) },
                                { label: "Modifier", icon: <Pencil className="size-4" />, onClick: () => onModifier(p) },
                                { label: "Publier", icon: <Send className="size-4" />, onClick: () => changer(p, "publish"), hidden: p.statut === "PUBLIEE" },
                                { label: "Repasser en brouillon", icon: <FilePen className="size-4" />, onClick: () => changer(p, "draft"), hidden: p.statut === "BROUILLON" },
                                { label: "Archiver", icon: <Archive className="size-4" />, onClick: () => changer(p, "archive"), hidden: p.statut === "ARCHIVEE" },
                                "separator",
                                { label: "Supprimer", icon: <Trash2 className="size-4" />, danger: true, onClick: () => supprimer(p) },
                            ]}
                        />
                    )}
                />
            )}
            <Pagination meta={data?.meta} onPage={setPage} />
            {dialog}
        </Card>
    );
}

type Mode = "BROUILLON" | "PUBLIEE";

export function FormulairePublicite({ publicite, onClose }: { publicite: Publicite | null; onClose: () => void }) {
    const action = useAction(["/admin/ads"]);
    const p = publicite;
    const f = useFormulaire({
        titre: p?.titre ?? "",
        type: (p?.type ?? "IMAGE_TEXTE") as TypePublicite,
        imageUrl: p?.imageUrl ?? "",
        texteAlternatif: p?.texteAlternatif ?? "",
        texte: p?.texte ?? "",
        lienUrl: p?.lienUrl ?? "",
        libelleLien: p?.libelleLien ?? "",
        mode: (p?.statut === "PUBLIEE" ? "PUBLIEE" : "BROUILLON") as Mode,
        dateDebut: toInputDateTime(p?.dateDebut),
        dateFin: toInputDateTime(p?.dateFin),
        ordre: String(p?.ordre ?? 0),
    });
    const v = f.valeurs;
    const [petite, setPetite] = useState(false);

    const enregistrer = async () => {
        const ok = await f.soumettre(
            () => {
                const corps = {
                    titre: v.titre.trim(), type: v.type, imageUrl: v.imageUrl, texteAlternatif: v.texteAlternatif.trim(),
                    texte: v.type === "IMAGE_TEXTE" ? v.texte.trim() : null,
                    lienUrl: v.lienUrl.trim() || null, libelleLien: v.lienUrl.trim() ? v.libelleLien.trim() || null : null,
                    // Une publicité archivée le reste : on ne change son statut que depuis la liste
                    ...(p?.statut !== "ARCHIVEE" && { statut: v.mode }),
                    dateDebut: v.dateDebut ? new Date(v.dateDebut).toISOString() : null,
                    dateFin: v.dateFin ? new Date(v.dateFin).toISOString() : null,
                    ordre: Number(v.ordre) || 0,
                };
                return p
                    ? action.mutateAsync({ method: "patch", path: `/admin/ads/${p.id}`, data: corps, succes: "Publicité enregistrée", silencieux: true })
                    : action.mutateAsync({ method: "post", path: "/admin/ads", data: corps, succes: "Publicité créée", silencieux: true });
            },
            () => ({
                titre: v.titre.trim().length < 3 ? "Le titre doit contenir au moins 3 caractères." : "",
                imageUrl: !v.imageUrl ? "Ajoutez une image." : "",
                texteAlternatif: v.imageUrl && !v.texteAlternatif.trim() ? "Décrivez l'image pour les personnes qui ne la voient pas." : "",
                texte: v.type === "IMAGE_TEXTE" && !v.texte.trim() ? "Le texte est obligatoire pour ce format." : "",
                lienUrl: v.lienUrl.trim() && !/^(https?:\/\/\S+|\/(?!\/)\S*)$/i.test(v.lienUrl.trim()) ? "Saisissez une adresse http(s) ou un chemin du site commençant par /." : "",
                dateFin: v.dateDebut && v.dateFin && new Date(v.dateFin) <= new Date(v.dateDebut) ? "La date de fin doit être après la date de début." : "",
            }),
        );
        if (ok) onClose();
    };

    return (
        <Modal
            open
            onClose={onClose}
            size="xl"
            title={p ? "Modifier la publicité" : "Nouvelle publicité"}
            footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button onClick={enregistrer} loading={action.isPending}>Enregistrer</Button></>}
        >
            <div className="grid gap-6 md:grid-cols-[1fr_20rem]">
                <div className="space-y-4">
                    {f.erreurGlobale && <Alert kind="error">{f.erreurGlobale}</Alert>}
                    <Input label="Titre interne" required value={v.titre} onChange={(e) => f.set("titre", e.target.value)} error={f.erreurs.titre} maxLength={150} help="Pour retrouver la publicité dans la liste ; non affiché aux visiteurs." data-autofocus />
                    <RadioGroup name="type" label="Format" inline value={v.type} onChange={(t) => f.set("type", t as TypePublicite)} options={TYPES} />
                    {v.imageUrl && <Input label="Texte alternatif" required value={v.texteAlternatif} onChange={(e) => f.set("texteAlternatif", e.target.value)} error={f.erreurs.texteAlternatif} maxLength={300} help="Ce que montre l'image, pour les lecteurs d'écran." />}
                    {v.type === "IMAGE_TEXTE" && <Input label="Texte du bandeau" required value={v.texte} onChange={(e) => f.set("texte", e.target.value)} error={f.erreurs.texte} maxLength={120} help="Une ligne courte affichée sous l'image (120 caractères maximum)." />}
                    <Grille>
                        <Input label="Lien au clic" value={v.lienUrl} onChange={(e) => f.set("lienUrl", e.target.value)} error={f.erreurs.lienUrl} placeholder="https://…" help="Facultatif : page ouverte au clic sur l'annonce." />
                        {p?.statut === "ARCHIVEE" ? (
                            <Alert kind="info">Cette publicité est archivée. Utilisez les actions de la liste pour la republier.</Alert>
                        ) : (
                            <RadioGroup name="mode" label="Publication" inline value={v.mode} onChange={(m) => f.set("mode", m as Mode)} options={[{ value: "BROUILLON", label: "Brouillon" }, { value: "PUBLIEE", label: "Publier" }]} />
                        )}
                    </Grille>
                    {v.lienUrl.trim() && <Input label="Libellé du lien" value={v.libelleLien} onChange={(e) => f.set("libelleLien", e.target.value)} maxLength={80} help="Ex. « Voir l'offre » (lecteurs d'écran)." />}
                    <div className="grid gap-4 sm:grid-cols-3">
                        <Input type="datetime-local" label="Début d'affichage" value={v.dateDebut} onChange={(e) => f.set("dateDebut", e.target.value)} help="Facultatif. Date future = programmé." />
                        <Input type="datetime-local" label="Fin d'affichage" value={v.dateFin} onChange={(e) => f.set("dateFin", e.target.value)} error={f.erreurs.dateFin} help="Facultatif. Sans date, reste affichée." />
                        <Input type="number" min={0} max={9999} label="Ordre d'affichage" value={v.ordre} onChange={(e) => f.set("ordre", e.target.value)} help="La plus petite valeur passe en premier." />
                    </div>
                </div>
                <div className="space-y-4">
                    <div>
                        <p className="mb-2 text-[13px] font-semibold">Aperçu pour le visiteur</p>
                        <PopupApercu type={v.type} imageUrl={v.imageUrl} texteAlternatif={v.texteAlternatif} texte={v.texte} />
                    </div>
                    <div className="space-y-2">
                        <p className="text-[13px] font-semibold">Image <span className="text-danger">*</span></p>
                        {v.imageUrl ? (
                            <div className="flex items-start gap-3">
                                <img src={fileUrl(v.imageUrl)} alt={v.texteAlternatif || "Aperçu de l'image"} onLoad={(e) => setPetite(e.currentTarget.naturalWidth < 480)} className="h-16 w-16 rounded-lg border border-line object-cover" />
                                <Button variant="ghost" size="sm" onClick={() => f.set("imageUrl", "")}>Retirer l'image</Button>
                            </div>
                        ) : (
                            <FileDropzone compact accept="image/jpeg,image/png,image/webp" hint="JPG, PNG ou WebP — carré ou légèrement portrait, 1080 px de large conseillés" onUploaded={(x) => f.set("imageUrl", x.url)} />
                        )}
                        {f.erreurs.imageUrl && <p className="text-[13px] text-danger">{f.erreurs.imageUrl}</p>}
                        {v.imageUrl && petite && <Alert kind="warning">Image petite (moins de 480 px de large) : risque de flou sur le site.</Alert>}
                    </div>
                </div>
            </div>
        </Modal>
    );
}

export function ApercuPublicite({ publicite: p, onClose, onModifier }: { publicite: Publicite; onClose: () => void; onModifier: () => void }) {
    return (
        <Modal open onClose={onClose} size="md" title="Aperçu de la publicité" footer={<><Button variant="secondary" onClick={onClose}>Fermer</Button><Button icon={<Pencil className="size-4" />} onClick={onModifier}>Modifier</Button></>}>
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
                <StatusBadge options={STATUTS.publication} value={p.statut} />
                <span>{libelleType(p.type)}</span>·<span>{periode(p)}</span>
            </div>
            <h3 className="mb-3 mt-2 text-lg font-bold">{p.titre}</h3>
            <PopupApercu type={p.type} imageUrl={p.imageUrl} texteAlternatif={p.texteAlternatif} texte={p.texte ?? ""} />
            {p.lienUrl && <p className="mt-3 text-[13px] text-muted">Au clic : <span className="break-all font-medium text-ink">{p.lienUrl}</span></p>}
        </Modal>
    );
}
