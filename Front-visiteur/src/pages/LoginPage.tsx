
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Link,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom';

import { useFocusOnNavigate } from '../lib/useFocusOnNavigate';
import { usePageTitle } from '../lib/usePageTitle';
import { homePathFor, useAuth } from '../context/AuthContext';
import { ApiError } from '../api/client';
import { site } from '../lib/site';

import { BackLink } from '../ui/BackLink';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Checkbox, PasswordField, TextField } from '../ui/Field';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* =====================================================
   AUTH LAYOUT
   Volet gauche : identité de la CAPH-CI
   Volet droit : contenu des pages d'authentification
===================================================== */

export function AuthLayout() {
  const main = useRef<HTMLElement>(null);

  useFocusOnNavigate(main);

  return (
    <div className="auth">
      <a className="skip-link" href="#contenu">
        Aller au contenu
      </a>

      {/* VOLET GAUCHE */}
      <aside className="auth__aside on-dark">
        <Link to="/" aria-label={`${site.name} — retour à l'accueil`}>
          <img
            className="auth__logo"
            src="/logo-caph-ci.png"
            alt="Logo de la CAPH-CI"
            width="320"
            height="265"
          />
        </Link>

        <div>
          <p className="auth__headline">
            L’espace des organisations membres
          </p>

          <p>
            Suivez votre adhésion, échangez avec la Coordination et
            retrouvez les informations utiles à votre association.
          </p>
        </div>

        <span className="tricolor" aria-hidden="true" />
      </aside>

      {/* VOLET DROIT */}
      <main
        id="contenu"
        ref={main}
        tabIndex={-1}
        className="auth__main"
      >
        <div className="auth__back">
          <BackLink fallback="/" />
          <Link to="/">Aller au site</Link>
        </div>

        <div className="auth__panel">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

/* =====================================================
   LOGIN PAGE
   Formulaire de connexion dans le volet droit
===================================================== */

export default function LoginPage() {
  usePageTitle('Connexion');

  const { user, login } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);

  const [errors, setErrors] = useState<{
    email?: string;
    password?: string;
  }>({});

  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (formError) alertRef.current?.focus();
  }, [formError]);

  if (user && !busy) {
    return <Navigate to={from ?? homePathFor(user)} replace />;
  }


async function submit(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  console.log('1. Formulaire soumis');

  const next: typeof errors = {};

  if (!email.trim()) next.email = 'Saisissez votre adresse e-mail.';
  else if (!EMAIL.test(email.trim())) next.email = 'Adresse e-mail invalide.';

  if (!password) next.password = 'Saisissez votre mot de passe.';

  setErrors(next);
  setFormError(null);

  if (next.email) {
    emailRef.current?.focus();
    return;
  }

  if (next.password) {
    passwordRef.current?.focus();
    return;
  }

  setBusy(true);

  try {
    console.log('2. Appel de login()');

    const connectedUser = await login(
      { email: email.trim(), password },
      remember,
    );

    console.log('3. Authentification réussie :', connectedUser);

    console.log('4. Redirection vers A');

    window.location.href = 'http://localhost:5174/admin';

  } catch (err) {
    console.error('Échec de connexion :', err);

    setFormError(
      err instanceof ApiError
        ? err.message
        : 'Connexion impossible pour le moment. Réessayez.',
    );

    setBusy(false);
  }
}


  return (
    <>
      <h1>Se connecter</h1>

      <p className="muted">
        Utilisez l’adresse e-mail de votre compte.
      </p>

      {formError && (
        <Alert
          ref={alertRef}
          kind="error"
          title="Connexion impossible"
        >
          {formError}
        </Alert>
      )}

     <form onSubmit={submit} noValidate>
        <TextField
          ref={emailRef}
          label="Adresse e-mail"
          type="email"
          autoComplete="username"
          inputMode="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
        />

        <PasswordField
          ref={passwordRef}
          label="Mot de passe"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />

        <Checkbox
          label="Rester connecté(e) pendant 30 jours sur cet appareil"
          checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
        />

        <Button type="submit" block loading={busy}>
          {busy ? 'Connexion…' : 'Se connecter'}
        </Button>
      </form>

      <div className="link-row">
        <Link to="/mot-de-passe-oublie">
          Mot de passe oublié ?
        </Link>

        <Link to="/adherer/informations">
          Pas encore membre ?
        </Link>
      </div>
     
    </>
  );
}
