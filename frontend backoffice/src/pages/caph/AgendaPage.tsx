import { useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, List, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { peutModifier } from "@/constants";
import { useAuth } from "@/context/AuthContext";
import { useAction, useDonnee } from "@/hooks/useApi";
import { useFormulaire } from "@/hooks/useFormulaire";
import { nomOrganisation, useOrganisations, useReferentiels } from "@/hooks/useReferentiels";
import { cn } from "@/lib/cn";
import { formatDateLong, formatDateTime, formatTime, toInputDate } from "@/lib/format";
import { fileUrl } from "@/lib/api";
import { Button, IconButton } from "@/components/ui/Button";
import { FileDropzone } from "@/components/ui/FileDropzone";
import { Card, InfoRow } from "@/components/ui/Card";
import { Alert, EmptyState, Spinner } from "@/components/ui/Feedback";
import { Checkbox, Input, SearchInput, Select, Textarea } from "@/components/ui/Field";
import { Drawer, Modal, useConfirm } from "@/components/ui/Modal";
import { Segmented } from "@/components/ui/Tabs";
import { EffacerFiltres, Erreur, FIL_CAPH, Grille, Page, ValeurHistorique, versChaine, versId } from "@/components/shared";
import type { Evenement } from "@/types";

const MOIS = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" });
const JOURS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const cle = (d: Date) => toInputDate(d);

export default function AgendaPage() {
    const { user } = useAuth();
    // Projets, Cabinet de Conseil et Responsable de délégation consultent l'agenda sans le modifier
    const gestion = peutModifier(user, "agenda");
    const [mois, setMois] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
    const [vue, setVue] = useState<"mois" | "liste">("mois");
    const [typeId, setTypeId] = useState("");
    const [q, setQ] = useState("");
    const dq = q; // délai de saisie géré par SearchInput
    const [detail, setDetail] = useState<Evenement | null>(null);
    const [edition, setEdition] = useState<Evenement | { date: string } | null>(null);
    const refs = useReferentiels();
    const action = useAction(["/admin/events"]);
    const { confirm, dialog } = useConfirm();

    const du = mois;
    const au = new Date(mois.getFullYear(), mois.getMonth() + 1, 1);
    const { data: evenements, isLoading, error, refetch } = useDonnee<Evenement[]>("/admin/events", { du: du.toISOString(), au: au.toISOString(), typeId, q: dq });

    // Grille de 6 semaines commençant un lundi
    const jours = useMemo(() => {
        const debut = new Date(mois);
        debut.setDate(1 - ((mois.getDay() + 6) % 7));
        return Array.from({ length: 42 }, (_, i) => new Date(debut.getFullYear(), debut.getMonth(), debut.getDate() + i));
    }, [mois]);
    const parJour = useMemo(() => {
        const m = new Map<string, Evenement[]>();
        for (const e of evenements ?? []) {
            const d0 = new Date(e.dateDebut);
            const d1 = e.dateFin ? new Date(e.dateFin) : d0;
            for (let d = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate()); d <= d1; d.setDate(d.getDate() + 1)) {
                const k = cle(d);
                m.set(k, [...(m.get(k) ?? []), e]);
            }
        }
        return m;
    }, [evenements]);
    const aujourdhui = cle(new Date());

    const decaler = (n: number) => setMois((m) => new Date(m.getFullYear(), m.getMonth() + n, 1));
    const supprimer = (e: Evenement) =>
        confirm({ title: "Supprimer l'événement", message: <>« {e.titre} » sera définitivement supprimé.</>, danger: true, confirmLabel: "Supprimer", onConfirm: () => action.mutateAsync({ method: "delete", path: `/admin/events/${e.id}`, succes: "Événement supprimé" }).then(() => setDetail(null)) });

    return (
        <Page titre="Agenda" fil={[FIL_CAPH, { label: "Agenda" }]} actions={gestion && <Button icon={<Plus className="size-4" />} onClick={() => setEdition({ date: aujourdhui })}>Nouvel événement</Button>}>
            <Card padded={false}>
                <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-end lg:justify-between">
                    <div className="flex items-center gap-2">
                        <IconButton label="Mois précédent" onClick={() => decaler(-1)}><ChevronLeft className="size-5" /></IconButton>
                        <h2 className="min-w-44 text-center text-lg font-semibold capitalize" aria-live="polite">{MOIS.format(mois)}</h2>
                        <IconButton label="Mois suivant" onClick={() => decaler(1)}><ChevronRight className="size-5" /></IconButton>
                        <Button variant="secondary" size="sm" onClick={() => setMois(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>Aujourd'hui</Button>
                    </div>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                        <SearchInput value={q} onChange={setQ} className="sm:w-56" label="Rechercher un événement" />
                        <Select label="Type" options={refs.pourFiltre("TYPE_EVENEMENT")} placeholder="Tous" value={typeId} onChange={(e) => setTypeId(e.target.value)} className="sm:w-52" />
                        <EffacerFiltres actif={!!(q || typeId)} onClick={() => { setQ(""); setTypeId(""); }} />
                        <Segmented label="Affichage" value={vue} onChange={setVue} options={[{ value: "mois", label: "Calendrier", icon: <CalendarDays className="size-4" /> }, { value: "liste", label: "Liste", icon: <List className="size-4" /> }]} />
                    </div>
                </div>
                {error ? (
                    <Erreur erreur={error} onRetry={refetch} />
                ) : isLoading ? (
                    <div className="flex justify-center py-20"><Spinner /></div>
                ) : vue === "mois" ? (
                    <div className="overflow-x-auto">
                        <div className="grid min-w-[760px] grid-cols-7">
                            {JOURS.map((j) => <div key={j} className="border-b border-line bg-slate-50 px-2 py-2 text-center text-xs font-semibold text-muted" aria-hidden>{j}</div>)}
                            {jours.map((d) => {
                                const k = cle(d);
                                const ev = parJour.get(k) ?? [];
                                const horsMois = d.getMonth() !== mois.getMonth();
                                return (
                                    <div key={k} className={cn("group min-h-28 border-b border-r border-line p-1.5", horsMois && "bg-slate-50/60")}>
                                        <div className="flex items-center justify-between">
                                            <span className={cn("flex size-7 items-center justify-center rounded-full text-xs font-semibold", k === aujourdhui ? "bg-brand-700 text-white" : horsMois ? "text-slate-400" : "text-ink")}>
                                                <span className="sr-only">{formatDateLong(d)}</span><span aria-hidden>{d.getDate()}</span>
                                            </span>
                                            {gestion && (
                                            <button onClick={() => setEdition({ date: k })} className="rounded p-0.5 text-slate-400 opacity-0 hover:bg-slate-100 hover:text-ink focus:opacity-100 group-hover:opacity-100" aria-label={`Ajouter un événement le ${formatDateLong(d)}`}>
                                                <Plus className="size-3.5" />
                                            </button>
                                            )}
                                        </div>
                                        <ul className="mt-1 space-y-1">
                                            {ev.slice(0, 3).map((e) => (
                                                <li key={e.id}>
                                                    <button onClick={() => setDetail(e)} className="block w-full truncate rounded bg-brand-50 px-1.5 py-0.5 text-left text-xs font-medium text-brand-800 hover:bg-brand-100">
                                                        {!e.journeeEntiere && <span className="tabular-nums">{formatTime(e.dateDebut)} </span>}{e.titre}
                                                    </button>
                                                </li>
                                            ))}
                                            {ev.length > 3 && <li className="px-1.5 text-xs text-muted">+ {ev.length - 3} autre{ev.length > 4 ? "s" : ""}</li>}
                                        </ul>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ) : !evenements?.length ? (
                    <EmptyState title="Aucun événement ce mois-ci" />
                ) : (
                    <ul className="divide-y divide-line">
                        {/* Vue liste : les événements les plus récemment créés en premier (le calendrier reste classé par date) */}
                        {[...evenements].sort((x, y) => y.id - x.id).map((e) => (
                            <li key={e.id}>
                                <button onClick={() => setDetail(e)} className="flex w-full items-start gap-4 px-4 py-3 text-left hover:bg-slate-50">
                                    <span className="w-28 shrink-0 text-sm font-semibold text-brand-700">{formatDateTime(e.dateDebut)}</span>
                                    <span className="min-w-0">
                                        <span className="block font-medium">{e.titre}</span>
                                        <span className="block text-sm text-muted">{e.type.libelle}{e.lieu ? ` · ${e.lieu}` : ""}</span>
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </Card>
            {detail && (
                <Drawer
                    open
                    onClose={() => setDetail(null)}
                    title={detail.titre}
                    subtitle={detail.type.libelle}
                    footer={gestion ? <><Button variant="outline-danger" icon={<Trash2 className="size-4" />} onClick={() => supprimer(detail)}>Supprimer</Button><Button icon={<Pencil className="size-4" />} onClick={() => (setEdition(detail), setDetail(null))}>Modifier</Button></> : undefined}
                >
                    <div className="space-y-4 p-5">
                        <dl className="divide-y divide-line">
                            <InfoRow label="Début">{detail.journeeEntiere ? formatDateLong(detail.dateDebut) : formatDateTime(detail.dateDebut)}</InfoRow>
                            {detail.dateFin && <InfoRow label="Fin">{detail.journeeEntiere ? formatDateLong(detail.dateFin) : formatDateTime(detail.dateFin)}</InfoRow>}
                            <InfoRow label="Lieu"><span className="inline-flex items-center gap-1">{detail.lieu && <MapPin className="size-3.5" aria-hidden />}{detail.lieu ?? "—"}</span></InfoRow>
                            <InfoRow label="Contact">{detail.contact}</InfoRow>
                            <InfoRow label="Organisation">{nomOrganisation(detail.adherent)}</InfoRow>
                            <InfoRow label="Délégation">{detail.delegation?.nom}</InfoRow>
                            <InfoRow label="Inscriptions">{detail.inscriptionOuverte ? `Ouvertes${detail.placesMax ? ` · ${detail._count?.inscriptions ?? 0} / ${detail.placesMax} places` : ` · ${detail._count?.inscriptions ?? 0} inscrit(s)`}` : "Fermées"}</InfoRow>
                        </dl>
                        {detail.imageUrl && <img src={fileUrl(detail.imageUrl)} alt={detail.titre} className="max-h-72 w-full rounded-lg object-cover" />}
                        {detail.description && <p className="whitespace-pre-line text-sm">{detail.description}</p>}
                    </div>
                </Drawer>
            )}
            {edition && <FormulaireEvenement init={edition} onClose={() => setEdition(null)} />}
            {dialog}
        </Page>
    );
}

const heure = (d?: string | null) => (d ? `${String(new Date(d).getHours()).padStart(2, "0")}:${String(new Date(d).getMinutes()).padStart(2, "0")}` : "");

function FormulaireEvenement({ init, onClose }: { init: Evenement | { date: string }; onClose: () => void }) {
    const e = "id" in init ? init : null;
    const refs = useReferentiels();
    const orgs = useOrganisations();
    const { data: delegations } = useDonnee<{ id: number; nom: string }[]>("/admin/delegations/options");
    const action = useAction(["/admin/events"]);
    const f = useFormulaire({
        titre: e?.titre ?? "", typeId: versChaine(e?.typeId), date: e ? toInputDate(e.dateDebut) : (init as { date: string }).date,
        heure: e ? heure(e.dateDebut) : "09:00", dateFin: toInputDate(e?.dateFin), heureFin: heure(e?.dateFin), journeeEntiere: e?.journeeEntiere ?? false,
        lieu: e?.lieu ?? "", contact: e?.contact ?? "", description: e?.description ?? "", imageUrl: e?.imageUrl ?? "", adherentId: versChaine(e?.adherentId), delegationId: versChaine(e?.delegationId),
        inscriptionOuverte: e?.inscriptionOuverte ?? false, placesMax: e?.placesMax ? String(e.placesMax) : "",
    });
    const v = f.valeurs;
    const debut = () => new Date(`${v.date}T${v.journeeEntiere ? "00:00" : v.heure || "00:00"}`);
    const fin = () => (v.dateFin ? new Date(`${v.dateFin}T${v.journeeEntiere ? "23:59" : v.heureFin || "23:59"}`) : null);

    const enregistrer = async () => {
        const ok = await f.soumettre(
            () => {
                const corps = {
                    titre: v.titre.trim(), typeId: Number(v.typeId), dateDebut: debut().toISOString(), dateFin: fin()?.toISOString() ?? null,
                    journeeEntiere: v.journeeEntiere, lieu: v.lieu, contact: v.contact.trim() || null, description: v.description, imageUrl: v.imageUrl || null, adherentId: versId(v.adherentId), delegationId: versId(v.delegationId),
                    inscriptionOuverte: v.inscriptionOuverte, placesMax: v.placesMax ? Number(v.placesMax) : null,
                };
                return e
                    ? action.mutateAsync({ method: "patch", path: `/admin/events/${e.id}`, data: corps, succes: "Événement enregistré", silencieux: true })
                    : action.mutateAsync({ method: "post", path: "/admin/events", data: corps, succes: "Événement créé", silencieux: true });
            },
            () => ({
                titre: v.titre.trim().length < 3 ? "Le titre doit contenir au moins 3 caractères." : "",
                typeId: !v.typeId ? "Choisissez un type." : "",
                date: !v.date ? "La date est obligatoire." : "",
                dateFin: fin() && fin()! < debut() ? "La fin ne peut pas précéder le début." : "",
                description: !v.description.trim() ? "La description est obligatoire." : "",
                // Image obligatoire à la création ; en modification, l'image enregistrée est conservée (on ne peut que la remplacer)
                imageUrl: !v.imageUrl && (!e || !!e.imageUrl) ? (e ? "Ajoutez une nouvelle image pour remplacer celle que vous avez retirée." : "Ajoutez une image : elle est obligatoire pour créer un événement.") : "",
            }),
        );
        if (ok) onClose();
    };

    return (
        <Modal open onClose={onClose} size="lg" title={e ? "Modifier l'événement" : "Nouvel événement"} footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button onClick={enregistrer} loading={action.isPending}>Enregistrer</Button></>}>
            <div className="space-y-4">
                {f.erreurGlobale && <Alert kind="error">{f.erreurGlobale}</Alert>}
                <Input label="Titre" required value={v.titre} onChange={(x) => f.set("titre", x.target.value)} error={f.erreurs.titre} data-autofocus />
                <div className="space-y-1.5">
                    <Select label="Type" required options={refs.pourSaisie("TYPE_EVENEMENT", e?.typeId)} placeholder="Choisir…" value={v.typeId} onChange={(x) => f.set("typeId", x.target.value)} error={f.erreurs.typeId} />
                    <ValeurHistorique visible={!!e && String(e.typeId) === v.typeId && refs.estInactif("TYPE_EVENEMENT", e.typeId)} libelle={e?.type.libelle ?? ""} />
                </div>
                <Checkbox label="Journée entière" checked={v.journeeEntiere} onChange={(c) => f.set("journeeEntiere", c)} />
                <Grille>
                    <Input type="date" label="Date" required value={v.date} onChange={(x) => f.set("date", x.target.value)} error={f.erreurs.date} />
                    {!v.journeeEntiere && <Input type="time" label="Heure" value={v.heure} onChange={(x) => f.set("heure", x.target.value)} />}
                    <Input type="date" label="Date de fin (facultatif)" value={v.dateFin} min={v.date} onChange={(x) => f.set("dateFin", x.target.value)} error={f.erreurs.dateFin} />
                    {!v.journeeEntiere && v.dateFin && <Input type="time" label="Heure de fin" value={v.heureFin} onChange={(x) => f.set("heureFin", x.target.value)} />}
                </Grille>
                <Grille>
                    <Input label="Lieu" value={v.lieu} onChange={(x) => f.set("lieu", x.target.value)} />
                    <Input label="Contact (facultatif)" value={v.contact} onChange={(x) => f.set("contact", x.target.value)} placeholder="Nom, téléphone ou e-mail" maxLength={200} error={f.erreurs.contact} />
                </Grille>
                <Textarea label="Description" required rows={4} value={v.description} onChange={(x) => f.set("description", x.target.value)} error={f.erreurs.description} />
                <div className="space-y-2">
                    <p className="text-[13px] font-semibold text-ink">
                        Image{(!e || e.imageUrl) && <span className="ml-0.5 text-red-600" aria-hidden>*</span>}
                        {(!e || e.imageUrl) && <span className="sr-only"> (obligatoire)</span>}
                    </p>
                    {v.imageUrl ? (
                        <div className="flex items-start gap-3">
                            <img src={fileUrl(v.imageUrl)} alt="Aperçu de l'image de l'événement" className="h-24 w-36 rounded-lg border border-line object-cover" />
                            <Button variant="ghost" size="sm" onClick={() => f.set("imageUrl", "")}>Retirer l'image</Button>
                        </div>
                    ) : (
                        <FileDropzone compact accept="image/jpeg,image/png,image/webp" hint="JPG, PNG ou WebP — 25 Mo maximum" onUploaded={(x) => f.set("imageUrl", x.url)} />
                    )}
                    {f.erreurs.imageUrl && <p className="text-[13px] font-medium text-red-600" role="alert">{f.erreurs.imageUrl}</p>}
                </div>
                <Grille>
                    <Select label="Organisation" options={orgs.options} value={v.adherentId} onChange={(x) => f.set("adherentId", x.target.value)} />
                    <Select label="Délégation" options={(delegations ?? []).map((d) => ({ value: String(d.id), label: d.nom }))} placeholder="Aucune" value={v.delegationId} onChange={(x) => f.set("delegationId", x.target.value)} />
                </Grille>
                <Checkbox label="Ouvrir les inscriptions en ligne" checked={v.inscriptionOuverte} onChange={(c) => f.set("inscriptionOuverte", c)} />
                {v.inscriptionOuverte && <Input label="Nombre de places (facultatif)" inputMode="numeric" value={v.placesMax} onChange={(x) => f.set("placesMax", x.target.value.replace(/\D/g, ""))} className="sm:w-60" />}
            </div>
        </Modal>
    );
}
