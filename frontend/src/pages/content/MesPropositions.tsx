import { FileText, type LucideIcon } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { api } from '../../api/client';
import type { Paginated, Proposition } from '../../api/types';
import { formatDate, modifiable, republiable } from '../../lib/format';
import { useListParams } from '../../lib/useListParams';
import { Alert } from '../../ui/Alert';
import { Button } from '../../ui/Button';
import { ConfirmDelete } from '../../ui/ConfirmDelete';
import { SelectField } from '../../ui/Field';
import { errorNotice, Flash, type Notice } from '../../ui/Flash';
import { Pager } from '../../ui/Pager';
import { OPTIONS_VALIDATION, ValidationBadge } from '../../ui/Review';
import { Spinner } from '../../ui/Spinner';
import { cheminProposition, FLASHES, rafraichir, type TypeProposition } from './propositions';

/** Bascule « Publiés / Mes propositions » d'une rubrique. */
export function Vues({ vue, onChange, publies }: { vue: 'publies' | 'propositions'; onChange: (v: 'publies' | 'propositions') => void; publies: string }) {
  return (
    <ul className="chips" aria-label="Afficher">
      <li><button type="button" className="chip" aria-pressed={vue === 'publies'} onClick={() => onChange('publies')}>{publies}</button></li>
      <li><button type="button" className="chip" aria-pressed={vue === 'propositions'} onClick={() => onChange('propositions')}>Mes propositions</button></li>
    </ul>
  );
}

/**
 * Liste des propositions de l'OPH pour un type (brouillon → soumise → validée ou refusée), avec soumission, modification et suppression.
 * `details` affiche le contenu propre au type ; `onEdit` ouvre le formulaire de la page.
 */
export function MesPropositions<T extends Proposition>({ type, what, details, onEdit, notice, setNotice, onglets, icon: Icon = FileText }: {
  type: TypeProposition; what: string; details: (p: T) => ReactNode; onEdit: (p: T) => void; notice: Notice | null; setNotice: (n: Notice | null) => void;
  /** Onglets de la page, affichés dans l'encart des filtres. */ onglets?: ReactNode; icon?: LucideIcon;
}) {
  const qc = useQueryClient();
  const f = useListParams();
  const [deleting, setDeleting] = useState<T | null>(null);
  const query = { statutValidation: f.get('statut') || undefined, page: f.page, limit: 10 };
  const list = useQuery({ queryKey: [type, 'propositions', query], queryFn: () => api<Paginated<T>>(cheminProposition(type), { query }), placeholderData: (p) => p });
  const soumettre = useMutation({
    mutationFn: (p: T) => api(`${cheminProposition(type, p.id)}/submit`, { method: 'POST' }),
    onSuccess: () => { rafraichir(qc, type); setNotice({ kind: 'success', ...FLASHES.submit }); },
    onError: (e) => setNotice(errorNotice(e, 'Soumission impossible')),
  });
  const total = list.data?.meta.total ?? 0;
  return (
    <>
      <Flash notice={notice} />
      {deleting && <ConfirmDelete what={what} title={deleting.titre} path={cheminProposition(type, deleting.id)} invalidate={[type]} onClose={() => setDeleting(null)} onDone={(n) => { setDeleting(null); setNotice(n); }} />}
      <div className="panel toolbar">{onglets}<div className="toolbar__filtres">
        <SelectField label="État" value={f.get('statut')} placeholder="Tous les états" options={OPTIONS_VALIDATION} onChange={(e) => f.set('statut', e.target.value)} />
      </div></div>
      <div className="section-head" aria-live="polite">
        <h2>Mes propositions</h2>
        {list.data && <p>{total} {total > 1 ? 'propositions' : 'proposition'}</p>}
      </div>
      {list.isLoading && <Spinner />}
      {list.isError && <Alert kind="error" title="Chargement impossible">{list.error.message}</Alert>}
      {list.data && total === 0 && <p className="empty">{f.get('statut') ? 'Aucune proposition dans cet état.' : 'Votre organisation n’a encore rien proposé ici.'}</p>}
      {list.data && total > 0 && (
        <ul className="stack-list">
          {list.data.items.map((p) => (
            <li key={p.id}>
              <article className="panel">
                <div className="ligne">
                  <span className="icon-tile" aria-hidden="true"><Icon size={20} /></span>
                  <div className="ligne__corps">
                    <h3 className="carte__titre">{p.titre}</h3>
                    <p className="carte__meta">Modifiée le {formatDate(p.updatedAt)}{p.soumisPar ? ` par ${p.soumisPar.prenoms} ${p.soumisPar.nom}` : ''}</p>
                  </div>
                  <ValidationBadge statut={p.statutValidation} />
                </div>
                <div className="carte__details">
                {details(p)}
                {p.statutValidation === 'REFUSEE' && <p style={{ margin: 0 }}><strong>Refusée :</strong> {p.motifRefus} Corrigez puis soumettez de nouveau.</p>}
                {p.statutValidation === 'EN_ATTENTE' && <p className="item__meta" style={{ margin: 0 }}>En cours d’examen par la CAPH-CI : elle ne peut plus être modifiée.</p>}
                {modifiable(p.statutValidation) && (
                  <div className="form-actions item-actions">
                    <Button className="btn--sm" loading={soumettre.isPending && soumettre.variables?.id === p.id} onClick={() => { setNotice(null); soumettre.mutate(p); }}>
                      {p.statutValidation === 'REFUSEE' ? 'Soumettre de nouveau' : 'Soumettre à la validation'}
                    </Button>
                    <Button variant="secondary" className="btn--sm" aria-label={`Modifier « ${p.titre} »`} onClick={() => { setNotice(null); onEdit(p); }}>Modifier</Button>
                    <Button variant="ghost" className="btn--sm" aria-label={`Supprimer « ${p.titre} »`} onClick={() => { setNotice(null); setDeleting(p); }}>Supprimer</Button>
                  </div>
                )}
                {republiable(p.statutValidation) && (
                  <div className="form-actions item-actions">
                    <Button variant="secondary" className="btn--sm" aria-label={`Modifier la publication « ${p.titre} »`} onClick={() => { setNotice(null); onEdit(p); }}>Modifier la publication</Button>
                  </div>
                )}
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
      <Pager page={f.page} pages={list.data?.meta.totalPages ?? 1} onPage={(pg) => f.set('page', String(pg))} />
    </>
  );
}

/** Boutons du formulaire d'une proposition : brouillon, soumission, annulation. */
export function BoutonsProposition({ busy, onDraft, onCancel }: { busy: 'draft' | 'submit' | null; onDraft: () => void; onCancel: () => void }) {
  return (
    <div className="form-actions">
      <Button variant="secondary" loading={busy === 'draft'} disabled={busy !== null} onClick={onDraft}>Enregistrer comme brouillon</Button>
      <Button type="submit" loading={busy === 'submit'} disabled={busy === 'draft'}>Soumettre à la validation</Button>
      <Button variant="ghost" onClick={onCancel}>Annuler</Button>
    </div>
  );
}
