import { useAuth } from "@/context/AuthContext";
import { useAction } from "@/hooks/useApi";
import { useFormulaire } from "@/hooks/useFormulaire";
import { formatDateTime } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, InfoRow } from "@/components/ui/Card";
import { Alert } from "@/components/ui/Feedback";
import { Input } from "@/components/ui/Field";
import { Page } from "@/components/shared";

const REGLE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{10,}$/;

export default function ProfilPage() {
    const { user } = useAuth();
    const action = useAction();
    const f = useFormulaire({ motDePasseActuel: "", nouveauMotDePasse: "", confirmation: "" });
    const v = f.valeurs;
    if (!user) return null;
    const changer = async () => {
        const ok = await f.soumettre(
            () => action.mutateAsync({ method: "post", path: "/auth/change-password", data: { motDePasseActuel: v.motDePasseActuel, nouveauMotDePasse: v.nouveauMotDePasse }, succes: "Mot de passe modifié", silencieux: true }),
            () => ({
                motDePasseActuel: !v.motDePasseActuel ? "Saisissez votre mot de passe actuel." : "",
                nouveauMotDePasse: !REGLE.test(v.nouveauMotDePasse) ? "Au moins 10 caractères, dont une majuscule, une minuscule et un chiffre." : "",
                confirmation: v.confirmation !== v.nouveauMotDePasse ? "Les deux mots de passe ne sont pas identiques." : "",
            }),
        );
        if (ok) f.reset({ motDePasseActuel: "", nouveauMotDePasse: "", confirmation: "" });
    };
    return (
        <Page titre="Mon profil">
            <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader title="Mon compte" description="Pour modifier ces informations, contactez l'Administrateur général." />
                    <dl className="divide-y divide-line">
                        <InfoRow label="Nom">{`${user.prenoms} ${user.nom}`}</InfoRow>
                        <InfoRow label="E-mail">{user.email}</InfoRow>
                        <InfoRow label="Rôle">{user.roleLibelle}</InfoRow>
                        <InfoRow label="Fonction">{user.fonction}</InfoRow>
                        <InfoRow label="Téléphone">{user.telephone}</InfoRow>
                        <InfoRow label="Dernière connexion">{formatDateTime(user.derniereConnexion)}</InfoRow>
                    </dl>
                </Card>
                <Card>
                    <CardHeader title="Changer de mot de passe" />
                    <form onSubmit={(e) => (e.preventDefault(), changer())} className="space-y-4" noValidate>
                        {f.erreurGlobale && <Alert kind="error">{f.erreurGlobale}</Alert>}
                        <Input type="password" label="Mot de passe actuel" autoComplete="current-password" value={v.motDePasseActuel} onChange={(e) => f.set("motDePasseActuel", e.target.value)} error={f.erreurs.motDePasseActuel} />
                        <Input type="password" label="Nouveau mot de passe" autoComplete="new-password" value={v.nouveauMotDePasse} onChange={(e) => f.set("nouveauMotDePasse", e.target.value)} error={f.erreurs.nouveauMotDePasse} help="Au moins 10 caractères, dont une majuscule, une minuscule et un chiffre." />
                        <Input type="password" label="Confirmation" autoComplete="new-password" value={v.confirmation} onChange={(e) => f.set("confirmation", e.target.value)} error={f.erreurs.confirmation} />
                        <Button type="submit" loading={action.isPending}>Modifier le mot de passe</Button>
                    </form>
                </Card>
            </div>
        </Page>
    );
}
