import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import type { Cotisation } from '../../api/types';
import { formatDate, formatXof, STATUTS_COTISATION } from '../../lib/format';
import { usePageTitle } from '../../lib/usePageTitle';
import { Alert } from '../../ui/Alert';
import { Spinner } from '../../ui/Spinner';

const MOYENS: Record<string, string> = {
  MOBILE_MONEY: 'Mobile Money', CARTE_BANCAIRE: 'Carte bancaire', VIREMENT_BANCAIRE: 'Virement bancaire', PAIEMENT_INTERNATIONAL: 'Paiement international', ESPECES: 'Espèces',
};

/** Cotisations annuelles de l'adhérent, enregistrées par la CAPH-CI. */
export function CotisationsPage() {
  usePageTitle('Cotisations');
  const q = useQuery({ queryKey: ['cotisations'], queryFn: () => api<Cotisation[]>('/member/contributions') });
  return (
    <div className="stack">
      <header className="page-head">
        <h1>Cotisations</h1>
        <p>Les cotisations annuelles de votre adhésion, telles qu’enregistrées par la CAPH-CI.</p>
      </header>
      {q.isLoading && <Spinner />}
      {q.isError && <Alert kind="error" title="Chargement impossible">{q.error.message}</Alert>}
      {q.data && q.data.length === 0 && <p className="empty">Aucune cotisation enregistrée pour le moment.</p>}
      {q.data && q.data.length > 0 && (
        <section className="panel" aria-labelledby="cot">
          <h2 id="cot" className="panel__title">Historique</h2>
          <ul className="plain-list">
            {q.data.map((c) => (
              <li key={c.id}>
                <span className="item__title">Cotisation {c.annee} — {formatXof(c.montant)}</span>
                <span className="item__meta">
                  <span className={c.statut === 'PAYEE' ? 'badge badge--green' : c.statut === 'EN_ATTENTE' ? 'badge badge--orange' : 'badge badge--grey'}>{STATUTS_COTISATION[c.statut]}</span>
                  {c.datePaiement ? ` Payée le ${formatDate(c.datePaiement)}` : ''}{c.moyenPaiement ? ` · ${MOYENS[c.moyenPaiement] ?? c.moyenPaiement}` : ''}{c.referencePaiement ? ` · Réf. ${c.referencePaiement}` : ''}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
