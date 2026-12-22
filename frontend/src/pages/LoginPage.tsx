import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import type { CodeRequis } from '../api/types';
import { homePathFor, useAuth } from '../auth/AuthContext';
import { usePageTitle } from '../lib/usePageTitle';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { PasswordField, TextField } from '../ui/Field';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const erreurEmail = (v: string) => (!v.trim() ? 'Saisissez votre adresse e-mail.'
  : !EMAIL.test(v.trim()) ? 'Cette adresse e-mail n’est pas valide. Exemple : nom@association.ci' : undefined);

export function LoginPage() {
  usePageTitle('Connexion');
  const { user, login, verifyCode, resendCode } = useAuth();
  const navigate = useNavigate();
  const etat = useLocation().state as { from?: string; flash?: string } | null;
  const from = etat?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [defi, setDefi] = useState<CodeRequis | null>(null);
  const [code, setCode] = useState('');
  const [info, setInfo] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ email?: string; password?: string; code?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'login' | 'code' | 'resend' | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const [focusResume, setFocusResume] = useState(0);

  useEffect(() => { if (formError) alertRef.current?.focus(); }, [formError]);
  useEffect(() => { if (defi) codeRef.current?.focus(); }, [defi]);
  useEffect(() => { if (focusResume) summaryRef.current?.focus(); }, [focusResume]);

  if (user && !busy) return <Navigate to={from ?? homePathFor(user)} replace />;
  const erreur = (err: unknown, defaut: string) => setFormError(err instanceof ApiError ? err.message : defaut);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    next.email = erreurEmail(email);
    if (!password) next.password = 'Saisissez votre mot de passe.';
    setErrors(next);
    setFormError(null);
    // Plusieurs erreurs : le résumé reçoit le focus et donne accès à chaque champ.
    if (next.email && next.password) { setFocusResume((n) => n + 1); return; }
    if (next.email) { emailRef.current?.focus(); return; }
    if (next.password) { passwordRef.current?.focus(); return; }

    setBusy('login');
    try {
      const r = await login(email.trim().toLowerCase(), password);
      if ('etape' in r) { setDefi(r); setCode(''); setInfo(null); setBusy(null); return; }
      navigate(from ?? homePathFor(r), { replace: true });
    } catch (err) {
      erreur(err, 'Connexion impossible pour le moment. Réessayez.');
      setBusy(null);
    }
  }

  async function submitCode(e: FormEvent) {
    e.preventDefault();
    setFormError(null); setInfo(null);
    if (!/^\d{6}$/.test(code.trim())) { setErrors({ code: 'Le code contient 6 chiffres.' }); codeRef.current?.focus(); return; }
    setErrors({});
    setBusy('code');
    try {
      const u = await verifyCode(defi!.challengeId, code.trim());
      navigate(from ?? homePathFor(u), { replace: true });
    } catch (err) {
      erreur(err, 'Vérification impossible pour le moment. Réessayez.');
      setBusy(null);
    }
  }

  async function renvoyer() {
    setFormError(null); setInfo(null); setBusy('resend');
    try {
      const r = await resendCode(defi!.challengeId);
      setDefi(r); setCode('');
      setInfo(`Un nouveau code a été envoyé à ${r.emailMasque}.`);
    } catch (err) {
      erreur(err, 'Envoi impossible pour le moment. Réessayez.');
    } finally { setBusy(null); }
  }

  if (defi) {
    return (
      <>
        <h1>Code de connexion</h1>
        <p className="muted">Nous avons envoyé un code à 6 chiffres à <strong>{defi.emailMasque}</strong>. Il est valable {Math.round(defi.expireDans / 60)} minutes.</p>
        {formError && <Alert ref={alertRef} kind="error" title="Connexion impossible">{formError}</Alert>}
        {info && <Alert kind="success">{info}</Alert>}
        <form onSubmit={submitCode} noValidate>
          <TextField ref={codeRef} label="Code reçu par e-mail" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required
            value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} error={errors.code} hint="Pensez à regarder dans vos courriers indésirables." />
          <Button type="submit" block loading={busy === 'code'}>{busy === 'code' ? 'Vérification…' : 'Valider le code'}</Button>
        </form>
        <div className="link-row">
          <button type="button" className="link-btn" disabled={busy !== null} onClick={() => void renvoyer()}>{busy === 'resend' ? 'Envoi…' : 'Renvoyer un code'}</button>
          <button type="button" className="link-btn" onClick={() => { setDefi(null); setPassword(''); setFormError(null); setInfo(null); }}>Changer de compte</button>
        </div>
      </>
    );
  }

  return (
    <>
      <h1>Se connecter</h1>
      <p className="muted">Espace des membres de la CAPH-CI. Utilisez l’adresse e-mail de votre compte.</p>
      {etat?.flash && !formError && <Alert kind="success" title="C’est fait">{etat.flash}</Alert>}
      {formError && <Alert ref={alertRef} kind="error" title="Connexion impossible">{formError}</Alert>}
      {errors.email && errors.password && (
        <Alert ref={summaryRef} kind="error" title="2 champs sont à corriger">
          <ul>
            <li><button type="button" className="linklike" onClick={() => emailRef.current?.focus()}>Adresse e-mail : {errors.email}</button></li>
            <li><button type="button" className="linklike" onClick={() => passwordRef.current?.focus()}>Mot de passe : {errors.password}</button></li>
          </ul>
        </Alert>
      )}
      <form onSubmit={submit} noValidate>
        <TextField ref={emailRef} label="Adresse e-mail" type="email" autoComplete="username" inputMode="email" required
          value={email} onChange={(e) => { setEmail(e.target.value); if (errors.email && !erreurEmail(e.target.value)) setErrors((x) => ({ ...x, email: undefined })); }}
          onBlur={() => { if (email.trim()) setErrors((x) => ({ ...x, email: erreurEmail(email) })); }} error={errors.email} />
        <PasswordField ref={passwordRef} label="Mot de passe" autoComplete="current-password" required
          value={password} onChange={(e) => { setPassword(e.target.value); if (errors.password && e.target.value) setErrors((x) => ({ ...x, password: undefined })); }} error={errors.password} />
        <Button type="submit" block loading={busy === 'login'}>{busy === 'login' ? 'Connexion…' : 'Se connecter'}</Button>
      </form>
      <div className="link-row">
        <Link to="/mot-de-passe-oublie">Mot de passe oublié ?</Link>
<a
  href={import.meta.env.VITE_FRONT_MEMBRES}
   style={{ cursor: 'pointer', pointerEvents: 'auto', zIndex: 10 }}
>
  Pas encore membre ?
</a>      
</div>

    </>
    
  );

}
