import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";
import { apiError } from "@/lib/api";
import { useAuth, type Defi } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Feedback";
import { Input } from "@/components/ui/Field";
import { AuthLayout } from "./AuthLayout";

export default function ConnexionPage() {
    const { user, connexion, verifierCode, renvoyerCode } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const destination = (location.state as { from?: string } | null)?.from ?? "/";

    const [email, setEmail] = useState("");
    const [motDePasse, setMotDePasse] = useState("");
    const [voir, setVoir] = useState(false);
    const [defi, setDefi] = useState<Defi | null>(null);
    const [code, setCode] = useState("");
    const [erreur, setErreur] = useState("");
    const [info, setInfo] = useState("");
    const [chargement, setChargement] = useState(false);
    const [attente, setAttente] = useState(0);
    const codeRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (attente <= 0) return;
        const t = setTimeout(() => setAttente((a) => a - 1), 1000);
        return () => clearTimeout(t);
    }, [attente]);
    useEffect(() => {
        if (defi) codeRef.current?.focus();
    }, [defi]);

    if (user) return <Navigate to={destination} replace />;

    const etape1 = async (e: FormEvent) => {
        e.preventDefault();
        setErreur("");
        setChargement(true);
        try {
            const r = await connexion(email.trim(), motDePasse);
            if (r) {
                setDefi(r);
                setAttente(60);
                setMotDePasse("");
            } else navigate(destination, { replace: true });
        } catch (err) {
            setErreur(err instanceof Error && !("isAxiosError" in err) ? err.message : apiError(err).message);
        } finally {
            setChargement(false);
        }
    };

    const etape2 = async (e: FormEvent) => {
        e.preventDefault();
        if (!defi) return;
        setErreur("");
        if (!/^\d{6}$/.test(code)) return setErreur("Saisissez les 6 chiffres reçus par e-mail.");
        setChargement(true);
        try {
            await verifierCode(defi.challengeId, code);
            navigate(destination, { replace: true });
        } catch (err) {
            const { message, status } = apiError(err);
            setErreur(message);
            setCode("");
            // Code expiré ou trop d'essais : retour à l'étape 1
            if (status === 429 || /reconnecter/i.test(message)) setDefi(null);
        } finally {
            setChargement(false);
        }
    };

    const renvoyer = async () => {
        if (!defi) return;
        setErreur("");
        try {
            setDefi(await renvoyerCode(defi.challengeId));
            setAttente(60);
            setCode("");
            setInfo("Un nouveau code vient d'être envoyé. L'ancien n'est plus valable.");
        } catch (err) {
            setErreur(apiError(err).message);
        }
    };

    if (defi)
        return (
            <AuthLayout
                titre="Vérification en deux étapes"
                description={<>Un code à 6 chiffres a été envoyé à <strong className="text-ink">{defi.emailMasque}</strong>. Il est valable {Math.round(defi.expireDans / 60)} minutes.</>}
            >
                <form onSubmit={etape2} className="space-y-4" noValidate>
                    {erreur && <Alert kind="error">{erreur}</Alert>}
                    {info && !erreur && <Alert kind="info">{info}</Alert>}
                    <Input
                        ref={codeRef}
                        label="Code de connexion"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        pattern="\d{6}"
                        maxLength={6}
                        value={code}
                        onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                        leftIcon={<ShieldCheck />}
                        className="[&_input]:text-center [&_input]:text-xl [&_input]:tracking-[0.5em] [&_input]:tabular-nums"
                        required
                    />
                    <Button type="submit" className="w-full" size="lg" loading={chargement}>Valider le code</Button>
                    <div className="flex items-center justify-between text-sm">
                        <button type="button" onClick={() => (setDefi(null), setErreur(""), setInfo(""))} className="inline-flex items-center gap-1 font-medium text-muted hover:text-ink">
                            <ArrowLeft className="size-4" aria-hidden /> Retour
                        </button>
                        <Button variant="link" onClick={renvoyer} disabled={attente > 0}>
                            {attente > 0 ? `Renvoyer le code (${attente} s)` : "Renvoyer le code"}
                        </Button>
                    </div>
                </form>
            </AuthLayout>
        );

    return (
        <AuthLayout titre="Connexion" description="Accès réservé au personnel de la CAPH-CI.">
            <form onSubmit={etape1} className="space-y-4" noValidate>
                {erreur && <Alert kind="error">{erreur}</Alert>}
                <Input label="Adresse e-mail" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} leftIcon={<Mail />} required />
                <Input
                    label="Mot de passe"
                    type={voir ? "text" : "password"}
                    autoComplete="current-password"
                    value={motDePasse}
                    onChange={(e) => setMotDePasse(e.target.value)}
                    leftIcon={<Lock />}
                    required
                    labelAction={<Link to="/mot-de-passe-oublie" className="text-[13px] font-medium text-brand-600 hover:underline">Mot de passe oublié ?</Link>}
                    rightSlot={
                        <button type="button" onClick={() => setVoir((v) => !v)} className="rounded p-1.5 text-muted hover:text-ink" aria-label={voir ? "Masquer le mot de passe" : "Afficher le mot de passe"}>
                            {voir ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                        </button>
                    }
                />
                <Button type="submit" className="w-full" size="lg" loading={chargement} disabled={!email || !motDePasse}>Continuer</Button>
                <p className="text-center text-[13px] text-muted">Un code de vérification vous sera envoyé par e-mail.</p>
            </form>
        </AuthLayout>
    );
}
