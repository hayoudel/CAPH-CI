import { CalendarDays, MapPin, Plus } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent, type ReactNode } from 'react';
import { api } from '../../api/client';
import type { Evenement, EvenementPropose, Paginated } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { formatDay, toLocalInput } from '../../lib/format';
import { useListParams } from '../../lib/useListParams';
import { usePageTitle } from '../../lib/usePageTitle';
import { useOptions } from '../../lib/useReferences';
import { Alert } from '../../ui/Alert';
import { Button } from '../../ui/Button';
import { Checkbox, SelectField, TextAreaField, TextField } from '../../ui/Field';
import { errorNotice, Flash, type Notice } from '../../ui/Flash';
import { Modal } from '../../ui/Modal';
import { Pager } from '../../ui/Pager';
import { Spinner } from '../../ui/Spinner';
import { BoutonsProposition, MesPropositions, Vues } from './MesPropositions';
import { enregistrerProposition, flashEnregistrement, nettoyer, rafraichir, type Intent } from './propositions';

const time = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' });
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

export function when(e: { dateDebut: string; dateFin: string | null; journeeEntiere: boolean }) {
  const start = new Date(e.dateDebut);
  const end = e.dateFin ? new Date(e.dateFin) : null;
  if (e.journeeEntiere) return end && !sameDay(start, end) ? `Du ${formatDay(start)} au ${formatDay(end)}` : formatDay(start);
  if (!end) return `${formatDay(start)} à ${time.format(start)}`;
  if (sameDay(start, end)) return `${formatDay(start)}, de ${time.format(start)} à ${time.format(end)}`;
  return `Du ${formatDay(start)} à ${time.format(start)} au ${formatDay(end)} à ${time.format(end)}`;
}

function EvenementForm({ edit, onClose, onDone }: { edit?: EvenementPropose; onClose: () => void; onDone: (n: Notice) => void }) {
  const qc = useQueryClient();
  const types = useOptions('TYPE_EVENEMENT');
  const [f, setF] = useState({
    titre: edit?.titre ?? '', typeId: edit ? String(edit.type.id) : '', dateDebut: toLocalInput(edit?.dateDebut), dateFin: toLocalInput(edit?.dateFin),
    journeeEntiere: edit?.journeeEntiere ?? false, lieu: edit?.lieu ?? '', description: edit?.description ?? '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState<Intent | null>(null);
  const set = (k: keyof typeof f, v: string | boolean) => setF((x) => ({ ...x, [k]: v }));

  async function go(intent: Intent) {
    const next: Record<string, string> = {};
    if (f.titre.trim().length < 3) next.titre = 'Le titre doit contenir au moins 3 caractères.';
    if (!f.typeId) next.typeId = 'Choisissez le type d’événement.';
    if (!f.dateDebut) next.dateDebut = 'Indiquez la date et l’heure de début.';
    if (f.dateFin && f.dateDebut && new Date(f.dateFin) < new Date(f.dateDebut)) next.dateFin = 'La fin doit être après le début.';
    setErrors(next);
    if (Object.keys(next).length) { setNotice({ kind: 'error', title: 'Le formulaire contient des erreurs', text: 'Corrigez les champs signalés.' }); return; }
    setNotice(null); setBusy(intent);
    try {
      await enregistrerProposition('events', {
        ...nettoyer({ titre: f.titre, lieu: f.lieu, description: f.description }),
        typeId: Number(f.typeId), journeeEntiere: f.journeeEntiere,
        dateDebut: new Date(f.dateDebut).toISOString(), dateFin: f.dateFin ? new Date(f.dateFin).toISOString() : null,
      }, intent, edit?.id);
      rafraichir(qc, 'events');
      onDone({ kind: 'success', ...flashEnregistrement(intent, edit?.statutValidation === 'VALIDEE') });
    } catch (e) { setNotice(errorNotice(e, 'Enregistrement impossible')); setBusy(null); }
  }

  return (
    <Modal title={edit ? 'Modifier l’événement' : 'Proposer un événement'} onClose={onClose}>
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); void go('submit'); }} noValidate>
        <p className="muted">Il apparaîtra dans l’agenda de la CAPH-CI après validation.</p>
        <Flash notice={notice} />
        <TextField label="Titre" required value={f.titre} onChange={(e) => set('titre', e.target.value)} error={errors.titre} />
        <SelectField label="Type d’événement" required value={f.typeId} placeholder="Choisir…" options={types} error={errors.typeId} onChange={(e) => set('typeId', e.target.value)} />
        <div className="form-grid">
          <TextField label="Début" type="datetime-local" required value={f.dateDebut} onChange={(e) => set('dateDebut', e.target.value)} error={errors.dateDebut} />
          <TextField label="Fin" type="datetime-local" value={f.dateFin} onChange={(e) => set('dateFin', e.target.value)} error={errors.dateFin} hint="Facultatif." />
        </div>
        <Checkbox label="Toute la journée" checked={f.journeeEntiere} onChange={(e) => set('journeeEntiere', e.target.checked)} />
        <TextField label="Lieu" value={f.lieu} onChange={(e) => set('lieu', e.target.value)} hint="Salle, adresse ou lien de connexion. Facultatif." />
        <TextAreaField label="Description" rows={4} value={f.description} onChange={(e) => set('description', e.target.value)} hint="Facultatif." />
        <BoutonsProposition busy={busy} onDraft={() => void go('draft')} onCancel={onClose} />
      </form>
    </Modal>
  );
}

/** Vignette de date : jour de la semaine, numéro du jour, mois. */
function DateTile({ iso }: { iso: string }) {
  const d = new Date(iso);
  const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('fr-FR', o).format(d);
  return (
    <span className="date-tile" aria-hidden="true">
      <small>{fmt({ weekday: 'short' })}</small><strong>{fmt({ day: 'numeric' })}</strong><small>{fmt({ month: 'short' })}</small>
    </span>
  );
}

function Agenda({ onglets }: { onglets?: ReactNode }) {
  const f = useListParams();
  const types = useOptions('TYPE_EVENEMENT');
  const passes = f.get('periode') === 'passes';
  const query = { passes: passes || undefined, typeId: f.get('typeId') || undefined, page: f.page, limit: 10 };
  const list = useQuery({ queryKey: ['events', query], queryFn: () => api<Paginated<Evenement>>('/member/events', { query }), placeholderData: (p) => p });
  const total = list.data?.meta.total ?? 0;
  return (
    <>
      <div className="panel">{onglets && <div className="panel__onglets">{onglets}</div>}<div className="filters">
        <SelectField label="Période" value={passes ? 'passes' : ''} options={[{ value: '', label: 'À venir' }, { value: 'passes', label: 'Passés' }]} onChange={(e) => f.set('periode', e.target.value)} />
        <SelectField label="Type d’événement" value={f.get('typeId')} placeholder="Tous les types" options={types} onChange={(e) => f.set('typeId', e.target.value)} />
      </div></div>
      <div className="section-head" aria-live="polite">
        <h2>{passes ? 'Événements passés' : 'Prochains événements'}</h2>
        {list.data && <p>{list.data.items.length < total ? `${list.data.items.length} événements affichés sur ${total}` : `${total} ${total > 1 ? 'événements' : 'événement'}`}</p>}
      </div>
      {list.isLoading && <Spinner />}
      {list.isError && <Alert kind="error" title="Chargement impossible">{list.error.message}</Alert>}
      {list.data && total === 0 && <p className="empty">{passes ? 'Aucun événement passé.' : 'Aucun événement à venir pour le moment.'}</p>}
      {list.data && total > 0 && (
        <ul className="stack-list">
          {list.data.items.map((e) => (
            <li key={e.id}>
              <article className="panel ligne" style={{ alignItems: 'flex-start' }}>
                <DateTile iso={e.dateDebut} />
                <div className="ligne__corps">
                  <h3 className="carte__titre">{e.titre}</h3>
                  <p style={{ margin: '0 0 var(--space-1)', fontWeight: 500 }}>{when(e)}</p>
                  {(e.lieu || e.delegation) && <p className="carte__meta lieu"><MapPin aria-hidden="true" size={15} />{e.lieu ?? ''}{e.delegation ? `${e.lieu ? ' · ' : ''}Délégation : ${e.delegation.nom}` : ''}</p>}
                  {e.adherent && <p className="carte__meta">Proposé par {e.adherent.sigle ?? e.adherent.denomination}</p>}
                  {e.description && <p className="carte__meta" style={{ marginTop: 'var(--space-1)' }}>{e.description}</p>}
                </div>
                <span className="badge badge--grey">{e.type.libelle}</span>
              </article>
            </li>
          ))}
        </ul>
      )}
      <Pager page={f.page} pages={list.data?.meta.totalPages ?? 1} onPage={(p) => f.set('page', String(p))} />
    </>
  );
}

export function EvenementsPage() {
  usePageTitle('Événements');
  const { can } = useAuth();
  const proposer = can('redaction');
  const f = useListParams();
  const vue = proposer && f.get('vue') === 'propositions' ? 'propositions' : 'publies';
  const [form, setForm] = useState<{ edit?: EvenementPropose } | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const onglets = proposer ? <Vues vue={vue} publies="Agenda" onChange={(v) => f.set('vue', v === 'publies' ? '' : v)} /> : undefined;
  return (
    <>
      <header className="page-head page-head--actions">
        <div>
          <h1>Événements</h1>
          <p>Réunions, formations, assemblées et autres rendez-vous de la CAPH-CI et de ses organisations membres.</p>
        </div>
        {proposer && <div className="page-head__actions"><Button onClick={() => { setNotice(null); setForm({}); }}><Plus aria-hidden="true" size={18} />Proposer un événement</Button></div>}
      </header>
      {form && <EvenementForm edit={form.edit} onClose={() => setForm(null)} onDone={(n) => { setForm(null); setNotice(n); f.set('vue', 'propositions'); }} />}
      <div className="stack">
        {vue === 'publies' ? <Agenda onglets={onglets} /> : (
          <MesPropositions<EvenementPropose> type="events" onglets={onglets} icon={CalendarDays} what="Événement" notice={notice} setNotice={setNotice} onEdit={(p) => setForm({ edit: p })}
            details={(p) => <p className="item__meta" style={{ margin: 0 }}>{p.type.libelle} · {when(p)}</p>} />
        )}
      </div>
    </>
  );
}
