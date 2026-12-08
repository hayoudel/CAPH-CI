import { useMutation, useQuery } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../../api/client';
import type { DelegationPublique, TypeAdherent } from '../../api/types';
import { usePageTitle } from '../../lib/usePageTitle';
import { useOptions } from '../../lib/useReferences';
import { Alert } from '../../ui/Alert';
import { ACCEPT, checkFile } from '../../ui/Attachments';
import { Button, LinkButton } from '../../ui/Button';
import { RadioGroup, SelectField, TextAreaField, TextField } from '../../ui/Field';
import { Spinner } from '../../ui/Spinner';
import { usePiecesAdhesion } from './AdhesionInfoPage';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
type Valeurs = Record<string, string>;

const CATEGORIES = [
  { value: 'PERSONNE_HANDICAPEE', label: 'Personne handicapée' },
  { value: 'PARENT_TUTEUR_REPRESENTANT', label: 'Parent, tuteur ou représentant d’une personne handicapée' },
  { value: 'ENGAGEMENT_RECONNU', label: 'Personne engagée pour la cause des personnes handicapées' },
];

/** Champs envoyés à l'API selon le type de demandeur (les autres sont ignorés). */
const CHAMPS: Record<TypeAdherent, string[]> = {
  PERSONNE_MORALE: ['denomination', 'siege', 'domaineZoneIntervention', 'numeroRecepisse', 'representantNom', 'representantFonction', 'representantTelephone', 'representantEmail',
    'secretaireNom', 'secretaireTelephone', 'secretaireEmail', 'tresorierNom', 'tresorierTelephone', 'tresorierEmail'],
  PERSONNE_PHYSIQUE: ['nom', 'prenoms', 'dateNaissance', 'lieuNaissance', 'pays', 'ville', 'commune', 'quartier', 'profession', 'categoriePersonne', 'categoriePrecision',
    'besoinsAmenagement', 'tuteurNom', 'tuteurContact'],
};

function valider(type: TypeAdherent, v: Valeurs, renouvellement: boolean): Record<string, string> {
  const e: Record<string, string> = {};
  if (renouvellement && !v.numeroAdherent?.trim()) e.numeroAdherent = 'Indiquez votre numéro d’adhérent.';
  if (!v.telephone || v.telephone.trim().length < 8) e.telephone = 'Indiquez un numéro de téléphone.';
  if (v.email && !EMAIL.test(v.email.trim())) e.email = 'Adresse e-mail invalide.';
  if (type === 'PERSONNE_MORALE') {
    if (!v.denomination?.trim()) e.denomination = 'La dénomination est obligatoire.';
    if (!v.representantNom?.trim()) e.representantNom = 'Le nom du représentant est obligatoire.';
    if (!v.representantEmail?.trim() || !EMAIL.test(v.representantEmail.trim())) e.representantEmail = 'L’e-mail du représentant est obligatoire : il servira à créer son compte.';
    for (const k of ['secretaireEmail', 'tresorierEmail']) if (v[k] && !EMAIL.test(v[k].trim())) e[k] = 'Adresse e-mail invalide.';
  } else {
    if (!v.nom?.trim()) e.nom = 'Le nom est obligatoire.';
    if (!v.prenoms?.trim()) e.prenoms = 'Les prénoms sont obligatoires.';
    if (!v.categoriePersonne) e.categoriePersonne = 'Précisez votre situation.';
    if (!v.email?.trim()) e.email = 'Une adresse e-mail est nécessaire pour suivre votre dossier.';
  }
  if (v.delegationDerogatoireId && (v.motifDerogation ?? '').trim().length < 5) e.motifDerogation = 'Expliquez pourquoi vous demandez une autre délégation.';
  return e;
}

export function WizardPage() {
  usePageTitle('Demande d’adhésion');
  const pieces = usePiecesAdhesion();
  const handicaps = useOptions('TYPE_HANDICAP');
  const delegations = useQuery({ queryKey: ['delegations'], queryFn: () => api<DelegationPublique[]>('/public/delegations', { auth: false }), staleTime: 3_600_000 });
  const [type, setType] = useState<TypeAdherent>('PERSONNE_MORALE');
  const [renouvellement, setRenouvellement] = useState(false);
  const [v, setV] = useState<Valeurs>({});
  const [fichiers, setFichiers] = useState<Record<string, File | null>>({});
  const [autres, setAutres] = useState<File[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: string, val: string) => setV((p) => ({ ...p, [k]: val }));
  const t = (k: string, label: string, opts: { required?: boolean; type?: string; hint?: string } = {}) => (
    <TextField label={label} required={opts.required} type={opts.type} hint={opts.hint} value={v[k] ?? ''} error={errors[k]} onChange={(e) => set(k, e.target.value)} />
  );

  const deposer = useMutation({
    mutationFn: async () => {
      const donnees: Record<string, unknown> = {
        nature: renouvellement ? 'RENOUVELLEMENT' : 'PREMIERE_ADHESION', typeDemandeur: type, telephone: v.telephone?.trim(),
        ...(renouvellement ? { numeroAdherent: v.numeroAdherent?.trim() } : {}),
        ...(v.email?.trim() ? { email: v.email.trim().toLowerCase() } : {}),
        ...(v.delegationSolliciteeId ? { delegationSolliciteeId: Number(v.delegationSolliciteeId) } : {}),
        ...(v.delegationDerogatoireId ? { delegationDerogatoireId: Number(v.delegationDerogatoireId), motifDerogation: v.motifDerogation?.trim() } : {}),
        ...(type === 'PERSONNE_PHYSIQUE' && v.typeHandicapId ? { typeHandicapId: Number(v.typeHandicapId) } : {}),
      };
      for (const k of CHAMPS[type]) if (v[k]?.trim()) donnees[k] = k.endsWith('Email') ? v[k].trim().toLowerCase() : v[k].trim();
      const body = new FormData();
      body.append('donnees', JSON.stringify(donnees));
      const liste = [...Object.entries(fichiers).filter((e): e is [string, File] => !!e[1]), ...autres.map((f) => ['Autre pièce', f] as [string, File])];
      body.append('typesPieces', JSON.stringify(liste.map(([libelle]) => libelle)));
      for (const [, f] of liste) body.append('pieces', f);
      return api<{ numeroDossier: string; statutLibelle: string }>('/public/membership-requests', { method: 'POST', auth: false, body });
    },
    onError: (e) => {
      if (e instanceof ApiError && e.fieldErrors.length) setErrors(Object.fromEntries(e.fieldErrors.map((f) => [f.field, f.message])));
      window.scrollTo({ top: 0 });
    },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    const next = valider(type, v, renouvellement);
    const requises = (pieces.data?.[type] ?? []).filter((p) => p.obligatoire && !fichiers[p.libelle]);
    if (requises.length) next.pieces = `Joignez : ${requises.map((p) => p.libelle).join(', ')}.`;
    for (const f of [...Object.values(fichiers), ...autres]) if (f) { const p = checkFile(f); if (p) next.pieces = `${f.name} : ${p}`; }
    if (Object.values(fichiers).filter(Boolean).length + autres.length > 10) next.pieces = '10 fichiers au maximum.';
    setErrors(next);
    if (Object.keys(next).length) { setTimeout(() => document.getElementById('form-errors')?.focus(), 0); return; }
    deposer.mutate();
  }

  if (deposer.isSuccess) {
    return (
      <div className="container container--narrow stack">
        <h1>Demande déposée</h1>
        <Alert kind="success" title={`Votre numéro de dossier : ${deposer.data.numeroDossier}`}>
          Notez-le : il vous sera demandé pour suivre votre dossier. Un e-mail de confirmation vous a été envoyé.
        </Alert>
        <div className="row"><LinkButton to="/adhesion/suivi">Suivre mon dossier</LinkButton><LinkButton to="/" variant="secondary">Retour à l’accueil</LinkButton></div>
      </div>
    );
  }
  if (pieces.isLoading) return <div className="container"><Spinner /></div>;
  const optionsDelegations = (delegations.data ?? []).map((d) => ({ value: String(d.id), label: d.nom }));

  return (
    <div className="container container--narrow stack">
      <div className="page-head">
        <h1>Demande d’adhésion</h1>
        <p>Les champs marqués d’un astérisque sont obligatoires. <Link to="/adhesion">Voir les conditions et les pièces à fournir</Link>.</p>
      </div>
      {Object.keys(errors).length > 0 && (
        <div id="form-errors" tabIndex={-1}><Alert kind="error" title="Le formulaire contient des erreurs"><ul>{Object.values(errors).map((m) => <li key={m}>{m}</li>)}</ul></Alert></div>
      )}
      {deposer.isError && !Object.keys(errors).length && <Alert kind="error" title="Dépôt impossible">{deposer.error.message}</Alert>}
      <form onSubmit={submit} noValidate className="stack">
        <section className="panel">
          <RadioGroup legend="Vous êtes" value={type} onChange={(x) => { setType(x as TypeAdherent); setErrors({}); }}
            options={[{ value: 'PERSONNE_MORALE', label: 'Une organisation (OPH)' }, { value: 'PERSONNE_PHYSIQUE', label: 'Une personne physique' }]} />
          <RadioGroup legend="Votre demande" value={renouvellement ? 'R' : 'P'} onChange={(x) => setRenouvellement(x === 'R')}
            options={[{ value: 'P', label: 'Première adhésion' }, { value: 'R', label: 'Renouvellement', hint: 'Vous êtes déjà adhérent.' }]} />
          {renouvellement && t('numeroAdherent', 'Numéro d’adhérent', { required: true })}
        </section>

        {type === 'PERSONNE_MORALE' ? (
          <section className="panel" aria-labelledby="org">
            <h2 id="org" className="panel__title">L’organisation</h2>
            {t('denomination', 'Dénomination', { required: true })}
            <div className="form-grid">
              {t('siege', 'Siège (adresse)')}
              {t('numeroRecepisse', 'N° de récépissé de déclaration')}
            </div>
            {t('domaineZoneIntervention', 'Domaine et zone d’intervention', { hint: 'Exemple : Éducation inclusive — Gôh' })}
            <h3>Représentant légal</h3>
            <div className="form-grid">
              {t('representantNom', 'Nom et prénoms', { required: true })}
              {t('representantFonction', 'Fonction')}
              {t('representantTelephone', 'Téléphone', { type: 'tel' })}
              {t('representantEmail', 'E-mail', { required: true, type: 'email', hint: 'Son compte de l’espace membres sera créé avec cette adresse.' })}
            </div>
            <h3>Secrétaire général et trésorier (facultatif)</h3>
            <div className="form-grid">
              {t('secretaireNom', 'Secrétaire général : nom')}
              {t('secretaireEmail', 'Secrétaire général : e-mail', { type: 'email' })}
              {t('tresorierNom', 'Trésorier : nom')}
              {t('tresorierEmail', 'Trésorier : e-mail', { type: 'email' })}
            </div>
          </section>
        ) : (
          <section className="panel" aria-labelledby="pers">
            <h2 id="pers" className="panel__title">Vous</h2>
            <div className="form-grid">
              {t('nom', 'Nom', { required: true })}
              {t('prenoms', 'Prénoms', { required: true })}
              {t('dateNaissance', 'Date de naissance', { type: 'date' })}
              {t('lieuNaissance', 'Lieu de naissance')}
              {t('ville', 'Ville')}
              {t('commune', 'Commune')}
              {t('quartier', 'Quartier')}
              {t('profession', 'Profession')}
            </div>
            <SelectField label="Votre situation" required value={v.categoriePersonne ?? ''} placeholder="Choisir…" options={CATEGORIES} error={errors.categoriePersonne} onChange={(e) => set('categoriePersonne', e.target.value)} />
            <SelectField label="Type de handicap" value={v.typeHandicapId ?? ''} placeholder="Non précisé" options={handicaps} onChange={(e) => set('typeHandicapId', e.target.value)} />
            <TextAreaField label="Besoins d’aménagement" rows={3} value={v.besoinsAmenagement ?? ''} onChange={(e) => set('besoinsAmenagement', e.target.value)}
              hint="Facultatif. Exemple : documents en gros caractères, interprète en langue des signes." />
            <div className="form-grid">
              {t('tuteurNom', 'Tuteur ou représentant (si mineur ou sous tutelle)')}
              {t('tuteurContact', 'Contact du tuteur')}
            </div>
          </section>
        )}

        <section className="panel" aria-labelledby="ctc">
          <h2 id="ctc" className="panel__title">Contact et délégation</h2>
          <div className="form-grid">
            {t('telephone', 'Téléphone', { required: true, type: 'tel' })}
            {t('email', 'E-mail', { required: type === 'PERSONNE_PHYSIQUE', type: 'email', hint: 'Pour recevoir le numéro de dossier et la décision.' })}
          </div>
          <SelectField label="Délégation sollicitée" value={v.delegationSolliciteeId ?? ''} placeholder="Choisir…" options={optionsDelegations} onChange={(e) => set('delegationSolliciteeId', e.target.value)}
            hint="La délégation CAPH-CI de votre zone." />
          <SelectField label="Autre délégation souhaitée (dérogation)" value={v.delegationDerogatoireId ?? ''} placeholder="Aucune" options={optionsDelegations} onChange={(e) => set('delegationDerogatoireId', e.target.value)} />
          {v.delegationDerogatoireId && <TextAreaField label="Motif de la dérogation" required rows={3} value={v.motifDerogation ?? ''} error={errors.motifDerogation} onChange={(e) => set('motifDerogation', e.target.value)} />}
        </section>

        <section className="panel" aria-labelledby="pj">
          <h2 id="pj" className="panel__title">Pièces justificatives</h2>
          {errors.pieces && <p className="field__error" role="alert">{errors.pieces}</p>}
          {(pieces.data?.[type] ?? []).map((p) => (
            <div className="field" key={p.libelle}>
              <label className="field__label" htmlFor={`piece-${p.libelle}`}>{p.libelle}{p.obligatoire && <span className="field__req" aria-hidden="true"> *</span>}</label>
              <input id={`piece-${p.libelle}`} className="file-input" type="file" accept={ACCEPT} onChange={(e) => setFichiers((x) => ({ ...x, [p.libelle]: e.target.files?.[0] ?? null }))} />
            </div>
          ))}
          <div className="field">
            <label className="field__label" htmlFor="piece-autres">Autres pièces (facultatif)</label>
            <input id="piece-autres" className="file-input" type="file" multiple accept={ACCEPT} onChange={(e) => setAutres(Array.from(e.target.files ?? []))} />
            <div className="field__hint">PDF, Word ou image, 10 Mo au plus par fichier, 10 fichiers au maximum en tout.</div>
          </div>
        </section>

        <p className="item__meta">En déposant cette demande, vous certifiez l’exactitude des informations fournies et acceptez leur traitement par la CAPH-CI pour l’étude de votre adhésion.</p>
        <div className="form-actions">
          <Button type="submit" loading={deposer.isPending}>{deposer.isPending ? 'Envoi en cours…' : 'Déposer ma demande'}</Button>
          <LinkButton to="/adhesion" variant="secondary">Annuler</LinkButton>
        </div>
      </form>
    </div>
  );
}
