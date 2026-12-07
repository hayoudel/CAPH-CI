import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import type { PiecesAdhesion } from '../../api/types';
import { usePageTitle } from '../../lib/usePageTitle';
import { Alert } from '../../ui/Alert';
import { LinkButton } from '../../ui/Button';
import { Spinner } from '../../ui/Spinner';

export const usePiecesAdhesion = () =>
  useQuery({ queryKey: ['adhesion', 'pieces'], queryFn: () => api<PiecesAdhesion>('/public/membership-requests/requirements', { auth: false }), staleTime: 3_600_000 });

function Pieces({ titre, pieces }: { titre: string; pieces: PiecesAdhesion[keyof PiecesAdhesion] }) {
  return (
    <>
      <h3>{titre}</h3>
      <ul>{pieces.map((p) => <li key={p.libelle}>{p.libelle}{p.obligatoire ? ' (obligatoire)' : ' (si disponible)'}</li>)}</ul>
    </>
  );
}

export function AdhesionInfoPage() {
  usePageTitle('Adhérer à la CAPH-CI');
  const pieces = usePiecesAdhesion();
  return (
    <div className="container container--narrow stack">
      <div className="page-head">
        <h1>Adhérer à la CAPH-CI</h1>
        <p>Déposez votre demande en ligne, sans créer de compte. Préparez vos pièces justificatives : elles se joignent au moment du dépôt.</p>
      </div>
      <div className="panel panel--soft">
        <div className="row">
          <LinkButton to="/adhesion/demande">Déposer ma demande</LinkButton>
          <LinkButton to="/adhesion/suivi" variant="secondary">Suivre un dossier déposé</LinkButton>
        </div>
      </div>
      <section className="panel" aria-labelledby="qui">
        <h2 id="qui" className="panel__title">Qui peut demander l’adhésion ?</h2>
        <ul>
          <li><strong>Une organisation de personnes handicapées (OPH)</strong> légalement déclarée : association, fédération, union.</li>
          <li><strong>Une personne physique</strong> : personne handicapée, parent ou tuteur, ou personne engagée pour la cause des personnes handicapées.</li>
        </ul>
        <p className="item__meta">Une OPH déjà membre peut aussi demander le renouvellement de son adhésion avec son numéro d’adhérent.</p>
      </section>
      <section className="panel" aria-labelledby="pieces">
        <h2 id="pieces" className="panel__title">Pièces à préparer</h2>
        {pieces.isLoading && <Spinner />}
        {pieces.isError && <Alert kind="error" title="Chargement impossible">{pieces.error.message}</Alert>}
        {pieces.data && (
          <>
            <Pieces titre="Organisation (OPH)" pieces={pieces.data.PERSONNE_MORALE} />
            <Pieces titre="Personne physique" pieces={pieces.data.PERSONNE_PHYSIQUE} />
            <p className="item__meta">PDF, Word ou image, 10 Mo au plus par fichier, 10 fichiers au maximum.</p>
          </>
        )}
      </section>
      <section className="panel" aria-labelledby="etapes">
        <h2 id="etapes" className="panel__title">Comment se passe l’étude du dossier ?</h2>
        <ol>
          <li>Vous déposez le formulaire et les pièces : vous recevez un <strong>numéro de dossier</strong> par e-mail.</li>
          <li>Le service des adhésions vérifie le dossier ; il peut vous demander un complément.</li>
          <li>La décision vous est communiquée par e-mail. Si elle est favorable, les comptes de l’espace membres sont créés et vous recevez une invitation.</li>
        </ol>
        <p>Suivez l’avancement à tout moment avec votre numéro de dossier et votre adresse e-mail.</p>
      </section>
    </div>
  );
}
