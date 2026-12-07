
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../../api';
import type {
  MembershipCategory,
  MembershipRequirements,
} from '../../types';
import {
  formatFcfa,
  PERIODICITY,
  REQUIREMENT_LABELS,
} from '../../lib/adhesion';
import { loadDraft } from '../../lib/draft';
import { usePageTitle } from '../../lib/usePageTitle';
import { Alert } from '../../ui/Alert';
import { LinkButton } from '../../ui/Button';
import { Spinner } from '../../ui/Spinner';
import PageHero from '../../components/PageHero';

export function AdhesionInfoPage() {
  usePageTitle('Adhérer à la CAPH-CI');

  const reqs = useQuery<MembershipRequirements>({
    queryKey: ['requirements', 'PM_ORGANISATION'],
    queryFn: () => api.membershipRequirements('PM_ORGANISATION'),
  });

  const cats = useQuery<MembershipCategory[]>({
    queryKey: ['categories'],
    queryFn: () => api.membershipCategories(),
  });

  const draft = loadDraft();

  if (reqs.isLoading) {
    return (
      <div className="adhesion-info-page">
        <PageHero
          title="Adhérer à la CAPH-CI"
          subtitle="Consultez les conditions, les étapes et les pièces nécessaires avant de déposer votre demande."
          breadcrumbs={[
            { label: 'Adhérer', page: 'adhesion' },
            { label: 'Conditions d’adhésion' },
          ]}
        />
        <div className="adhesion-info-content">
          <Spinner />
        </div>
      </div>
    );
  }

  if (reqs.isError || !reqs.data) {
    return (
      <div className="adhesion-info-page">
        <PageHero
          title="Adhérer à la CAPH-CI"
          breadcrumbs={[
            { label: 'Adhérer', page: 'adhesion' },
            { label: 'Conditions d’adhésion' },
          ]}
        />
        <div className="adhesion-info-content">
          <Alert kind="error" title="Chargement impossible">
            {reqs.error?.message}
          </Alert>
        </div>
      </div>
    );
  }

  const r = reqs.data;
  const upcoming = (cats.data ?? []).filter((c) => !c.isOpen);

  return (
    <div className="adhesion-info-page">
      <PageHero
        title="Adhérer à la CAPH-CI"
        subtitle="Consultez les conditions, les étapes et les pièces nécessaires avant de déposer votre demande."
        breadcrumbs={[
          { label: 'Adhérer', page: 'adhesion' },
          { label: 'Conditions d’adhésion' },
        ]}
      />

      <main className="adhesion-info-content">
        {/* Première rangée : informations et catégorie */}
        <div className="adhesion-info-top">
          <section className="adhesion-info-notice">
            <p>
              Déposez votre demande en ligne, sans créer de compte.
              Comptez environ 20 minutes ; vous pouvez enregistrer
              et reprendre plus tard.
            </p>
          </section>

          <section className="adhesion-info-category">
            <h2>Demande pour : {r.category.label}</h2>

            <div className="adhesion-info-actions">
              <LinkButton to="/adherer/demande">
                {draft ? 'Continuer ma demande' : 'Commencer ma demande'}
              </LinkButton>

              <LinkButton to="/adherer/suivi" variant="secondary">
                Suivre un dossier déposé
              </LinkButton>
            </div>

            {draft && (
              <p className="adhesion-info-draft">
                Une demande est en cours dans ce navigateur.
              </p>
            )}
          </section>
        </div>

        {/* Deux colonnes d'informations */}
        <div className="adhesion-info-grid">
          <section className="adhesion-info-card" aria-labelledby="qui">
            <h2 id="qui">Qui peut demander l’adhésion ?</h2>

            <p>{r.eligibility.intro}</p>

            <ul>
              {r.eligibility.criteria.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>

            {upcoming.length > 0 && (
              <p className="adhesion-info-muted">
                Seule la catégorie « Organisation » est ouverte pour
                l’instant. Les autres catégories ouvriront plus tard :
                {' '}{upcoming.map((c) => c.label).join(' ; ')}.
              </p>
            )}
          </section>

          <section className="adhesion-info-card" aria-labelledby="etapes">
            <h2 id="etapes">Comment ça se passe ?</h2>

            <ol className="adhesion-info-steps">
              {r.procedure.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ol>
          </section>

          <section className="adhesion-info-card" aria-labelledby="pieces">
            <h2 id="pieces">Pièces à préparer</h2>

            <p className="adhesion-info-intro">
              Formats admis : PDF, JPG ou PNG. 10 Mo maximum par fichier.
            </p>

            <ul className="adhesion-info-documents">
              {r.documents.map((d) => (
                <li key={d.type}>
                  <span className="adhesion-info-document-title">
                    {d.label}
                  </span>
                  <span className="adhesion-info-document-meta">
                    {REQUIREMENT_LABELS[d.requirement]}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="adhesion-info-card" aria-labelledby="conditions">
            <h2 id="conditions">À savoir</h2>

            <ul>
              {r.conditions.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </section>
        </div>

        {/* Tableau des droits sur toute la largeur */}
        {r.fees.length > 0 && (
          <section className="adhesion-info-card adhesion-info-fees" aria-labelledby="droits">
            <h2 id="droits">Droits d’adhésion</h2>

            <div className="adhesion-info-table-wrap">
              <table className="adhesion-info-table">
                <caption className="sr-only">
                  Barème des droits d’adhésion
                </caption>

                <thead>
                  <tr>
                    <th scope="col">Droit</th>
                    <th scope="col">Montant indicatif</th>
                  </tr>
                </thead>

                <tbody>
                  {r.fees.map((f) => (
                    <tr key={f.code}>
                      <th scope="row">{f.label}</th>
                      <td>
                        {formatFcfa(f.amountFcfa)}{' '}
                        {PERIODICITY[f.periodicity] ?? ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="adhesion-info-muted">
              {r.feesNotice}
            </p>
          </section>
        )}

        {/* Actions finales */}
        <div className="adhesion-info-footer">
          <LinkButton to="/adherer/demande">
            {draft ? 'Continuer ma demande' : 'Commencer ma demande'}
          </LinkButton>

          <Link to="/adherer" className="adhesion-info-back">
            Retour à la page d’adhésion
          </Link>
        </div>
      </main>
    </div>
  );
}
