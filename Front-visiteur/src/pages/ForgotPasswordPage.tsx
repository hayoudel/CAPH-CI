import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, ApiError } from '../api/client';
import { usePageTitle } from '../lib/usePageTitle';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { TextField } from '../ui/Field';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function ForgotPasswordPage() {
  usePageTitle('Mot de passe oublié');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!EMAIL.test(email.trim())) { setError('Saisissez une adresse e-mail valide. Exemple : nom@association.ci'); return; }
    setError(undefined);
    setBusy(true);
    try {
       await apiFetch('/auth/forgot-password', {
  method: 'POST',
  auth: false,
  body: {
    email: email.trim(),
  },
});
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Envoi impossible pour le moment. Réessayez.');
    } finally { setBusy(false); }
  }

  if (sent) {
    return (
      <>
       
<div className="w-full text-center animate-in fade-in slide-in-from-bottom-2 duration-500">
 

  {/* Message principal */}
  <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-5 text-left">
    <p className="text-sm leading-relaxed text-slate-600">
      Si un compte existe avec l'adresse :
    </p>

    <strong className="my-3 block break-all text-base font-semibold text-emerald-700">
      {email.trim()}
    </strong>

    <p className="text-sm leading-relaxed text-slate-600">
      Vous recevrez un e-mail contenant un lien pour réinitialiser votre mot de passe.
    </p>
  </div>

  {/* Information complémentaire */}
  <div className="mb-7 flex items-start gap-3 rounded-xl border border-amber-100 bg-amber-50 p-4 text-left">
    <span className="mt-0.5 text-lg text-amber-600" aria-hidden="true">
      ⓘ
    </span>
    <p className="text-sm leading-relaxed text-amber-800">
      Pensez à vérifier vos courriers indésirables. Le lien de réinitialisation ne peut être utilisé qu'une seule fois.
    </p>
  </div>

  {/* Bouton retour */}
  <Link
    to="/connexion"
    className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#006B35] px-5 py-3 font-semibold !text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-800 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
  >
    Retour à la connexion
    <span aria-hidden="true">→</span>
  </Link>
</div>

      </>
    );
  }
  return (
    <>
      <h1>Mot de passe oublié</h1>
      <p className="muted">Indiquez l’adresse e-mail de votre compte. Nous vous enverrons un lien pour choisir un nouveau mot de passe.</p>
      <form onSubmit={submit} noValidate>
        <TextField label="Adresse e-mail" type="email" autoComplete="username" inputMode="email" required
          value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
        <Button type="submit" block loading={busy}>Envoyer le lien</Button>
      </form>
      <div className="link-row"><Link to="/connexion">Retour à la connexion</Link></div>
    </>
  );
}
