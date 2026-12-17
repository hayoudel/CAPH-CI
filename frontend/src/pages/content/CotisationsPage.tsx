import { Check, Wallet } from 'lucide-react';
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

const details = (c: Cotisation) =>
  [c.datePaiement ? `Payée le ${formatDate(c.datePaiement)}` : '', c.moyenPaiement ? MOYENS[c.moyenPaiement] ?? c.moyenPaiement : ''].filter(Boolean).join(' · ');

function Badge({ c }: { c: Cotisation }) {
  const cls = c.statut === 'PAYEE' ? 'badge badge--green' : c.statut === 'EN_ATTENTE' ? 'badge badge--orange' : 'badge badge--grey';
  return <span className={cls}>{c.statut === 'PAYEE' && <Check aria-hidden="true" size={14} />}{STATUTS_COTISATION[c.statut]}</span>;
}

/** Cotisations annuelles de l'adhérent, enregistrées par la CAPH-CI. */
export function CotisationsPage() {
  usePageTitle('Cotisations');
  const q = useQuery({ queryKey: ['cotisations'], queryFn: () => api<Cotisation[]>('/member/contributions') });
  const derniere = q.data?.length ? [...q.data].sort((a, b) => b.annee - a.annee)[0] : null;
  return (
    <div className="stack">
      <header className="page-head">
        <h1>Cotisations</h1>
        <p>Les cotisations annuelles de votre adhésion, telles qu’enregistrées par la CAPH-CI.</p>
      </header>
      {q.isLoading && <Spinner />}
      {q.isError && <Alert kind="error" title="Chargement impossible">{q.error.message}</Alert>}
      {q.data && q.data.length === 0 && <p className="empty">Aucune cotisation enregistrée pour le moment.</p>}
      {derniere && (
        <section className="panel mise-en-avant" aria-labelledby="cot-derniere">
          <span className="icon-tile" aria-hidden="true"><Wallet size={22} /></span>
          <div className="ligne__corps">
            <p className="eyebrow" id="cot-derniere">Dernière cotisation · {derniere.annee}</p>
            <p className="mise-en-avant__montant">{formatXof(derniere.montant)}</p>
            <p className="carte__meta">{details(derniere) || STATUTS_COTISATION[derniere.statut]}</p>
          </div>
          <Badge c={derniere} />
        </section>
      )}
      {q.data && q.data.length > 0 && (
        <section aria-labelledby="cot">
          <div className="section-head">
            <h2 id="cot">Historique</h2>
            <p>{q.data.length} {q.data.length > 1 ? 'cotisations' : 'cotisation'}</p>
          </div>
          <div className="panel panel--flush table-wrap">
            <table className="table">
              <thead><tr><th scope="col">Année</th><th scope="col">Montant</th><th scope="col">Date de paiement</th><th scope="col">Mode de paiement</th><th scope="col">Statut</th></tr></thead>
              <tbody>
                {q.data.map((c) => (
                  <tr key={c.id}>
                    <th scope="row" style={{ background: 'none', fontWeight: 600, color: 'var(--ink)' }}>{c.annee}</th>
                    <td style={{ fontWeight: 600 }}>{formatXof(c.montant)}</td>
                    <td>{c.datePaiement ? formatDate(c.datePaiement) : '—'}</td>
                    <td>{c.moyenPaiement ? MOYENS[c.moyenPaiement] ?? c.moyenPaiement : '—'}{c.referencePaiement ? <span className="carte__meta" style={{ display: 'block' }}>Réf. {c.referencePaiement}</span> : null}</td>
                    <td><Badge c={c} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
