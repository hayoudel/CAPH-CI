import { useState } from "react";
import { ImageOff, Images, Pencil, Play, Plus, Trash2 } from "lucide-react";
import { peutModifier, STATUTS } from "@/constants";
import { useAuth } from "@/context/AuthContext";
import { useAction, useDonnee, useListe } from "@/hooks/useApi";
import { useFormulaire } from "@/hooks/useFormulaire";
import { fileUrl } from "@/lib/api";
import { formatDate, formatSize, toInputDate } from "@/lib/format";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, InfoRow } from "@/components/ui/Card";
import { Alert, EmptyState, Skeleton } from "@/components/ui/Feedback";
import { Input, RadioGroup, SearchInput, Select, Textarea } from "@/components/ui/Field";
import { FileDropzone } from "@/components/ui/FileDropzone";
import { Modal, useConfirm } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { Tabs } from "@/components/ui/Tabs";
import { Barre, EffacerFiltres, Erreur, FIL_CAPH, Grille, Page, versChaine, versId } from "@/components/shared";
import type { Album, Media, StatutPublication } from "@/types";
import { ApercuVideo, LecteurVideo } from "@/components/ui/LecteurVideo";

/** Vignette avec état de remplacement si le média est indisponible. */
function Vignette({ m, className }: { m: Media; className?: string }) {
    if (m.type === "VIDEO") return <ApercuVideo url={m.url} miniatureUrl={m.miniatureUrl} titre={m.titre} className={className} secours={<VignetteImage m={m} className={className} />} />;
    return <VignetteImage m={m} className={className} />;
}

function VignetteImage({ m, className }: { m: Media; className?: string }) {
    const [ko, setKo] = useState(false);
    const src = m.type === "PHOTO" ? fileUrl(m.url) : m.miniatureUrl ? fileUrl(m.miniatureUrl) : null;
    if (ko || !src)
        return (
            <div className={`flex flex-col items-center justify-center gap-1 bg-slate-100 text-muted ${className}`} role="img" aria-label={ko ? `Média indisponible : ${m.texteAlternatif || m.titre}` : m.texteAlternatif || m.titre}>
                {ko ? <ImageOff className="size-7" aria-hidden /> : <Play className="size-7" aria-hidden />}
                <span className="text-xs">{ko ? "Média indisponible" : "Vidéo"}</span>
            </div>
        );
    return <img src={src} alt={m.texteAlternatif || m.titre} onError={() => setKo(true)} loading="lazy" className={`object-cover ${className}`} />;
}

export default function MediathequePage() {
    const { user } = useAuth();
    const gestion = peutModifier(user, "mediatheque");
    const [onglet, setOnglet] = useState<"PHOTO" | "VIDEO" | "albums">("PHOTO");
    const [q, setQ] = useState("");
    const [albumId, setAlbumId] = useState("");
    const [page, setPage] = useState(1);
    const [apercu, setApercu] = useState<Media | null>(null);
    const [edition, setEdition] = useState<Media | "nouveau" | null>(null);
    const [editionAlbum, setEditionAlbum] = useState<Album | "nouveau" | null>(null);
    const dq = q; // délai de saisie géré par SearchInput
    const { data: albums } = useDonnee<Album[]>("/admin/media-library/albums");
    const { data, isLoading, error, refetch } = useListe<Media>("/admin/media-library/media", { type: onglet, q: dq, albumId, page, limit: 24 }, onglet !== "albums");
    const action = useAction(["/admin/media-library"]);
    const { confirm, dialog } = useConfirm();

    return (
        <Page
            titre="Médiathèque"
            fil={[FIL_CAPH, { label: "Médiathèque" }]}
            actions={gestion && (onglet === "albums"
                ? <Button icon={<Plus className="size-4" />} onClick={() => setEditionAlbum("nouveau")}>Nouvelle galerie</Button>
                : <Button icon={<Plus className="size-4" />} onClick={() => setEdition("nouveau")}>Ajouter {onglet === "PHOTO" ? "une photo" : "une vidéo"}</Button>)}
        >
            <Card padded={false}>
                <div className="px-4 pt-2">
                    <Tabs value={onglet} onChange={(t) => (setOnglet(t as typeof onglet), setPage(1))} tabs={[{ id: "PHOTO", label: "Photos" }, { id: "VIDEO", label: "Vidéos" }, { id: "albums", label: "Galeries", count: albums?.length }]} />
                </div>
                {onglet === "albums" ? (
                    !albums?.length ? <EmptyState title="Aucune galerie" description="Les galeries regroupent les photos et vidéos d'un projet, d'une activité ou d'une cérémonie." /> : (
                        <ul className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
                            {albums.map((a) => (
                                <li key={a.id} className="card overflow-hidden">
                                    {a.couvertureUrl ? <img src={fileUrl(a.couvertureUrl)} alt="" className="h-36 w-full object-cover" /> : <div className="flex h-36 items-center justify-center bg-slate-100 text-muted"><Images className="size-8" aria-hidden /></div>}
                                    <div className="p-4">
                                        <p className="font-semibold">{a.titre}</p>
                                        <p className="text-sm text-muted">{a._count.medias} média{a._count.medias > 1 ? "s" : ""}{a.date ? ` · ${formatDate(a.date)}` : ""}{a.projet ? ` · ${a.projet.titre}` : ""}</p>
                                        <div className="mt-3 flex flex-wrap items-center gap-2">
                                            <StatusBadge options={STATUTS.publication} value={a.statut} />
                                            <Button size="sm" variant="ghost" onClick={() => (setOnglet("PHOTO"), setAlbumId(String(a.id)))}>Voir les médias</Button>
                                            {gestion && <Button size="sm" variant="ghost" icon={<Pencil className="size-4" />} onClick={() => setEditionAlbum(a)}>Modifier</Button>}
                                        </div>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )
                ) : (
                    <>
                        <Barre>
                            <SearchInput value={q} onChange={(v) => (setQ(v), setPage(1))} className="sm:w-72" label="Rechercher un média" />
                            <Select label="Galerie" options={(albums ?? []).map((a) => ({ value: String(a.id), label: a.titre }))} placeholder="Toutes" value={albumId} onChange={(e) => (setAlbumId(e.target.value), setPage(1))} className="sm:w-64" />
                            <EffacerFiltres actif={!!(q || albumId)} onClick={() => { setQ(""); setAlbumId(""); setPage(1); }} />
                        </Barre>
                        {error ? (
                            <Erreur erreur={error} onRetry={refetch} />
                        ) : isLoading && !data ? (
                            <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="aspect-[4/3]" />)}</div>
                        ) : !data?.items.length ? (
                            <EmptyState title={onglet === "PHOTO" ? "Aucune photo" : "Aucune vidéo"} />
                        ) : (
                            <ul className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4">
                                {data.items.map((m) => (
                                    <li key={m.id}>
                                        <button onClick={() => setApercu(m)} className="group block w-full overflow-hidden rounded-lg border border-line text-left">
                                            <Vignette m={m} className="aspect-[4/3] w-full transition-transform group-hover:scale-[1.02]" />
                                            <span className="block truncate px-2.5 py-2 text-sm font-medium">{m.titre}</span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                        <Pagination meta={data?.meta} onPage={setPage} />
                    </>
                )}
            </Card>

            {apercu && (
                <Modal
                    open
                    onClose={() => setApercu(null)}
                    size="lg"
                    title={apercu.titre}
                    footer={gestion ? (
                        <>
                            <Button variant="outline-danger" icon={<Trash2 className="size-4" />} onClick={() => confirm({ title: "Supprimer le média", message: <>« {apercu.titre} » sera définitivement supprimé.</>, danger: true, confirmLabel: "Supprimer", onConfirm: () => action.mutateAsync({ method: "delete", path: `/admin/media-library/media/${apercu.id}`, succes: "Média supprimé" }).then(() => setApercu(null)) })}>Supprimer</Button>
                            <Button icon={<Pencil className="size-4" />} onClick={() => (setEdition(apercu), setApercu(null))}>Modifier</Button>
                        </>
                    ) : undefined}
                >
                    {apercu.type === "VIDEO" ? (
                        <LecteurVideo url={apercu.url} titre={apercu.titre} sousTitresUrl={apercu.sousTitresUrl} mimeType={apercu.mimeType} miniatureUrl={apercu.miniatureUrl} />
                    ) : (
                        <Vignette m={apercu} className="max-h-[60vh] w-full rounded-lg object-contain" />
                    )}
                    <dl className="mt-4 divide-y divide-line">
                        <InfoRow label="Texte alternatif">{apercu.texteAlternatif || "—"}</InfoRow>
                        <InfoRow label="Légende">{apercu.legende}</InfoRow>
                        <InfoRow label="Galerie">{apercu.album?.titre}</InfoRow>
                        {apercu.type === "VIDEO" && <InfoRow label="Sous-titres">{apercu.sousTitresUrl ? <Badge tone="green">Disponibles</Badge> : <Badge tone="amber">À ajouter</Badge>}</InfoRow>}
                        <InfoRow label="Fichier">{`${apercu.mimeType} · ${formatSize(apercu.taille)}`}</InfoRow>
                        <InfoRow label="Ajouté le">{formatDate(apercu.createdAt)}{apercu.auteur ? ` par ${apercu.auteur.prenoms} ${apercu.auteur.nom}` : ""}</InfoRow>
                    </dl>
                </Modal>
            )}
            {edition && <FormulaireMedia m={edition === "nouveau" ? null : edition} typeDefaut={onglet === "VIDEO" ? "VIDEO" : "PHOTO"} albums={albums ?? []} onClose={() => setEdition(null)} />}
            {editionAlbum && <FormulaireAlbum a={editionAlbum === "nouveau" ? null : editionAlbum} onClose={() => setEditionAlbum(null)} />}
            {dialog}
        </Page>
    );
}

function FormulaireMedia({ m, typeDefaut, albums, onClose }: { m: Media | null; typeDefaut: "PHOTO" | "VIDEO"; albums: Album[]; onClose: () => void }) {
    const action = useAction(["/admin/media-library"]);
    const [source, setSource] = useState<"fichier" | "lien">(m && !m.url.startsWith("/uploads/") ? "lien" : "fichier");
    const f = useFormulaire({
        type: (m?.type ?? typeDefaut) as "PHOTO" | "VIDEO", titre: m?.titre ?? "", url: m?.url ?? "", mimeType: m?.mimeType ?? "", taille: m?.taille ?? 0,
        miniatureUrl: m?.miniatureUrl ?? "", texteAlternatif: m?.texteAlternatif ?? "", legende: m?.legende ?? "", sousTitresUrl: m?.sousTitresUrl ?? "",
        albumId: versChaine(m?.albumId),
    });
    const v = f.valeurs;
    const enregistrer = async () => {
        const ok = await f.soumettre(
            () => {
                const corps = { ...v, albumId: versId(v.albumId), miniatureUrl: v.miniatureUrl || null, sousTitresUrl: v.sousTitresUrl || null, mimeType: v.mimeType || "video/externe" };
                return m
                    ? action.mutateAsync({ method: "patch", path: `/admin/media-library/media/${m.id}`, data: corps, succes: "Média enregistré", silencieux: true })
                    : action.mutateAsync({ method: "post", path: "/admin/media-library/media", data: corps, succes: "Média ajouté", silencieux: true });
            },
            () => ({
                titre: v.titre.trim().length < 2 ? "Le titre est obligatoire." : "",
                url: !v.url ? (source === "lien" ? "Indiquez le lien de la vidéo." : "Déposez le fichier.") : source === "lien" && !/^https:\/\//.test(v.url) ? "Le lien doit commencer par https://" : "",
                legende: v.legende.trim().length < 2 ? "La légende est obligatoire." : "",
            }),
        );
        if (ok) onClose();
    };
    const photo = v.type === "PHOTO";
    return (
        <Modal open onClose={onClose} size="lg" title={m ? "Modifier le média" : photo ? "Ajouter une photo" : "Ajouter une vidéo"} footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button onClick={enregistrer} loading={action.isPending}>Enregistrer</Button></>}>
            <div className="space-y-4">
                {f.erreurGlobale && <Alert kind="error">{f.erreurGlobale}</Alert>}
                <div className="flex flex-wrap gap-x-8 gap-y-3">
                    {!m && <RadioGroup name="type" label="Type" inline value={v.type} onChange={(t) => (f.set("type", t as "PHOTO" | "VIDEO"), f.set("url", ""))} options={[{ value: "PHOTO", label: "Photo" }, { value: "VIDEO", label: "Vidéo" }]} />}
                    {!photo && <RadioGroup name="source" label="Source" inline value={source} onChange={(s) => (setSource(s as "fichier" | "lien"), f.set("url", ""))} options={[{ value: "fichier", label: "Fichier MP4 / WebM" }, { value: "lien", label: "Lien (YouTube…)" }]} />}
                </div>
                {source === "lien" && !photo ? (
                    <Input label="Lien de la vidéo" type="url" placeholder="https://…" value={v.url} onChange={(e) => f.set("url", e.target.value)} error={f.erreurs.url} />
                ) : v.url ? (
                    <p className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm">Fichier déposé · {formatSize(v.taille)}<Button variant="link" className="ml-auto" onClick={() => f.set("url", "")}>Remplacer</Button></p>
                ) : (
                    <div>
                        <FileDropzone accept={photo ? "image/jpeg,image/png,image/webp" : "video/mp4,video/webm"} onUploaded={(x) => (f.set("url", x.url), f.set("mimeType", x.mimeType), f.set("taille", x.taille), !v.titre && f.set("titre", x.nomFichier.replace(/\.[^.]+$/, "")))} />
                        {f.erreurs.url && <p className="mt-1 text-[13px] font-medium text-red-600" role="alert">{f.erreurs.url}</p>}
                    </div>
                )}
                <Grille>
                    <Input label="Titre" required value={v.titre} onChange={(e) => f.set("titre", e.target.value)} error={f.erreurs.titre} />
                    <Select label="Galerie" options={albums.map((a) => ({ value: String(a.id), label: a.titre }))} placeholder="Aucune" value={v.albumId} onChange={(e) => f.set("albumId", e.target.value)} />
                </Grille>
                <Input label="Texte alternatif (facultatif)" value={v.texteAlternatif} onChange={(e) => f.set("texteAlternatif", e.target.value)} error={f.erreurs.texteAlternatif} help="Décrivez ce que montre le média pour les personnes qui ne le voient pas." />
                <Textarea label="Légende" required rows={2} value={v.legende} onChange={(e) => f.set("legende", e.target.value)} error={f.erreurs.legende} />
                {!photo && (
                    <div className="space-y-2">
                        <p className="text-[13px] font-semibold">Sous-titres (.vtt)</p>
                        {v.sousTitresUrl ? (
                            <p className="flex items-center gap-2 text-sm"><Badge tone="green">Sous-titres ajoutés</Badge><Button variant="link" onClick={() => f.set("sousTitresUrl", "")}>Retirer</Button></p>
                        ) : (
                            <FileDropzone compact accept=".vtt,text/vtt" label="Déposer le fichier de sous-titres" hint="Recommandé : les vidéos doivent être sous-titrées." onUploaded={(x) => f.set("sousTitresUrl", x.url)} />
                        )}
                        <p className="text-[13px] font-semibold">Image de prévisualisation</p>
                        {v.miniatureUrl ? (
                            <p className="flex items-center gap-2"><img src={fileUrl(v.miniatureUrl)} alt="" className="h-14 w-24 rounded object-cover" /><Button variant="link" onClick={() => f.set("miniatureUrl", "")}>Retirer</Button></p>
                        ) : (
                            <FileDropzone compact accept="image/jpeg,image/png,image/webp" label="Déposer une image" onUploaded={(x) => f.set("miniatureUrl", x.url)} />
                        )}
                    </div>
                )}
            </div>
        </Modal>
    );
}

function FormulaireAlbum({ a, onClose }: { a: Album | null; onClose: () => void }) {
    const action = useAction(["/admin/media-library"]);
    const { confirm, dialog } = useConfirm();
    const f = useFormulaire({ titre: a?.titre ?? "", description: a?.description ?? "", couvertureUrl: a?.couvertureUrl ?? "", date: toInputDate(a?.date), statut: (a?.statut === "PLANIFIEE" ? "BROUILLON" : (a?.statut ?? "BROUILLON")) as StatutPublication });
    const v = f.valeurs;
    const enregistrer = async () => {
        const ok = await f.soumettre(
            () => {
                const corps = { ...v, couvertureUrl: v.couvertureUrl || null, date: v.date || null };
                return a
                    ? action.mutateAsync({ method: "patch", path: `/admin/media-library/albums/${a.id}`, data: corps, succes: "Galerie enregistrée", silencieux: true })
                    : action.mutateAsync({ method: "post", path: "/admin/media-library/albums", data: corps, succes: "Galerie créée", silencieux: true });
            },
            () => ({ titre: v.titre.trim().length < 2 ? "Le titre est obligatoire." : "" }),
        );
        if (ok) onClose();
    };
    return (
        <Modal
            open
            onClose={onClose}
            title={a ? "Modifier la galerie" : "Nouvelle galerie"}
            footer={
                <>
                    {a && <Button variant="outline-danger" className="mr-auto" onClick={() => confirm({ title: "Supprimer la galerie", message: "Les médias sont conservés, sans galerie.", danger: true, confirmLabel: "Supprimer", onConfirm: () => action.mutateAsync({ method: "delete", path: `/admin/media-library/albums/${a.id}`, succes: "Galerie supprimée" }).then(onClose) })}>Supprimer</Button>}
                    <Button variant="secondary" onClick={onClose}>Annuler</Button>
                    <Button onClick={enregistrer} loading={action.isPending}>Enregistrer</Button>
                </>
            }
        >
            <div className="space-y-4">
                {f.erreurGlobale && <Alert kind="error">{f.erreurGlobale}</Alert>}
                <Input label="Titre" required value={v.titre} onChange={(e) => f.set("titre", e.target.value)} error={f.erreurs.titre} data-autofocus />
                <Grille>
                    <Input type="date" label="Date" value={v.date} onChange={(e) => f.set("date", e.target.value)} />
                    <Select label="Statut" options={STATUTS.publication.filter((s) => s.value !== "PLANIFIEE")} value={v.statut} onChange={(e) => f.set("statut", e.target.value as StatutPublication)} />
                </Grille>
                <Textarea label="Description" rows={3} value={v.description} onChange={(e) => f.set("description", e.target.value)} />
                {v.couvertureUrl ? (
                    <p className="flex items-center gap-2"><img src={fileUrl(v.couvertureUrl)} alt="" className="h-16 w-28 rounded object-cover" /><Button variant="link" onClick={() => f.set("couvertureUrl", "")}>Retirer la couverture</Button></p>
                ) : (
                    <FileDropzone compact accept="image/jpeg,image/png,image/webp" label="Image de couverture" onUploaded={(x) => f.set("couvertureUrl", x.url)} />
                )}
            </div>
            {dialog}
        </Modal>
    );
}
