import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, Mail } from "lucide-react";
import { api, apiError } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Feedback";
import { Input } from "@/components/ui/Field";
import { AuthLayout } from "./AuthLayout";

export function MotDePasseOubliePage() {
    const [email, setEmail] = useState("");
    const [envoye, setEnvoye] = useState(false);
    const [erreur, setErreur] = useState("");
    const [chargement, setChargement] = useState(false);

    const envoyer = async (e: FormEvent) => {
        e.preventDefault();
        setChargement(true);
        setErreur("");
        try {
            await api.post("/auth/forgot-password", { email: email.trim() });
            setEnvoye(true);
        } catch (err) {
            setErreur(apiError(err).message);
        } finally {
            setChargement(false);
        }
    };

    return (
        <AuthLayout titre="Mot de passe oublié" description="Indiquez votre adresse e-mail : vous recevrez un lien pour choisir un nouveau mot de passe.">
            {envoye ? (
                <div className="space-y-4">
                    <Alert kind="success">Si un compte existe pour cette adresse, un e-mail vient d'être envoyé. Le lien est valable 1 heure.</Alert>
                    <Link to="/connexion" className="block text-center text-sm font-semibold text-brand-600 hover:underline">Retour à la connexion</Link>
                </div>
            ) : (
                <form onSubmit={envoyer} className="space-y-4" noValidate>
                    {erreur && <Alert kind="error">{erreur}</Alert>}
                    <Input label="Adresse e-mail" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} leftIcon={<Mail />} required />
                    <Button type="submit" className="w-full" loading={chargement} disabled={!email}>Envoyer le lien</Button>
                    <Link to="/connexion" className="block text-center text-sm font-medium text-muted hover:text-ink">Retour à la connexion</Link>
                </form>
            )}
        </AuthLayout>
    );
}

const REGLE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{10,}$/;

export function ReinitialiserPage() {
    const [params] = useSearchParams();
    const token = params.get("token") ?? "";
    const invitation = params.get("invitation") === "1";
    const [mdp, setMdp] = useState("");
    const [confirmation, setConfirmation] = useState("");
    const [erreur, setErreur] = useState("");
    const [ok, setOk] = useState(false);
    const [chargement, setChargement] = useState(false);

    const valider = async (e: FormEvent) => {
        e.preventDefault();
        setErreur("");
        if (!REGLE.test(mdp)) return setErreur("Au moins 10 caractères, dont une majuscule, une minuscule et un chiffre.");
        if (mdp !== confirmation) return setErreur("Les deux mots de passe ne sont pas identiques.");
        setChargement(true);
        try {
            await api.post("/auth/reset-password", { token, nouveauMotDePasse: mdp });
            setOk(true);
        } catch (err) {
            setErreur(apiError(err).message);
        } finally {
            setChargement(false);
        }
    };

    if (!token)
        return (
            <AuthLayout titre="Lien incomplet">
                <Alert kind="error">Ce lien est incomplet. Utilisez le lien reçu par e-mail ou faites une nouvelle demande.</Alert>
                <Link to="/mot-de-passe-oublie" className="mt-4 block text-center text-sm font-semibold text-brand-600 hover:underline">Nouvelle demande</Link>
            </AuthLayout>
        );

    return (
        <AuthLayout titre={invitation ? "Activer votre compte" : "Nouveau mot de passe"} description={invitation ? "Choisissez le mot de passe de votre compte CAPH-CI." : undefined}>
            {ok ? (
                <div className="space-y-4 text-center">
                    <CheckCircle2 className="mx-auto size-10 text-emerald-600" aria-hidden />
                    <p className="text-sm">{invitation ? "Votre compte est activé." : "Votre mot de passe a été modifié."} Vous pouvez vous connecter.</p>
                    <Link to="/connexion"><Button className="w-full">Se connecter</Button></Link>
                </div>
            ) : (
                <form onSubmit={valider} className="space-y-4" noValidate>
                    {erreur && <Alert kind="error">{erreur}</Alert>}
                    <Input label="Mot de passe" type="password" autoComplete="new-password" value={mdp} onChange={(e) => setMdp(e.target.value)} help="Au moins 10 caractères, dont une majuscule, une minuscule et un chiffre." required />
                    <Input label="Confirmation" type="password" autoComplete="new-password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} required />
                    <Button type="submit" className="w-full" loading={chargement}>{invitation ? "Activer mon compte" : "Enregistrer"}</Button>
                </form>
            )}
        </AuthLayout>
    );
}
