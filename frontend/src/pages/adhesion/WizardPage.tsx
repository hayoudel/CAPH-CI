import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../../api/client';
import type { DelegationPublique, TypeAdherent } from '../../api/types';
import { usePageTitle } from '../../lib/usePageTitle';
import { useOptions } from '../../lib/useReferences';
import { Alert } from '../../ui/Alert';
import { ACCEPT, checkFile } from '../../ui/Attachments';
import { Button, LinkButton } from '../../ui/Button';
import { ActionsEtape, Progression, ResumeErreurs, sansVides, TitreEtape } from '../../ui/Etapes';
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

/** Champs de l'étape 1 ; tous les autres (contact, délégation, pièces) relèvent de l'étape 2. */
const ETAPE1 = new Set(['numeroAdherent', 'denomination', 'siege', 'numeroRecepisse', 'domaineZoneIntervention', ...CHAMPS.PERSONNE_PHYSIQUE, 'typeHandicapId']);
const etapeDe = (k: string) => (ETAPE1.has(k) ? 0 : 1);

const LIBELLES: Record<string, string> = {
  numeroAdherent: 'Numéro d’adhérent', denomination: 'Nom officiel (dénomination)', siege: 'Siège (adresse)', numeroRecepisse: 'N° de récépissé de déclaration',
  domaineZoneIntervention: 'Domaine et zone d’intervention', nom: 'Nom', prenoms: 'Prénoms', dateNaissance: 'Date de naissance', lieuNaissance: 'Lieu de naissance',
  ville: 'Ville', commune: 'Commune', quartier: 'Quartier', profession: 'Profession', categoriePersonne: 'Votre situation', typeHandicapId: 'Type de handicap',
  besoinsAmenagement: 'Besoins d’aménagement', tuteurNom: 'Tuteur ou représentant', tuteurContact: 'Contact du tuteur',
  representantNom: 'Représentant légal : prénoms et nom', representantFonction: 'Représentant légal : fonction', representantTelephone: 'Représentant légal : téléphone',
  representantEmail: 'Représentant légal : e-mail', secretaireNom: 'Secrétaire général : nom', secretaireEmail: 'Secrétaire général : e-mail',
  tresorierNom: 'Trésorier : nom', tresorierEmail: 'Trésorier : e-mail', telephone: 'Téléphone', email: 'E-mail', delegationSolliciteeId: 'Délégation sollicitée',
  delegationDerogatoireId: 'Autre délégation souhaitée', motifDerogation: 'Motif de la dérogation', pieces: 'Pièces justificatives',
};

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
  const [resume, setResume] = useState<Record<string, string>>({});
  const [etape, setEtape] = useState(0);
  const titre = useRef<HTMLHeadingElement>(null);
  const resumeRef = useRef<HTMLDivElement>(null);
  const premierRendu = useRef(true);
  const [focusResume, setFocusResume] = useState(0);
  /** Verrou synchrone : un double clic ne doit jamais créer deux dossiers. */
  const envoi = useRef(false);

  useEffect(() => { if (premierRendu.current) { premierRendu.current = false; return; } titre.current?.focus(); }, [etape]);
  useEffect(() => { if (focusResume) resumeRef.current?.focus(); }, [focusResume]);

  const set = (k: string, val: string) => {
    setV((p) => ({ ...p, [k]: val }));
    // Une erreur affichée disparaît dès que la valeur devient correcte.
    if (errors[k] && !valider(type, { ...v, [k]: val }, renouvellement)[k]) setErrors((e) => sansVides({ ...e, [k]: undefined }));
  };
  /** Validation à la sortie du champ, seulement s'il a été rempli ou s'il est déjà en erreur. */
  const sortie = (k: string) => {
    if (!v[k]?.trim() && !errors[k]) return;
    const msg = valider(type, v, renouvellement)[k];
    setErrors((e) => sansVides({ ...e, [k]: msg }));
  };
  const t = (k: string, label: string, opts: { required?: boolean; type?: string; hint?: string; autoComplete?: string; inputMode?: 'tel' | 'email' } = {}) => (
    <TextField name={k} label={label} required={opts.required} optional={!opts.required} type={opts.type} hint={opts.hint} autoComplete={opts.autoComplete} inputMode={opts.inputMode}
      value={v[k] ?? ''} error={errors[k]} onChange={(e) => set(k, e.target.value)} onBlur={() => sortie(k)} />
  );

  function erreursEtape(n: number) {
    const tout = valider(type, v, renouvellement);
    if (n === 1) {
      const requises = (pieces.data?.[type] ?? []).filter((p) => p.obligatoire && !fichiers[p.libelle]);
      if (requises.length) tout.pieces = `Joignez : ${requises.map((p) => p.libelle).join(', ')}.`;
      for (const f of [...Object.values(fichiers), ...autres]) if (f) { const p = checkFile(f); if (p) tout.pieces = `${f.name} : ${p}`; }
      if (Object.values(fichiers).filter(Boolean).length + autres.length > 10) tout.pieces = '10 fichiers au maximum.';
    }
    return Object.fromEntries(Object.entries(tout).filter(([k]) => etapeDe(k) === n));
  }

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
    onSettled: () => { envoi.current = false; },
    onError: (e) => {
      // Erreurs renvoyées par le service : retour à la première étape concernée, réponses conservées.
      if (e instanceof ApiError && e.fieldErrors.length) {
        const err = Object.fromEntries(e.fieldErrors.map((f) => [f.field, f.message]));
        setErrors(err); setResume(err);
        setEtape(Math.min(...Object.keys(err).map(etapeDe)));
        setFocusResume((n) => n + 1);
      } else window.scrollTo({ top: 0 });
    },
  });

  function continuer(e: FormEvent) {
    e.preventDefault();
    if (etape < 2) {
      const err = erreursEtape(etape);
      setErrors((x) => ({ ...sansVides(Object.fromEntries(Object.entries(x).filter(([k]) => etapeDe(k) !== etape))), ...err }));
      setResume(err);
      if (Object.keys(err).length) { setFocusResume((n) => n + 1); return; }
      setEtape(etape + 1);
      return;
    }
    // Vérification : contrôle global avant l'envoi (une seule soumission à la fois).
    const err = { ...erreursEtape(0), ...erreursEtape(1) };
    if (Object.keys(err).length) { setErrors(err); setResume(err); setEtape(Math.min(...Object.keys(err).map(etapeDe))); setFocusResume((n) => n + 1); return; }
    if (envoi.current) return;
    envoi.current = true;
    deposer.mutate();
  }
  const aller = (n: number) => { setResume({}); setEtape(n); };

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
  const morale = type === 'PERSONNE_MORALE';
  const ETAPES = [morale ? 'Organisation' : 'Identité', 'Contact et pièces', 'Vérification'];
  const nomDelegation = (id?: string) => optionsDelegations.find((o) => o.value === id)?.label;
  const recap = (n: number, titreSection: string, lignes: [string, string | undefined][]) => (
    <section className="recap__section" aria-labelledby={`recap-${n}-${titreSection}`}>
      <div className="recap__head">
        <h3 id={`recap-${n}-${titreSection}`}>{titreSection}</h3>
        <Button variant="secondary" className="btn--sm" onClick={() => aller(n)}>Modifier<span className="sr-only"> : {titreSection}</span></Button>
      </div>
      <dl className="dl recap">{lignes.filter(([, x]) => x?.trim()).map(([l, x]) => <div key={l} style={{ display: 'contents' }}><dt>{l}</dt><dd>{x}</dd></div>)}</dl>
    </section>
  );
  const ligne = (k: string): [string, string | undefined] => [LIBELLES[k], v[k]];

  return (
    <div className="container container--narrow stack">
      <div className="page-head">
        <h1>Demande d’adhésion</h1>
        <p>Les champs marqués d’un astérisque sont obligatoires. <Link to="/adhesion">Voir les conditions et les pièces à fournir</Link>.</p>
      </div>
      <Progression etapes={ETAPES} courante={etape} onAller={aller} />
      <ResumeErreurs ref={resumeRef} erreurs={resume} libelles={LIBELLES} />
      {deposer.isError && !Object.keys(resume).length && (
        <Alert kind="error" title="Dépôt impossible">{deposer.error.message} Vos réponses sont conservées : vous pouvez réessayer.</Alert>
      )}
      <form onSubmit={continuer} noValidate className="stack">
        {etape === 0 && (
          <section className="panel" aria-labelledby="etape-titre">
            <TitreEtape ref={titre}><span id="etape-titre">{morale ? 'L’organisation' : 'Vous'}</span></TitreEtape>
            <RadioGroup legend="Vous êtes" value={type} onChange={(x) => { setType(x as TypeAdherent); setErrors({}); setResume({}); }}
              options={[{ value: 'PERSONNE_MORALE', label: 'Une organisation (OPH)' }, { value: 'PERSONNE_PHYSIQUE', label: 'Une personne physique' }]} />
            <RadioGroup legend="Votre demande" value={renouvellement ? 'R' : 'P'} onChange={(x) => setRenouvellement(x === 'R')}
              options={[{ value: 'P', label: 'Première adhésion' }, { value: 'R', label: 'Renouvellement', hint: 'Vous êtes déjà adhérent.' }]} />
            {renouvellement && t('numeroAdherent', 'Numéro d’adhérent', { required: true })}
            {morale ? (
              <>
                {t('denomination', 'Nom officiel (dénomination)', { required: true, autoComplete: 'organization' })}
                {t('siege', 'Siège (adresse)', { autoComplete: 'street-address' })}
                {t('numeroRecepisse', 'N° de récépissé de déclaration')}
                {t('domaineZoneIntervention', 'Domaine et zone d’intervention', { hint: 'Exemple : Éducation inclusive — Gôh' })}
              </>
            ) : (
              <>
                {t('nom', 'Nom', { required: true, autoComplete: 'family-name' })}
                {t('prenoms', 'Prénoms', { required: true, autoComplete: 'given-name' })}
                {t('dateNaissance', 'Date de naissance', { type: 'date', autoComplete: 'bday' })}
                {t('lieuNaissance', 'Lieu de naissance')}
                {t('ville', 'Ville', { autoComplete: 'address-level2' })}
                {t('commune', 'Commune')}
                {t('quartier', 'Quartier')}
                {t('profession', 'Profession', { autoComplete: 'organization-title' })}
                <SelectField name="categoriePersonne" label="Votre situation" required value={v.categoriePersonne ?? ''} placeholder="Choisir…" options={CATEGORIES} error={errors.categoriePersonne}
                  onChange={(e) => set('categoriePersonne', e.target.value)} onBlur={() => sortie('categoriePersonne')} />
                <SelectField name="typeHandicapId" label="Type de handicap" optional value={v.typeHandicapId ?? ''} placeholder="Non précisé" options={handicaps} onChange={(e) => set('typeHandicapId', e.target.value)} />
                <TextAreaField name="besoinsAmenagement" label="Besoins d’aménagement" optional rows={3} value={v.besoinsAmenagement ?? ''} onChange={(e) => set('besoinsAmenagement', e.target.value)}
                  hint="Exemple : documents en gros caractères, interprète en langue des signes." />
                {t('tuteurNom', 'Tuteur ou représentant (si mineur ou sous tutelle)')}
                {t('tuteurContact', 'Contact du tuteur')}
              </>
            )}
          </section>
        )}

        {etape === 1 && (
          <section className="panel" aria-labelledby="etape-titre">
            <TitreEtape ref={titre}><span id="etape-titre">Contact et pièces</span></TitreEtape>
            {morale && (
              <>
                <h3>Représentant légal</h3>
                {t('representantNom', 'Prénoms et nom', { required: true, autoComplete: 'name' })}
                {t('representantFonction', 'Fonction', { autoComplete: 'organization-title' })}
                {t('representantTelephone', 'Téléphone', { type: 'tel', autoComplete: 'tel', inputMode: 'tel' })}
                {t('representantEmail', 'E-mail', { required: true, type: 'email', autoComplete: 'email', inputMode: 'email', hint: 'Son compte de l’espace membres sera créé avec cette adresse.' })}
                <h3>Secrétaire général et trésorier</h3>
                {t('secretaireNom', 'Secrétaire général : nom')}
                {t('secretaireEmail', 'Secrétaire général : e-mail', { type: 'email', inputMode: 'email' })}
                {t('tresorierNom', 'Trésorier : nom')}
                {t('tresorierEmail', 'Trésorier : e-mail', { type: 'email', inputMode: 'email' })}
                <h3>Coordonnées de la demande</h3>
              </>
            )}
            {t('telephone', 'Téléphone', { required: true, type: 'tel', autoComplete: 'tel', inputMode: 'tel' })}
            {t('email', 'E-mail', { required: !morale, type: 'email', autoComplete: 'email', inputMode: 'email', hint: 'Pour recevoir le numéro de dossier et la décision.' })}
            <SelectField name="delegationSolliciteeId" label="Délégation sollicitée" optional value={v.delegationSolliciteeId ?? ''} placeholder="Choisir…" options={optionsDelegations}
              onChange={(e) => set('delegationSolliciteeId', e.target.value)} hint="La délégation CAPH-CI de votre zone." />
            <SelectField name="delegationDerogatoireId" label="Autre délégation souhaitée (dérogation)" optional value={v.delegationDerogatoireId ?? ''} placeholder="Aucune" options={optionsDelegations}
              onChange={(e) => set('delegationDerogatoireId', e.target.value)} />
            {v.delegationDerogatoireId && (
              <TextAreaField name="motifDerogation" label="Motif de la dérogation" required rows={3} value={v.motifDerogation ?? ''} error={errors.motifDerogation}
                onChange={(e) => set('motifDerogation', e.target.value)} onBlur={() => sortie('motifDerogation')} />
            )}
            <h3 id="pj">Pièces justificatives</h3>
            {errors.pieces && <p className="field__error">{errors.pieces}</p>}
            {(pieces.data?.[type] ?? []).map((p, n) => (
              <div className="field" key={p.libelle}>
                <label className="field__label" htmlFor={`piece-${p.libelle}`}>{p.libelle}{p.obligatoire ? <span className="field__req" aria-hidden="true"> *</span> : <span className="field__opt"> (facultatif)</span>}</label>
                <input id={`piece-${p.libelle}`} name={n === 0 ? 'pieces' : undefined} className="file-input" type="file" accept={ACCEPT}
                  onChange={(e) => setFichiers((x) => ({ ...x, [p.libelle]: e.target.files?.[0] ?? null }))} />
                {fichiers[p.libelle] && <div className="field__hint">Fichier choisi : {fichiers[p.libelle]!.name}</div>}
              </div>
            ))}
            <div className="field">
              <label className="field__label" htmlFor="piece-autres">Autres pièces<span className="field__opt"> (facultatif)</span></label>
              <input id="piece-autres" name={(pieces.data?.[type] ?? []).length ? undefined : 'pieces'} className="file-input" type="file" multiple accept={ACCEPT} onChange={(e) => setAutres(Array.from(e.target.files ?? []))} />
              <div className="field__hint">PDF, Word ou image, 10 Mo au plus par fichier, 10 fichiers au maximum en tout.{autres.length > 0 && ` ${autres.length} fichier(s) choisi(s).`}</div>
            </div>
          </section>
        )}

        {etape === 2 && (
          <section className="panel" aria-labelledby="etape-titre">
            <TitreEtape ref={titre}><span id="etape-titre">Vérification</span></TitreEtape>
            <p className="muted">Relisez votre demande. « Modifier » vous ramène à l’étape concernée sans perdre vos réponses.</p>
            <div className="recap">
              {recap(0, morale ? 'L’organisation' : 'Vous', [
                ['Vous êtes', morale ? 'Une organisation (OPH)' : 'Une personne physique'],
                ['Votre demande', renouvellement ? 'Renouvellement' : 'Première adhésion'],
                ...(renouvellement ? [ligne('numeroAdherent')] : []),
                ...(morale ? ['denomination', 'siege', 'numeroRecepisse', 'domaineZoneIntervention'].map(ligne)
                  : [...['nom', 'prenoms', 'dateNaissance', 'lieuNaissance', 'ville', 'commune', 'quartier', 'profession'].map(ligne),
                    [LIBELLES.categoriePersonne, CATEGORIES.find((c) => c.value === v.categoriePersonne)?.label] as [string, string | undefined],
                    [LIBELLES.typeHandicapId, handicaps.find((h) => h.value === v.typeHandicapId)?.label] as [string, string | undefined],
                    ...['besoinsAmenagement', 'tuteurNom', 'tuteurContact'].map(ligne)]),
              ])}
              {recap(1, 'Contact et pièces', [
                ...(morale ? ['representantNom', 'representantFonction', 'representantTelephone', 'representantEmail', 'secretaireNom', 'secretaireEmail', 'tresorierNom', 'tresorierEmail'].map(ligne) : []),
                ligne('telephone'), ligne('email'),
                [LIBELLES.delegationSolliciteeId, nomDelegation(v.delegationSolliciteeId)],
                [LIBELLES.delegationDerogatoireId, nomDelegation(v.delegationDerogatoireId)],
                ligne('motifDerogation'),
                [LIBELLES.pieces, [...Object.entries(fichiers).filter(([, f]) => f).map(([l, f]) => `${l} : ${f!.name}`), ...autres.map((f) => `Autre pièce : ${f.name}`)].join(' · ') || 'Aucune'],
              ])}
            </div>
            <p className="item__meta">En déposant cette demande, vous certifiez l’exactitude des informations fournies et acceptez leur traitement par la CAPH-CI pour l’étude de votre adhésion.</p>
          </section>
        )}

        <ActionsEtape
          onPrecedent={etape > 0 ? () => aller(etape - 1) : undefined}
          principale={etape < 2
            ? <Button type="submit">Continuer</Button>
            : <Button type="submit" loading={deposer.isPending}>{deposer.isPending ? 'Envoi en cours…' : 'Déposer ma demande'}</Button>}
          autres={<LinkButton to="/adhesion" variant="ghost">Annuler</LinkButton>}
        />
      </form>
    </div>
  );
}
