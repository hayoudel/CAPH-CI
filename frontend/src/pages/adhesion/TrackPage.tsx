import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api } from '../../api/client';
import type { SuiviDossier } from '../../api/types';
import { formatDate, formatDateTime } from '../../lib/format';
import { usePageTitle } from '../../lib/usePageTitle';
import { Alert } from '../../ui/Alert';
import { ACCEPT, checkFile } from '../../ui/Attachments';
import { Button } from '../../ui/Button';
import { TextAreaField, TextField } from '../../ui/Field';

const EMAIL = /^[^s@]+@[^s@]+.[^s@]{2,}$/;
type Statut = SuiviDossier['statut'];
const ETAPES: { statuts: Statut[]; libelle: string }[] = [
  { statuts: ['DEMANDE_RECUE'], libelle: 'Demande reçue' },
  { statuts: ['VERIFICATION', 'COMPLEMENT_DEMANDE'], libelle: 'Vérification du dossier' },
  { statuts: ['VALIDATION_EN_COURS'], libelle: 'Validation en cours' },
  { statuts: ['DECISION_COMMUNIQUEE'], libelle: 'Décision' },
];
const AUTRES_PIECES = 'Autres pièces (facultatif)';

const EXPLICATIONS: Record<Statut, { texte: string; suite: string | null }> = {
  DEMANDE_RECUE: {
    texte: "Votre demande a bien été enregistrée. Elle attend d'être prise en charge par le service des adhésions de la CAPH-CI.",
    suite: 'Un gestionnaire va vérifier vos informations et vos pièces justificatives.',
  },
  VERIFICATION: {
    texte: "Un gestionnaire des adhésions vérifie vos informations et les pièces jointes à votre dossier.",
    suite: "Si tout est complet, le dossier passe en validation. S'il manque un élément, vous serez prévenu par e-mail.",
  },
  COMPLEMENT_DEMANDE: {
    texte: "L'étude de votre dossier est suspendue : il manque des éléments. Envoyez-les ci-dessous pour qu'elle reprenne.",
    suite: 'Dès réception de votre complément, le dossier repasse en vérification.',
  },
  VALIDATION_EN_COURS: {
    texte: 'Votre dossier est complet. Il est soumis à la décision de la CAPH-CI.',
    suite: 'La décision vous sera communiquée par e-mail.',
  },
  DECISION_COMMUNIQUEE: { texte: 'La CAPH-CI a rendu sa décision sur votre demande.', suite: null },
};

export function TrackPage() {
  usePageTitle('Suivre mon dossier');
  const [f, setF] = useState({ numeroDossier: '', email: '' });
  const [errors, setErrors] = useState<{ numeroDossier?: string; email?: string }>({});
  const [message, setMessage] = useState('');
  const [fichiers, setFichiers] = useState<Record<string, File[]>>({});
  const [fichiersAutres, setFichiersAutres] = useState<File[]>([]);
  const [complementErreur, setComplementErreur] = useState<string | null>(null);

  const suivi = useMutation({
    mutationFn: () => api<SuiviDossier>('/public/membership-requests/track', { method: 'POST', auth: false, body: { numeroDossier: f.numeroDossier.trim(), email: f.email.trim().toLowerCase() } }),
  });
  const complement = useMutation({
    mutationFn: () => {
      const body = new FormData();
      body.append('numeroDossier', f.numeroDossier.trim());
      body.append('email', f.email.trim().toLowerCase());
      if (message.trim()) body.append('message', message.trim());
      const demandes = (suivi.data?.complementPieces ?? []).filter((p) => p !== AUTRES_PIECES);
      const all: { type: string; file: File }[] = [];
      for (const type of demandes) for (const file of (fichiers[type] ?? [])) all.push({ type, file });
      for (const file of fichiersAutres) all.push({ type: 'Autres pièces', file });
      body.append('typesPieces', JSON.stringify(all.map((x) => x.type)));
      for (const x of all) body.append('pieces', x.file);
      return api<SuiviDossier>('/public/membership-requests/complement', { method: 'POST', auth: false, body });
    },
    onSuccess: () => { setMessage(''); setFichiers({}); setFichiersAutres([]); suivi.mutate(); },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (f.numeroDossier.trim().length < 4) next.numeroDossier = 'Saisissez votre numéro de dossier. Exemple : DOS-2026-8F3A2C';
    if (!EMAIL.test(f.email.trim())) next.email = "Saisissez l'adresse e-mail indiquée dans votre demande.";
    setErrors(next);
    if (!Object.keys(next).length) suivi.mutate();
  }
  function envoyerComplement(e: FormEvent) {
    e.preventDefault();
    const demandes = (suivi.data?.complementPieces ?? []).filter((p) => p !== AUTRES_PIECES);
    for (const type of demandes) {
      if (!(fichiers[type] ?? []).length) { setComplementErreur(`Joignez le document demandé : ${type}.`); return; }
    }
    const tous = [...Object.values(fichiers).flat(), ...fichiersAutres];
    const probleme = tous.map((x) => checkFile(x)).find(Boolean);
    if (probleme) { setComplementErreur(probleme); return; }
    if (!tous.length) { setComplementErreur('Joignez les documents demandés.'); return; }
    setComplementErreur(null);
    complement.mutate();
  }

  const d = suivi.data;
  return (
    <div className="container container--narrow stack">
      <div className="page-head">
        <h1>Suivre mon dossier d'adhésion</h1>
        <p>Saisissez le numéro de dossier reçu par e-mail et l'adresse e-mail indiquée dans votre demande.</p>
      </div>
      <form className="panel" onSubmit={submit} noValidate>
        <div className="form-grid">
          <TextField label="Numéro de dossier" required value={f.numeroDossier} error={errors.numeroDossier} onChange={(e) => setF({ ...f, numeroDossier: e.target.value })} />
          <TextField label="Adresse e-mail" type="email" required value={f.email} error={errors.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        </div>
        <Button type="submit" loading={suivi.isPending}>Voir mon dossier</Button>
      </form>
      {suivi.isError && <Alert kind="error" title="Dossier introuvable">{suivi.error.message}</Alert>}
      {complement.isSuccess && <Alert kind="success" title="Complément envoyé">Votre dossier repasse en vérification.</Alert>}
      {d && (
        <>
          <section className="panel" aria-labelledby="etat">
            <h2 id="etat" className="panel__title">Dossier {d.numeroDossier}</h2>
            <dl className="dl">
              <dt>Demandeur</dt><dd>{d.demandeur}</dd>
              <dt>Type de demande</dt><dd>{d.nature === 'RENOUVELLEMENT' ? "Renouvellement d'adhésion" : "Première adhésion"} — {d.typeDemandeur === 'PERSONNE_MORALE' ? 'organisation (OPH)' : 'personne physique'}</dd>
              <dt>Déposé le</dt><dd>{formatDate(d.createdAt)}</dd>
              <dt>Dernière mise à jour</dt><dd>{formatDateTime(d.updatedAt)}</dd>
            </dl>
            <Etapes d={d} />
            <div className={`suivi-etat suivi-etat--${ton(d)}`} role="status">
              <p className="suivi-etat__titre">État actuel : {d.statutLibelle}</p>
              <p>{EXPLICATIONS[d.statut].texte}</p>
              {EXPLICATIONS[d.statut].suite && <p><strong>Prochaine étape :</strong> {EXPLICATIONS[d.statut].suite}</p>}
            </div>
          </section>
          {d.decision && (
            <Alert kind={d.decision === 'ACCEPTEE' ? 'success' : 'error'} title={d.decision === 'ACCEPTEE' ? 'Adhésion acceptée' : 'Demande non retenue'}>
              {d.decision === 'ACCEPTEE' ? "Bienvenue à la CAPH-CI ! Les invitations à l'espace membres ont été envoyées par e-mail." : d.motifDecision}
            </Alert>
          )}
          {d.statut === 'COMPLEMENT_DEMANDE' && (
            <form className="panel" onSubmit={envoyerComplement} noValidate aria-labelledby="compl">
              <h2 id="compl" className="panel__title">La CAPH-CI vous demande un complément</h2>
              {d.complementPieces?.length ? (
                <div className="prose">
                  <p><strong>Documents à fournir :</strong></p>
                  <ul>
                    {d.complementPieces.map((p) => <li key={p}>{p}{p === AUTRES_PIECES ? ' (facultatif)' : ' *'}</li>)}
                  </ul>
                </div>
              ) : null}
              {d.complementDemande && <p className="prose"><strong>Précision :</strong> {d.complementDemande}</p>}
              {complementErreur && <p className="field__error" role="alert">{complementErreur}</p>}
              {complement.isError && <Alert kind="error" title="Envoi impossible">{complement.error.message}</Alert>}

              {(d.complementPieces ?? []).filter((p) => p !== AUTRES_PIECES).map((piece) => (
                <div className="field" key={piece}>
                  <label className="field__label" htmlFor={`compl-${piece}`}>{piece} <span aria-hidden="true">*</span></label>
                  <input id={`compl-${piece}`} className="file-input" type="file" multiple accept={ACCEPT}
                    onChange={(e) => setFichiers((cur) => ({ ...cur, [piece]: Array.from(e.target.files ?? []) }))} />
                  {(fichiers[piece] ?? []).length > 0 && <p className="field__hint">{(fichiers[piece] ?? []).map((x) => x.name).join(', ')}</p>}
                </div>
              ))}

              {(d.complementPieces ?? []).includes(AUTRES_PIECES) && (
                <div className="field">
                  <label className="field__label" htmlFor="compl-autres">Autres pièces (facultatif)</label>
                  <input id="compl-autres" className="file-input" type="file" multiple accept={ACCEPT}
                    onChange={(e) => setFichiersAutres(Array.from(e.target.files ?? []))} />
                </div>
              )}

              {/* Compat anciens dossiers sans liste structurée */}
              {!d.complementPieces?.length && (
                <div className="field">
                  <label className="field__label" htmlFor="compl-pieces">Pièces à joindre <span aria-hidden="true">*</span></label>
                  <input id="compl-pieces" className="file-input" type="file" multiple accept={ACCEPT}
                    onChange={(e) => setFichiersAutres(Array.from(e.target.files ?? []))} />
                </div>
              )}

              <TextAreaField label="Message (facultatif)" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} />
              <Button type="submit" loading={complement.isPending}>Envoyer le complément</Button>
            </form>
          )}
          <section className="panel" aria-labelledby="pieces">
            <h2 id="pieces" className="panel__title">Pièces transmises</h2>
            <ul className="plain-list">{d.pieces.map((p, i) => <li key={i}><span className="item__title">{p.typePiece}</span><span className="item__meta">{p.nomFichier} · {formatDate(p.createdAt)}</span></li>)}</ul>
          </section>
        </>
      )}
    </div>
  );
}

const ton = (d: SuiviDossier) =>
  d.decision === 'ACCEPTEE' ? 'succes' : d.decision === 'REFUSEE' ? 'erreur' : d.statut === 'COMPLEMENT_DEMANDE' ? 'alerte' : 'info';

function Etapes({ d }: { d: SuiviDossier }) {
  const courante = ETAPES.findIndex((e) => e.statuts.includes(d.statut));
  const termine = d.statut === 'DECISION_COMMUNIQUEE';
  const dateDe = (i: number) => (i === 0 ? d.createdAt : i === 3 ? (d.dateDecision ?? d.updatedAt) : i === courante ? d.updatedAt : undefined);
  return (
    <ol className="steps" aria-label="Avancement du dossier">
      {ETAPES.map((e, i) => {
        const etat = i < courante || (termine && i === courante) ? 'faite' : i === courante ? 'en-cours' : 'a-venir';
        const libelle = i === 3 && d.decision ? (d.decision === 'ACCEPTEE' ? 'Adhésion acceptée' : 'Demande non retenue') : e.libelle;
        const date = etat !== 'a-venir' ? dateDe(i) : undefined;
        return (
          <li key={e.libelle} className={`step step--${etat}`} aria-current={etat === 'en-cours' ? 'step' : undefined}>
            <span className="step__pastille" aria-hidden="true">{etat === 'faite' ? '✓' : i + 1}</span>
            <span className="step__libelle">{libelle}</span>
            <span className="step__date">
              {etat === 'faite' && (date ? `Le ${formatDate(date)}` : 'Terminé')}
              {etat === 'en-cours' && (d.statut === 'COMPLEMENT_DEMANDE' ? 'Complément demandé — action de votre part' : `En cours${date ? ` depuis le ${formatDate(date)}` : ''}`)}
              {etat === 'a-venir' && 'À venir'}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
