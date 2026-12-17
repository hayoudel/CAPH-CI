import { forwardRef, type ReactNode } from 'react';
import { Button } from './Button';

/**
 * Progression d'un parcours en plusieurs étapes, placée avant le formulaire.
 * Ordinateur : étapes nommées et barre segmentée. Mobile : « Étape X sur N », nom de l'étape et barre compacte.
 * L'état de chaque étape est écrit en toutes lettres : la couleur n'est jamais le seul repère.
 */
export function Progression({ etapes, courante, onAller }: { etapes: string[]; courante: number; onAller?: (i: number) => void }) {
  const etat = (i: number) => (i < courante ? 'faite' : i === courante ? 'courante' : 'a-venir');
  const libelle = { faite: 'Terminée', courante: 'En cours', 'a-venir': 'À venir' } as const;
  return (
    <nav className="progression" aria-label="Progression">
      <p className="progression__mobile">
        <strong>Étape {courante + 1} sur {etapes.length}</strong> · {etapes[courante]}
      </p>
      <div className="progression__compact" aria-hidden="true">
        {etapes.map((e, i) => <span key={e} data-etat={etat(i)} />)}
      </div>
      <ol className="progression__etapes">
        {etapes.map((e, i) => {
          const s = etat(i);
          const contenu = (
            <>
              <span className="progression__num">{s === 'faite' ? '✓' : i + 1}</span>
              <span className="progression__texte">
                <span className="progression__nom">{e}</span>
                <span className="progression__etat">{libelle[s]}</span>
              </span>
            </>
          );
          return (
            <li key={e} data-etat={s} aria-current={s === 'courante' ? 'step' : undefined}>
              {s === 'faite' && onAller
                ? <button type="button" className="progression__lien" onClick={() => onAller(i)}>{contenu}<span className="sr-only"> : revenir à cette étape</span></button>
                : <span className="progression__lien">{contenu}</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Titre de l'étape affichée : reçoit le focus à chaque changement d'étape. */
export const TitreEtape = forwardRef<HTMLHeadingElement, { children: ReactNode }>(function TitreEtape({ children }, ref) {
  return <h2 ref={ref} tabIndex={-1} className="panel__title etape__titre">{children}</h2>;
});

/**
 * Actions d'une étape. Ordinateur : « Étape précédente » à gauche, actions à droite (principale à l'extrême droite).
 * Mobile : actions empilées sur toute la largeur, action principale en premier.
 */
export function ActionsEtape({ onPrecedent, principale, autres }: { onPrecedent?: () => void; principale: ReactNode; autres?: ReactNode }) {
  return (
    <div className="actions-etape">
      <div className="actions-etape__main">{principale}{autres}</div>
      {onPrecedent && <Button variant="secondary" onClick={onPrecedent}>Étape précédente</Button>}
    </div>
  );
}

/** Résumé des erreurs : chaque ligne mène au champ concerné (repéré par son attribut name). */
export const ResumeErreurs = forwardRef<HTMLDivElement, { erreurs: Record<string, string>; libelles?: Record<string, string> }>(
  function ResumeErreurs({ erreurs, libelles = {} }, ref) {
    const liste = Object.entries(erreurs);
    if (!liste.length) return null;
    const aller = (k: string) => {
      const el = document.querySelector<HTMLElement>(`[name="${k}"]`);
      el?.scrollIntoView({ block: 'center' });
      el?.focus();
    };
    return (
      <div ref={ref} tabIndex={-1} id="form-errors" className="alert alert--error" role="alert">
        <span className="alert__icon" aria-hidden="true">!</span>
        <div className="alert__body">
          <p className="alert__title">{liste.length > 1 ? `${liste.length} champs sont à corriger` : 'Un champ est à corriger'}</p>
          <ul>
            {liste.map(([k, m]) => (
              <li key={k}><button type="button" className="linklike" onClick={() => aller(k)}>{libelles[k] ? `${libelles[k]} : ` : ''}{m}</button></li>
            ))}
          </ul>
        </div>
      </div>
    );
  },
);

/** Retire les clés sans message (undefined) d'un objet d'erreurs. */
export const sansVides = (e: Record<string, string | undefined>) =>
  Object.fromEntries(Object.entries(e).filter((x): x is [string, string] => !!x[1]));
