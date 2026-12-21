import { useState } from "react";
import { Ban, Mail, Pencil, Plus, RotateCcw, ShieldCheck } from "lucide-react";
import { STATUTS } from "@/constants";
import { useAuth } from "@/context/AuthContext";
import { useAction, useDonnee, useListe } from "@/hooks/useApi";
import { useFormulaire } from "@/hooks/useFormulaire";
import { formatDateTime, relativeTime } from "@/lib/format";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { Alert, Avatar, EmptyState } from "@/components/ui/Feedback";
import { Input, SearchInput, Select } from "@/components/ui/Field";
import { Menu } from "@/components/ui/Menu";
import { Modal, useConfirm } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { Tabs } from "@/components/ui/Tabs";
import { Barre, EffacerFiltres, Erreur, Grille, Page, versChaine, versId } from "@/components/shared";
import type { AdherentRef, Role, RoleInfo, Utilisateur } from "@/types";

export default function UtilisateursPage() {
    const { user: moi } = useAuth();
    const [espace, setEspace] = useState<"personnel" | "membres" | "roles">("personnel");
    const [q, setQ] = useState("");
    const [role, setRole] = useState("");
    const [statut, setStatut] = useState("");
    const [page, setPage] = useState(1);
    const [edition, setEdition] = useState<Utilisateur | "nouveau" | null>(null);
    const dq = q; // délai de saisie géré par SearchInput
    const { data: roles } = useDonnee<RoleInfo[]>("/admin/users/roles");
    const { data, isLoading, error, refetch } = useListe<Utilisateur>("/admin/users", { espace, q: dq, role, statut, page }, espace !== "roles");
    const action = useAction(["/admin/users"]);
    const { confirm, dialog } = useConfirm();
    const rolesEspace = (roles ?? []).filter((r) => r.espace === espace).map((r) => ({ value: r.value, label: r.label }));

    const suspendre = (u: Utilisateur) =>
        confirm({ title: "Suspendre le compte", message: <>{u.prenoms} {u.nom} ne pourra plus se connecter et ses sessions en cours seront fermées.</>, danger: true, confirmLabel: "Suspendre", onConfirm: () => action.mutateAsync({ method: "patch", path: `/admin/users/${u.id}`, data: { statut: "SUSPENDU" }, succes: "Compte suspendu" }) });

    return (
        <Page
            titre="Utilisateurs & Rôles"
            description="Comptes du back-office et de l'espace membres. Les droits sont vérifiés par le serveur à chaque requête : ce que l'écran masque, l'API le refuse aussi."
            actions={espace === "personnel" && <Button icon={<Plus className="size-4" />} onClick={() => setEdition("nouveau")}>Nouveau compte</Button>}
        >
            <Card padded={false}>
                <div className="px-4 pt-2">
                    <Tabs value={espace} onChange={(e) => (setEspace(e as typeof espace), setRole(""), setPage(1))} tabs={[{ id: "personnel", label: "Personnel CAPH-CI" }, { id: "membres", label: "Espace membres" }, { id: "roles", label: "Rôles" }]} />
                </div>
                {espace === "roles" ? (
                    <ul className="grid gap-3 p-4 md:grid-cols-2">
                        {(roles ?? []).map((r) => (
                            <li key={r.value} className="rounded-lg border border-line p-3.5">
                                <p className="flex items-center gap-2 font-semibold"><ShieldCheck className="size-4 text-brand-600" aria-hidden />{r.label}<span className="ml-auto text-xs font-medium text-muted">{r.espace === "personnel" ? "Back-office" : "Espace membres"}</span></p>
                                <p className="mt-1 text-sm text-muted">{r.description}</p>
                                <p className="mt-1 font-mono text-[11px] text-slate-400">{r.value}</p>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <>
                        {espace === "membres" && <div className="px-4 pt-4"><Alert kind="info">Les comptes membres sont créés automatiquement à l'acceptation d'une adhésion (Représentant habilité, Secrétaire général, Trésorier ou adhérent personne physique).</Alert></div>}
                        <Barre>
                            <SearchInput value={q} onChange={(v) => (setQ(v), setPage(1))} className="sm:w-72" label="Rechercher un compte" />
                            <Select label="Rôle" options={rolesEspace} placeholder="Tous" value={role} onChange={(e) => (setRole(e.target.value), setPage(1))} className="sm:w-64" />
                            <Select label="Statut" options={STATUTS.compte} placeholder="Tous" value={statut} onChange={(e) => (setStatut(e.target.value), setPage(1))} className="sm:w-52" />
                            <EffacerFiltres actif={!!(q || role || statut)} onClick={() => { setQ(""); setRole(""); setStatut(""); setPage(1); }} />
                        </Barre>
                        {error ? <Erreur erreur={error} onRetry={refetch} /> : (
                            <DataTable<Utilisateur>
                                caption="Comptes utilisateurs"
                                loading={isLoading}
                                rows={data?.items ?? []}
                                empty={<EmptyState title="Aucun compte" />}
                                columns={[
                                    { key: "nom", header: "Nom", render: (u) => <span className="flex items-center gap-2.5"><Avatar name={`${u.prenoms} ${u.nom}`} size="sm" /><span><span className="font-medium">{u.prenoms} {u.nom}</span>{u.id === moi?.id && <span className="ml-1.5 text-xs text-muted">(vous)</span>}<span className="block text-xs text-muted">{u.email}</span></span></span> },
                                    { key: "role", header: "Rôle", render: (u) => <span>{u.roleLibelle}{(u.adherent || u.delegation) && <span className="block text-xs text-muted">{u.adherent ? (u.adherent.sigle ?? u.adherent.denomination ?? `${u.adherent.prenoms ?? ""} ${u.adherent.nom ?? ""}`) : u.delegation?.nom}</span>}</span> },
                                    { key: "statut", header: "Statut", render: (u) => <StatusBadge options={STATUTS.compte} value={u.statut} /> },
                                    { key: "cnx", header: "Dernière connexion", hideOnMobile: true, render: (u) => (u.derniereConnexion ? <time dateTime={u.derniereConnexion} title={formatDateTime(u.derniereConnexion)}>{relativeTime(u.derniereConnexion)}</time> : <span className="text-muted">Jamais</span>) },
                                ]}
                                rowActions={(u) => (
                                    <Menu
                                        label={`Actions pour ${u.prenoms} ${u.nom}`}
                                        items={[
                                            { label: "Modifier", icon: <Pencil className="size-4" />, onClick: () => setEdition(u) },
                                            { label: "Renvoyer l'invitation", icon: <Mail className="size-4" />, hidden: u.statut !== "INVITE", onClick: () => action.mutate({ method: "post", path: `/admin/users/${u.id}/resend-invitation`, succes: "Invitation renvoyée" }) },
                                            { label: "Réactiver", icon: <RotateCcw className="size-4" />, hidden: u.statut !== "SUSPENDU", onClick: () => action.mutate({ method: "patch", path: `/admin/users/${u.id}`, data: { statut: "ACTIF" }, succes: "Compte réactivé" }) },
                                            { label: "Suspendre", icon: <Ban className="size-4" />, danger: true, hidden: u.statut === "SUSPENDU" || u.id === moi?.id, onClick: () => suspendre(u) },
                                        ]}
                                    />
                                )}
                            />
                        )}
                        <Pagination meta={data?.meta} onPage={setPage} />
                    </>
                )}
            </Card>
            {edition && <FormulaireUtilisateur u={edition === "nouveau" ? null : edition} roles={roles ?? []} moiId={moi?.id} onClose={() => setEdition(null)} />}
            {dialog}
        </Page>
    );
}

const ROLES_OPH: Role[] = ["REPRESENTANT_HABILITE", "SECRETAIRE_GENERAL", "TRESORIER"];

function FormulaireUtilisateur({ u, roles, moiId, onClose }: { u: Utilisateur | null; roles: RoleInfo[]; moiId?: number; onClose: () => void }) {
    const action = useAction(["/admin/users"]);
    const { data: delegations } = useDonnee<{ id: number; nom: string }[]>("/admin/delegations/options");
    const { data: ophs } = useDonnee<AdherentRef[]>("/admin/oph/options");
    const f = useFormulaire({
        nom: u?.nom ?? "", prenoms: u?.prenoms ?? "", email: u?.email ?? "", telephone: u?.telephone ?? "", fonction: u?.fonction ?? "",
        role: (u?.role ?? "") as Role | "", delegationId: versChaine(u?.delegation?.id), adherentId: versChaine(u?.adherent?.id),
    });
    const v = f.valeurs;
    const estMembre = roles.find((r) => r.value === v.role)?.espace === "membres";
    // Un compte membre reste dans l'espace membres ; le personnel reste dans le back-office.
    const espaceCompte = u ? roles.find((x) => x.value === u.role)?.espace : "personnel";
    const choixRoles = roles.filter((r) => {
        if (r.espace !== espaceCompte) return false;
        // Personne physique ↔ OPH : le type d'adhérent ne change pas
        if (u?.role === "ADHERENT_PERSONNE_PHYSIQUE") return r.value === "ADHERENT_PERSONNE_PHYSIQUE";
        return r.value !== "ADHERENT_PERSONNE_PHYSIQUE";
    });

    const enregistrer = async () => {
        const ok = await f.soumettre(
            () => {
                const commun = { nom: v.nom.trim(), prenoms: v.prenoms.trim(), telephone: v.telephone, fonction: v.fonction, role: v.role, delegationId: versId(v.delegationId), adherentId: versId(v.adherentId) };
                return u
                    ? action.mutateAsync({ method: "patch", path: `/admin/users/${u.id}`, data: u.id === moiId ? { nom: commun.nom, prenoms: commun.prenoms, telephone: commun.telephone, fonction: commun.fonction } : commun, succes: "Compte enregistré", silencieux: true })
                    : action.mutateAsync({ method: "post", path: "/admin/users", data: { ...commun, email: v.email.trim() }, succes: "Compte créé : une invitation a été envoyée par e-mail", silencieux: true });
            },
            () => ({
                nom: !v.nom.trim() ? "Le nom est obligatoire." : "",
                prenoms: !v.prenoms.trim() ? "Les prénoms sont obligatoires." : "",
                email: !u && !/^\S+@\S+\.\S+$/.test(v.email.trim()) ? "Adresse e-mail invalide." : "",
                role: !v.role ? "Choisissez un rôle." : "",
                delegationId: v.role === "RESPONSABLE_DE_DELEGATION" && !v.delegationId ? "Choisissez la délégation." : "",
                adherentId: v.role && ROLES_OPH.includes(v.role as Role) && !v.adherentId ? "Choisissez l'OPH." : "",
            }),
        );
        if (ok) onClose();
    };

    return (
        <Modal open onClose={onClose} title={u ? "Modifier le compte" : "Nouveau compte du personnel"} description={u ? u.email : "La personne recevra un e-mail pour choisir son mot de passe."} footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button onClick={enregistrer} loading={action.isPending}>{u ? "Enregistrer" : "Créer et inviter"}</Button></>}>
            <div className="space-y-4">
                {f.erreurGlobale && <Alert kind="error">{f.erreurGlobale}</Alert>}
                <Grille>
                    <Input label="Prénoms" required value={v.prenoms} onChange={(e) => f.set("prenoms", e.target.value)} error={f.erreurs.prenoms} data-autofocus />
                    <Input label="Nom" required value={v.nom} onChange={(e) => f.set("nom", e.target.value)} error={f.erreurs.nom} />
                </Grille>
                {!u && <Input label="Adresse e-mail" type="email" required value={v.email} onChange={(e) => f.set("email", e.target.value)} error={f.erreurs.email} />}
                <Grille>
                    <Input label="Téléphone" type="tel" value={v.telephone} onChange={(e) => f.set("telephone", e.target.value)} />
                    <Input label="Fonction" value={v.fonction} onChange={(e) => f.set("fonction", e.target.value)} />
                </Grille>
                {u?.id === moiId ? (
                    <Alert kind="info">Vous ne pouvez pas modifier votre propre rôle.</Alert>
                ) : (
                    <>
                        <Select label="Rôle" required options={choixRoles.map((r) => ({ value: r.value, label: r.label }))} placeholder="Choisir…" value={v.role} onChange={(e) => f.set("role", e.target.value as Role)} error={f.erreurs.role} help={roles.find((r) => r.value === v.role)?.description} />
                        {v.role === "RESPONSABLE_DE_DELEGATION" && <Select label="Délégation" required options={(delegations ?? []).map((d) => ({ value: String(d.id), label: d.nom }))} placeholder="Choisir…" value={v.delegationId} onChange={(e) => f.set("delegationId", e.target.value)} error={f.erreurs.delegationId} />}
                        {estMembre && ROLES_OPH.includes(v.role as Role) && <Select label="OPH" required options={(ophs ?? []).map((o) => ({ value: String(o.id), label: o.denomination ?? "—" }))} placeholder="Choisir…" value={v.adherentId} onChange={(e) => f.set("adherentId", e.target.value)} error={f.erreurs.adherentId} />}
                    </>
                )}
            </div>
        </Modal>
    );
}

