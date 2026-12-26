import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle2, Globe, Pencil, Plus, Power, PowerOff, Trash2, XCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useAction, useDonnee } from "@/hooks/useApi";
import { useFormulaire } from "@/hooks/useFormulaire";
import { useToast } from "@/context/ToastContext";
import { apiError, fileUrl, uploadFile } from "@/lib/api";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { Card, CardBody, CardHeader, CardHeaderBar, InfoRow } from "@/components/ui/Card";
import { Alert, EmptyState, Spinner } from "@/components/ui/Feedback";
import { Input, SearchInput } from "@/components/ui/Field";
import { Modal, useConfirm } from "@/components/ui/Modal";
import { TabBar } from "@/components/ui/Tabs";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { Erreur, Grille } from "@/components/shared";
import type { Domaine, ListeRef } from "@/types";

type Parametres = {
    organisation: Record<string, string>;
    routage_formulaires: Record<string, string>;
    securite: { codeConnexionPersonnel: boolean; dureeCodeMinutes: number; tentativesMax: number; dureeSessionJours: number };
    notifications: { emailsConnectes: boolean };
    sauvegarde: { connectee: boolean; message: string };
};

const ONGLETS = [
    { id: "general", label: "Général" }, { id: "referentiels", label: "Référentiels" }, { id: "notifications", label: "Notifications" }, ];

export default function ParametresPage() {
    const { user } = useAuth();
    const admin = user?.role === "ADMINISTRATEUR_GENERAL";
    const [params, setParams] = useSearchParams();
    const onglet = ONGLETS.find((o) => o.id === params.get("onglet"))?.id ?? "general";
    const { data, isLoading, error, refetch } = useDonnee<Parametres>("/admin/settings");

    return (
        <div className="mx-auto max-w-3xl space-y-5 p-4 md:p-6">
            <div>
                <Breadcrumb separator="slash" items={[{ label: "CAPH-CI", to: "/" }, { label: "Paramètres" }]} />
                <h1 className="mt-1 font-display text-xl font-bold text-slate-900">Paramètres</h1>
                {!admin && <p className="mt-1 text-[13px] text-slate-500">Consultation : seul l'Administrateur général peut modifier les paramètres.</p>}
            </div>
            <TabBar label="Rubriques des paramètres" tabs={ONGLETS} value={onglet} onChange={(id) => setParams({ onglet: id })} />
            {error ? (
                <Erreur erreur={error} onRetry={refetch} />
            ) : isLoading || !data ? (
                <div className="flex justify-center py-16"><Spinner /></div>
            ) : onglet === "general" ? (
                <General p={data} admin={admin} />
            ) : (
                <Card>
                    {onglet === "referentiels" && <Referentiels admin={admin} />}
                    {onglet === "securite" && (
                        <dl className="divide-y divide-line">
                            <InfoRow label="Code de connexion par e-mail">{data.securite.codeConnexionPersonnel ? <Etat ok>Actif pour tout le personnel CAPH-CI</Etat> : <Etat>Inactif</Etat>}</InfoRow>
                            <InfoRow label="Validité du code">{`${data.securite.dureeCodeMinutes} minutes, ${data.securite.tentativesMax} essais`}</InfoRow>
                            <InfoRow label="Durée de session">{`${data.securite.dureeSessionJours} jours sans activité, puis reconnexion`}</InfoRow>
                            <InfoRow label="Mots de passe">Au moins 10 caractères, majuscule, minuscule et chiffre ; stockés chiffrés (bcrypt)</InfoRow>
                            <InfoRow label="Droits">Vérifiés par le serveur à chaque action, selon le rôle</InfoRow>
                        </dl>
                    )}
                    {onglet === "notifications" && (
                        <div className="space-y-5">
                            {data.notifications.emailsConnectes ? (
                                <Alert kind="success" title="Envoi d'e-mails connecté">Codes de connexion, invitations, accusés de réception et décisions sont envoyés.</Alert>
                            ) : (
                                <Alert kind="warning" title="Envoi d'e-mails non connecté">Aucun serveur d'envoi d'e-mails n'est configuré sur la plateforme. Tant qu'il ne l'est pas, les e-mails ne sont pas envoyés : contactez l'équipe technique.</Alert>
                            )}
                            <Routage p={data} admin={admin} />
                        </div>
                    )}
                    {/* {onglet === "sauvegarde" && <Alert kind="warning" title="Non connecté depuis le back-office">{data.sauvegarde.message}</Alert>} */}
                </Card>
            )}
        </div>
    );
}

function Etat({ ok, children }: { ok?: boolean; children: React.ReactNode }) {
    return <span className={cn("inline-flex items-center gap-1.5", ok ? "text-emerald-700" : "text-muted")}>{ok ? <CheckCircle2 className="size-4" aria-hidden /> : <XCircle className="size-4" aria-hidden />}{children}</span>;
}

// ─── Onglet Général ───

const CHAMPS = ["nom", "slogan", "email", "telephone", "adresse", "facebook", "twitter", "linkedin", "youtube", "logoUrl"] as const;
type Champ = (typeof CHAMPS)[number];
type Valeurs = Record<Champ, string>;

const depuis = (org: Record<string, string>): Valeurs =>
    Object.fromEntries(CHAMPS.map((k) => [k, k === "adresse" ? (org.adresse || org.siege || "") : (org[k] ?? "")])) as Valeurs;

function General({ p, admin }: { p: Parametres; admin: boolean }) {
    const action = useAction(["/admin/settings"]);
    const toast = useToast();
    const [enregistre, setEnregistre] = useState<Valeurs>(() => depuis(p.organisation));
    const f = useFormulaire<Valeurs>(enregistre);
    const v = f.valeurs;
    const [confirme, setConfirme] = useState(false);
    const [logoKo, setLogoKo] = useState(false);
    const [envoiLogo, setEnvoiLogo] = useState(false);
    const fichierRef = useRef<HTMLInputElement>(null);
    const modifie = CHAMPS.some((k) => v[k] !== enregistre[k]);

    useEffect(() => {
        if (!confirme) return;
        const t = setTimeout(() => setConfirme(false), 3000);
        return () => clearTimeout(t);
    }, [confirme]);

    const enregistrer = async () => {
        const ok = await f.soumettre(
            // Les autres clés (sigle, WhatsApp…) sont conservées telles quelles
            () => action.mutateAsync({ method: "put", path: "/admin/settings/organisation", data: { ...p.organisation, ...v }, succes: "Paramètres enregistrés avec succès", silencieux: true }),
            () => ({ nom: !v.nom.trim() ? "Le nom de l'organisation est obligatoire." : "" }),
        );
        if (ok) {
            setEnregistre({ ...v });
            setConfirme(true);
        }
    };

    const reinitialiser = () => {
        f.reset(enregistre);
        setLogoKo(false);
    };

    const choisirLogo = async (file?: File) => {
        if (!file) return;
        if (!["image/png", "image/svg+xml"].includes(file.type)) return toast.error("Format non accepté", "Choisissez un fichier PNG ou SVG.");
        if (file.type === "image/png") {
            const url = URL.createObjectURL(file);
            const taille = await new Promise<{ w: number; h: number }>((ok) => {
                const img = new Image();
                img.onload = () => ok({ w: img.naturalWidth, h: img.naturalHeight });
                img.onerror = () => ok({ w: 0, h: 0 });
                img.src = url;
            });
            URL.revokeObjectURL(url);
            if (taille.w < 512 || taille.h < 512) return toast.error("Logo trop petit", `${taille.w}×${taille.h} px : le minimum est 512×512 px.`);
        }
        setEnvoiLogo(true);
        try {
            const envoye = await uploadFile(file);
            f.set("logoUrl", envoye.url);
            setLogoKo(false);
        } catch (e) {
            toast.error("Échec de l'envoi du logo", apiError(e).message);
        } finally {
            setEnvoiLogo(false);
            if (fichierRef.current) fichierRef.current.value = "";
        }
    };

    const champ = (k: Champ, label: string, props: Partial<React.ComponentProps<typeof Input>> = {}) => (
        <Input label={label} value={v[k]} onChange={(e) => f.set(k, e.target.value)} error={f.erreurs[k]} disabled={!admin} {...props} />
    );

    return (
        <div className="space-y-4">
            {f.erreurGlobale && !Object.values(f.erreurs).some(Boolean) && <Alert kind="error">{f.erreurGlobale}</Alert>}

            <section className="rounded-xl border border-slate-200 bg-white shadow-sm" aria-label="Informations du site">
                <CardHeaderBar title="Informations du site" icon={<Globe size={15} className="text-slate-400" aria-hidden />} />
                <CardBody>
                    {champ("nom", "Nom de l'organisation", { required: true })}
                    {champ("slogan", "Slogan / Tagline")}
                    <div className="grid gap-4 sm:grid-cols-2">
                        {champ("email", "Email de contact", { type: "email" })}
                        {champ("telephone", "Téléphone", { type: "tel" })}
                    </div>
                    {champ("adresse", "Adresse")}
                </CardBody>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white shadow-sm" aria-label="Réseaux sociaux">
                <CardHeaderBar title="Réseaux sociaux" />
                <CardBody>
                    {champ("facebook", "Facebook", { type: "url", placeholder: "https://facebook.com/…" })}
                    {champ("twitter", "Twitter / X", { type: "url", placeholder: "https://twitter.com/…" })}
                    {champ("linkedin", "LinkedIn", { type: "url", placeholder: "https://linkedin.com/…" })}
                    {champ("youtube", "YouTube", { type: "url", placeholder: "https://youtube.com/…" })}
                </CardBody>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white shadow-sm" aria-label="Logo et identité visuelle">
                <CardHeaderBar title="Logo & Identité visuelle" />
                <CardBody>
                    <input ref={fichierRef} type="file" accept="image/png,image/svg+xml,.png,.svg" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => choisirLogo(e.target.files?.[0])} />
                    <button
                        type="button"
                        disabled={!admin || envoiLogo}
                        onClick={() => fichierRef.current?.click()}
                        aria-label="Remplacer le logo (PNG ou SVG, 512×512 px minimum)"
                        className="block w-full rounded-xl border-2 border-dashed border-slate-200 p-6 text-center transition-colors hover:border-slate-300 focus-visible:border-brand-500 disabled:cursor-default disabled:hover:border-slate-200"
                    >
                        {logoKo ? (
                            <span className="mx-auto mb-3 flex h-24 w-28 items-center justify-center font-display text-lg font-extrabold text-brand-800">CAPH<span className="text-accent-500">-CI</span></span>
                        ) : (
                            <img src={v.logoUrl ? fileUrl(v.logoUrl) : "/assets/caph-ci-logo.png"} alt="Logo officiel de la CAPH-CI" onError={() => setLogoKo(true)} className="mx-auto mb-3 h-24 w-28 object-contain" />
                        )}
                        <p className="text-sm font-medium text-slate-600">{envoiLogo ? "Envoi du logo…" : v.logoUrl !== enregistre.logoUrl ? "Nouveau logo (à enregistrer)" : "Logo actuel CAPH-CI"}</p>
                        <p className="mt-1 text-xs text-slate-400">Cliquez pour remplacer · PNG, SVG — min 512×512px</p>
                    </button>
                </CardBody>
            </section>

            {admin && (
                <div className="flex justify-end gap-2 pt-2">
                    <Button variant="secondary" onClick={reinitialiser} disabled={!modifie || action.isPending}>Réinitialiser</Button>
                    <Button variant="accent" onClick={enregistrer} loading={action.isPending}>
                        {confirme && !modifie ? "✓ Enregistré" : "Enregistrer les modifications"}
                    </Button>
                </div>
            )}
        </div>
    );
}

// ─── Onglet Notifications : e-mails de destination des formulaires ───

const ROUTAGE: [string, string][] = [
    ["contact", "Contact"], ["adhesion", "Adhésion"], ["espace_oph", "Espace OPH"], ["partenariat", "Partenariat"],
    ["don", "Don"], ["formation", "Formation"], ["devis", "Demande de devis"], ["support", "Support technique"],
];

function Routage({ p, admin }: { p: Parametres; admin: boolean }) {
    const action = useAction(["/admin/settings"]);
    const f = useFormulaire({ ...Object.fromEntries(ROUTAGE.map(([k]) => [k, ""])), ...p.routage_formulaires } as Record<string, string>);
    const enregistrer = () => f.soumettre(() => action.mutateAsync({ method: "put", path: "/admin/settings/routage_formulaires", data: f.valeurs, succes: "Paramètres enregistrés avec succès", silencieux: true }));
    return (
        <section>
            <CardHeader title="E-mails de destination des formulaires" description="Chaque formulaire du site est envoyé au service concerné." />
            {f.erreurGlobale && <Alert kind="error" className="mb-3">{f.erreurGlobale}</Alert>}
            <Grille>{ROUTAGE.map(([k, l]) => <Input key={k} type="email" label={l} value={f.valeurs[k] ?? ""} onChange={(e) => f.set(k, e.target.value)} disabled={!admin} />)}</Grille>
            {admin && <div className="flex justify-end pt-4"><Button variant="accent" onClick={enregistrer} loading={action.isPending}>Enregistrer les modifications</Button></div>}
        </section>
    );
}

type Edition = { type: "liste"; liste: ListeRef; option?: { id: number; libelle: string } } | { type: "domaine"; option?: Domaine };

function Referentiels({ admin }: { admin: boolean }) {
    const { data: listes } = useDonnee<ListeRef[]>("/admin/references");
    const { data: domaines } = useDonnee<Domaine[]>("/admin/domains");
    const [choix, setChoix] = useState("DOMAINES");
    const navigate = useNavigate();
    const [q, setQ] = useState("");
    const [edition, setEdition] = useState<Edition | null>(null);
    const action = useAction(["/admin/references", "/admin/domains"]);
    const { confirm, dialog } = useConfirm();

    // Domaines d'intervention (Projets & Programmes) + listes simples
    const groupes = useMemo(() => [
        { id: "DOMAINES", libelle: "Domaines d'intervention", module: "Projets & Programmes", actives: domaines?.filter((d) => d.actif).length ?? 0 },
        ...(listes ?? []).map((l) => ({ id: l.liste, libelle: l.libelle, module: l.module, actives: l.actives })),
    ], [listes, domaines]);
    const liste = listes?.find((l) => l.liste === choix);
    const options = (choix === "DOMAINES" ? (domaines ?? []).map((d) => ({ id: d.id, libelle: d.titre, actif: d.actif })) : (liste?.options ?? []))
        .filter((o) => o.libelle.toLowerCase().includes(q.trim().toLowerCase()));
    const actives = groupes.find((g) => g.id === choix)?.actives ?? 0;

    const etat = (id: number, libelle: string, activer: boolean) => {
        const base = choix === "DOMAINES" ? "/admin/domains" : "/admin/references";
        action.mutate({ method: "post", path: `${base}/${id}/${activer ? "reactivate" : "deactivate"}`, succes: `« ${libelle} » ${activer ? "réactivé" : "désactivé"}` });
    };

    const supprimer = (id: number, libelle: string) =>
        confirm({
            title: "Supprimer l'option",
            message: <>« {libelle} » sera définitivement supprimée. Si elle est déjà utilisée par des contenus, la suppression sera refusée : désactivez-la plutôt.</>,
            danger: true,
            confirmLabel: "Supprimer",
            onConfirm: () => action.mutateAsync({ method: "delete", path: `${choix === "DOMAINES" ? "/admin/domains" : "/admin/references"}/${id}`, succes: `« ${libelle} » supprimée` }),
        });

    return (
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
            <nav aria-label="Listes de référence">
                <ul className="space-y-1">
                    {groupes.map((g) => (
                        <li key={g.id}>
                            <button onClick={() => (setChoix(g.id), setQ(""))} aria-current={g.id === choix ? "true" : undefined} className={cn("w-full rounded-lg px-3 py-2 text-left text-sm", g.id === choix ? "bg-brand-50 font-semibold text-brand-800" : "hover:bg-slate-50")}>
                                {g.libelle}
                                <span className="block text-xs font-normal text-muted">{g.module} · {g.actives} active{g.actives > 1 ? "s" : ""}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            </nav>
            <section aria-labelledby="ref-titre">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 id="ref-titre" className="text-lg font-semibold">{groupes.find((g) => g.id === choix)?.libelle}</h2>
                        <p className="text-sm text-muted">{actives} option{actives > 1 ? "s" : ""} active{actives > 1 ? "s" : ""}. Une option désactivée n'est plus proposée, mais reste affichée sur les contenus qui l'utilisent.</p>
                    </div>
                    {admin && <Button icon={<Plus className="size-4" />} onClick={() => (choix === "DOMAINES" ? navigate("/caph-ci/domaines") : setEdition({ type: "liste", liste: liste! }))}>{choix === "DOMAINES" ? "Gérer les domaines" : "Ajouter"}</Button>}
                </div>
                <SearchInput value={q} onChange={setQ} className="mb-3 sm:w-72" label="Rechercher une option" />
                {!options.length ? <EmptyState title="Aucune option" /> : (
                    <ul className="divide-y divide-line rounded-lg border border-line">
                        {options.map((o) => (
                            <li key={o.id} className="flex items-center gap-3 px-3 py-2.5">
                                <span className={cn("flex-1 text-sm", !o.actif && "text-muted")}>{o.libelle}</span>
                                <Badge tone={o.actif ? "green" : "neutral"} dot>{o.actif ? "Actif" : "Inactif"}</Badge>
                                {admin && (
                                    <>
                                        <IconButton size="sm" label={`Modifier « ${o.libelle} »`} onClick={() => setEdition(choix === "DOMAINES" ? { type: "domaine", option: domaines!.find((d) => d.id === o.id) } : { type: "liste", liste: liste!, option: o })}><Pencil className="size-4" /></IconButton>
                                        {o.actif ? (
                                            <IconButton size="sm" label={`Désactiver « ${o.libelle} »`} disabled={actives <= 1} title={actives <= 1 ? "Au moins une option doit rester active" : undefined} onClick={() => etat(o.id, o.libelle, false)}><PowerOff className="size-4" /></IconButton>
                                        ) : (
                                            <IconButton size="sm" label={`Réactiver « ${o.libelle} »`} onClick={() => etat(o.id, o.libelle, true)}><Power className="size-4" /></IconButton>
                                        )}
                                        <IconButton size="sm" label={`Supprimer « ${o.libelle} »`} onClick={() => supprimer(o.id, o.libelle)}><Trash2 className="size-4 text-red-600" /></IconButton>
                                    </>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </section>
            {dialog}
            {edition && <EditionOption e={edition} existants={choix === "DOMAINES" ? (domaines ?? []).map((d) => d.titre) : (liste?.options ?? []).map((o) => o.libelle)} onClose={() => setEdition(null)} />}
        </div>
    );
}

function EditionOption({ e, existants, onClose }: { e: Edition; existants: string[]; onClose: () => void }) {
    const action = useAction(["/admin/references", "/admin/domains"]);
    const actuel = e.type === "domaine" ? e.option?.titre : e.option?.libelle;
    const f = useFormulaire({ libelle: actuel ?? "" });
    const enregistrer = async () => {
        const libelle = f.valeurs.libelle.trim();
        const ok = await f.soumettre(
            () => {
                if (e.type === "domaine") {
                    return e.option
                        ? action.mutateAsync({ method: "patch", path: `/admin/domains/${e.option.id}`, data: { titre: libelle }, succes: "Domaine renommé", silencieux: true })
                        : action.mutateAsync({ method: "post", path: "/admin/domains", data: { titre: libelle }, succes: "Domaine ajouté", silencieux: true });
                }
                return e.option
                    ? action.mutateAsync({ method: "patch", path: `/admin/references/${e.option.id}`, data: { libelle }, succes: "Option renommée", silencieux: true })
                    : action.mutateAsync({ method: "post", path: "/admin/references", data: { liste: e.liste.liste, libelle }, succes: "Option ajoutée", silencieux: true });
            },
            () => ({
                libelle: !libelle ? "Le libellé est obligatoire."
                    : existants.some((x) => x.toLowerCase() === libelle.toLowerCase() && x.toLowerCase() !== actuel?.toLowerCase()) ? "Cette option existe déjà dans la liste." : "",
            }),
        );
        if (ok) onClose();
    };
    return (
        <Modal open onClose={onClose} size="sm" title={actuel ? "Renommer l'option" : "Ajouter une option"} footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button onClick={enregistrer} loading={action.isPending}>Enregistrer</Button></>}>
            <form onSubmit={(ev) => (ev.preventDefault(), enregistrer())} className="space-y-3">
                {f.erreurGlobale && !f.erreurs.libelle && <Alert kind="error">{f.erreurGlobale}</Alert>}
                <Input label="Libellé" required value={f.valeurs.libelle} onChange={(ev) => f.set("libelle", ev.target.value)} error={f.erreurs.libelle || (f.erreurGlobale && /existe/.test(f.erreurGlobale) ? f.erreurGlobale : undefined)} maxLength={120} data-autofocus />
                {actuel && <p className="text-[13px] text-muted">Le nouveau libellé s'affichera aussi sur les contenus qui utilisent déjà cette option.</p>}
            </form>
        </Modal>
    );
}
