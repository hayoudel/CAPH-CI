
import { useRef } from 'react';
import { Outlet } from 'react-router-dom';
import { useFocusOnNavigate } from '../lib/useFocusOnNavigate';
import { site } from '../lib/site';

const FRONT_ACCUEIL = import.meta.env.VITE_FRONT_ACCUEIL;

export function AuthLayout() {
  const main = useRef<HTMLElement>(null);
  useFocusOnNavigate(main);

  return (
    <div className="auth">
      <a className="skip-link" href="#contenu">
        Aller au contenu
      </a>

      <aside className="auth__aside on-dark">
        <a href={FRONT_ACCUEIL} aria-label={`${site.name} — retour à l'accueil`}>
          <img
            className="auth__logo"
            src="/logo.png"
            alt="Logo de la CAPH-CI"
            width="320"
            height="265"
          />
        </a>

        <div>
          <p className="auth__headline">
            L’espace des organisations membres
          </p>
          <p>
            Suivez votre adhésion, échangez avec la Coordination et retrouvez
            les informations utiles à votre association.
          </p>
        </div>
      </aside>

      <main
        id="contenu"
        ref={main}
        tabIndex={-1}
        className="auth__main"
      >
        <div className="auth__back">
          <a href={FRONT_ACCUEIL}>Aller au site</a>
        </div>

        <div className="auth__panel">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
