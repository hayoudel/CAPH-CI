
import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';

import { api } from '../../api';
import { apiFetch, ApiError } from '../../api/client';
import { usePageTitle } from '../../lib/usePageTitle';
import PageHero from '../../components/PageHero';

import { Alert } from '../../ui/Alert';
import { Button, LinkButton } from '../../ui/Button';
import {
  RadioGroup,
  SelectField,
  TextAreaField,
  TextField,
} from '../../ui/Field';
import { Spinner } from '../../ui/Spinner';

type TypeAdherent = 'PERSONNE_MORALE' | 'PERSONNE_PHYSIQUE';

type Valeurs = Record<string, string>;

const DRAFT_KEY = 'caphci-membership-draft';

interface MembershipDraft {
  type: TypeAdherent | '';
  renouvellement: boolean | null;
  valeurs: Valeurs;
  currentStep: number;
}

function loadMembershipDraft(): MembershipDraft | null {
  try {
    const saved = localStorage.getItem(DRAFT_KEY);

    if (!saved) return null;

    const draft = JSON.parse(saved) as MembershipDraft;

    if (
      ![1, 2, 3, 4].includes(draft.currentStep) ||
      !['', 'PERSONNE_MORALE', 'PERSONNE_PHYSIQUE'].includes(draft.type) ||
      ![null, true, false].includes(draft.renouvellement) ||
      typeof draft.valeurs !== 'object' ||
      draft.valeurs === null ||
      Array.isArray(draft.valeurs)
    ) {
      return null;
    }

    return draft;
  } catch {
    return null;
  }
}


interface PieceAdhesion {
  libelle: string;
  obligatoire: boolean;
}

interface Reference {
  id: number;
  libelle: string;
}

type References = Record<string, Reference[]>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const ACCEPT = '.pdf,.doc,.docx,.jpg,.jpeg,.png';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_FILES = 10;

const CATEGORIES = [
  { value: 'PERSONNE_HANDICAPEE', label: 'Personne handicapée' },
  {
    value: 'PARENT_TUTEUR_REPRESENTANT',
    label: 'Parent, tuteur ou représentant d’une personne handicapée',
  },
  {
    value: 'ENGAGEMENT_RECONNU',
    label: 'Personne engagée pour la cause des personnes handicapées',
  },
];

const CHAMPS: Record<TypeAdherent, string[]> = {
  PERSONNE_MORALE: [
    'denomination',
    'siege',
    'domaineZoneIntervention',
    'numeroRecepisse',
    'representantNom',
    'representantFonction',
    'representantTelephone',
    'representantEmail',
    'secretaireNom',
    'secretaireTelephone',
    'secretaireEmail',
    'tresorierNom',
    'tresorierTelephone',
    'tresorierEmail',
  ],
  PERSONNE_PHYSIQUE: [
    'nom',
    'prenoms',
    'dateNaissance',
    'lieuNaissance',
    'pays',
    'ville',
    'commune',
    'quartier',
    'profession',
    'categoriePersonne',
    'categoriePrecision',
    'besoinsAmenagement',
    'tuteurNom',
    'tuteurContact',
  ],
};

function checkFile(file: File): string | null {
  if (file.size > MAX_FILE_SIZE) {
    return 'Le fichier ne doit pas dépasser 10 Mo.';
  }

  const allowedTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png',
  ];

  const allowedExtensions = /\.(pdf|doc|docx|jpg|jpeg|png)$/i;

  if (
    (file.type && !allowedTypes.includes(file.type)) ||
    !allowedExtensions.test(file.name)
  ) {
    return 'Format non accepté. Utilisez un PDF, Word ou une image JPG/PNG.';
  }

  return null;
}

function valider(
  type: TypeAdherent,
  v: Valeurs,
  renouvellement: boolean,
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (renouvellement && !v.numeroAdherent?.trim()) {
    errors.numeroAdherent = 'Indiquez votre numéro d’adhérent.';
  }

  if (!v.telephone || v.telephone.trim().length < 8) {
    errors.telephone = 'Indiquez un numéro de téléphone.';
  }

  if (v.email && !EMAIL.test(v.email.trim())) {
    errors.email = 'Adresse e-mail invalide.';
  }

  if (type === 'PERSONNE_MORALE') {
    if (!v.denomination?.trim()) {
      errors.denomination = 'La dénomination est obligatoire.';
    }

    if (!v.representantNom?.trim()) {
      errors.representantNom = 'Le nom du représentant est obligatoire.';
    }

    if (
      !v.representantEmail?.trim() ||
      !EMAIL.test(v.representantEmail.trim())
    ) {
      errors.representantEmail =
        'L’e-mail du représentant est obligatoire : il servira à créer son compte.';
    }

    for (const key of ['secretaireEmail', 'tresorierEmail']) {
      if (v[key] && !EMAIL.test(v[key].trim())) {
        errors[key] = 'Adresse e-mail invalide.';
      }
    }
  } else {
    if (!v.nom?.trim()) {
      errors.nom = 'Le nom est obligatoire.';
    }

    if (!v.prenoms?.trim()) {
      errors.prenoms = 'Les prénoms sont obligatoires.';
    }

    if (!v.categoriePersonne) {
      errors.categoriePersonne = 'Précisez votre situation.';
    }

    if (!v.email?.trim()) {
      errors.email =
        'Une adresse e-mail est nécessaire pour suivre votre dossier.';
    }
  }

  if (
    v.delegationDerogatoireId &&
    (v.motifDerogation ?? '').trim().length < 5
  ) {
    errors.motifDerogation =
      'Expliquez pourquoi vous demandez une autre délégation.';
  }

  return errors;
}



export function WizardPage() {
  usePageTitle('Demande d’adhésion');

  const pieces = useQuery({
    queryKey: ['membership-pieces'],
    queryFn: () => api.membershipPieces(),
  });

  const delegations = useQuery({
    queryKey: ['delegations'],
    queryFn: () => api.delegations(),
    staleTime: 3_600_000,
  });

  const references = useQuery({
    queryKey: ['public-references'],
    queryFn: () =>
      apiFetch<References>('/public/references', {
        auth: false,
      }),
    staleTime: 3_600_000,
  });

  const [initialDraft, setInitialDraft] = useState<MembershipDraft | null>(
    () => loadMembershipDraft()
  );

  const [type, setType] = useState<TypeAdherent | ''>(
    initialDraft?.type ?? ''
  );

  const [renouvellement, setRenouvellement] = useState<boolean | null>(
    initialDraft?.renouvellement ?? null
  );

  const [v, setV] = useState<Valeurs>(
    initialDraft?.valeurs ?? {}
  );

  const [fichiers, setFichiers] = useState<Record<string, File | null>>({});
  const [autres, setAutres] = useState<File[]>([]);

  const [errors, setErrors] = useState<Record<string, string>>({});

  const [currentStep, setCurrentStep] = useState(
    initialDraft?.currentStep ?? 1
  );

  const piecesType = type
    ? pieces.data?.[type as TypeAdherent] ?? []
    : [];



  function nextStep() {
    // ÉTAPE 1 : choix du profil et de la demande
    if (currentStep === 1) {
      const selectionErrors: Record<string, string> = {};

      if (!type) {
        selectionErrors.profil = 'Veuillez choisir votre profil.';
      }

      if (renouvellement === null) {
        selectionErrors.demande = 'Veuillez choisir le type de demande.';
      }

      if (renouvellement === true && !v.numeroAdherent?.trim()) {
        selectionErrors.numeroAdherent =
          'Veuillez renseigner votre numéro d’adhérent pour continuer.';
      }

      setErrors(selectionErrors);

      if (Object.keys(selectionErrors).length > 0) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      setCurrentStep(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // ÉTAPE 2 : informations générales
    if (currentStep === 2) {
      if (!type || renouvellement === null) {
        setCurrentStep(1);
        return;
      }

      // Personne physique : passer directement à l'étape 4
      if (type === 'PERSONNE_PHYSIQUE') {
        const validation = valider(type, v, renouvellement);
        setErrors(validation);

        if (Object.keys(validation).length > 0) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }

        setCurrentStep(4);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      // Personne morale : valider uniquement les blocs 01 et 02
      const validation: Record<string, string> = {};

      if (renouvellement && !v.numeroAdherent?.trim()) {
        validation.numeroAdherent =
          'Veuillez renseigner votre numéro d’adhérent.';
      }

      if (!v.denomination?.trim()) {
        validation.denomination = 'La dénomination est obligatoire.';
      }

      if (!v.telephone || v.telephone.trim().length < 8) {
        validation.telephone = 'Indiquez un numéro de téléphone.';
      }

      if (v.email && !EMAIL.test(v.email.trim())) {
        validation.email = 'Adresse e-mail invalide.';
      }

      if (
        v.delegationDerogatoireId &&
        (v.motifDerogation ?? '').trim().length < 5
      ) {
        validation.motifDerogation =
          'Expliquez pourquoi vous demandez une autre délégation.';
      }

      setErrors(validation);

      if (Object.keys(validation).length > 0) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      setCurrentStep(3);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // ÉTAPE 3 : responsables de l'organisation
    if (currentStep === 3) {
      const validation: Record<string, string> = {};

      if (!v.representantNom?.trim()) {
        validation.representantNom =
          'Le nom du représentant est obligatoire.';
      }

      if (
        !v.representantEmail?.trim() ||
        !EMAIL.test(v.representantEmail.trim())
      ) {
        validation.representantEmail =
          'L’e-mail du représentant est obligatoire.';
      }

      for (const key of ['secretaireEmail', 'tresorierEmail']) {
        if (v[key] && !EMAIL.test(v[key].trim())) {
          validation[key] = 'Adresse e-mail invalide.';
        }
      }

      setErrors(validation);

      if (Object.keys(validation).length > 0) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      setCurrentStep(4);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }
  function goToStep(step: number) {
  // Empêcher de revenir à une étape qui n'est pas encore atteinte
  if (step >= currentStep) return;

  // L'étape 3 n'existe pas dans le parcours personne physique
  if (type === 'PERSONNE_PHYSIQUE' && step === 3) return;

  setCurrentStep(step);
  setErrors({});

  window.scrollTo({
    top: 0,
    behavior: 'smooth',
  });
}
  const deleteDraft = () => {
    const confirmed = window.confirm(
      'Voulez-vous vraiment supprimer votre brouillon ? Toutes les informations saisies seront perdues.'
    );

    if (!confirmed) return;

    localStorage.removeItem(DRAFT_KEY);

    // Masquer le message de restauration
    setInitialDraft(null);

    // Réinitialiser les informations du formulaire
    setType('');
    setRenouvellement(null);
    setV({});
    setFichiers({});
    setAutres([]);
    setErrors({});
    setCurrentStep(1);

    // Réinitialiser l'état de la mutation
    deposer.reset();
  };
  function previousStep() {
    if (currentStep === 4 && type === 'PERSONNE_PHYSIQUE') {
      setCurrentStep(2);
    } else {
      setCurrentStep((step) => Math.max(step - 1, 1));
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const set = (key: string, value: string) => {
    setV((previous) => ({ ...previous, [key]: value }));

    if (errors[key]) {
      setErrors((previous) => {
        const next = { ...previous };
        delete next[key];
        return next;
      });
    }
  };

  const t = (
    key: string,
    label: string,
    options: {
      required?: boolean;
      type?: string;
      hint?: string;
    } = {},
  ) => (
    <TextField
      label={label}
      required={options.required}
      type={options.type}
      hint={options.hint}
      value={v[key] ?? ''}
      error={errors[key]}
      onChange={(e) => set(key, e.target.value)}
    />
  );

  const deposer = useMutation({
    mutationFn: async () => {
      if (!type || renouvellement === null) {
        throw new Error('Veuillez compléter les choix de la première étape.');
      }


      const donnees: Record<string, unknown> = {
        nature: renouvellement
          ? 'RENOUVELLEMENT'
          : 'PREMIERE_ADHESION',
        typeDemandeur: type,
        telephone: v.telephone?.trim(),

        ...(renouvellement
          ? { numeroAdherent: v.numeroAdherent?.trim() }
          : {}),

        ...(v.email?.trim()
          ? { email: v.email.trim().toLowerCase() }
          : {}),

        ...(v.delegationSolliciteeId
          ? {
            delegationSolliciteeId: Number(
              v.delegationSolliciteeId,
            ),
          }
          : {}),

        ...(v.delegationDerogatoireId
          ? {
            delegationDerogatoireId: Number(
              v.delegationDerogatoireId,
            ),
            motifDerogation: v.motifDerogation?.trim(),
          }
          : {}),

        ...(type === 'PERSONNE_PHYSIQUE' && v.typeHandicapId
          ? { typeHandicapId: Number(v.typeHandicapId) }
          : {}),
      };

      for (const key of CHAMPS[type]) {
        if (v[key]?.trim()) {
          donnees[key] = key.endsWith('Email')
            ? v[key].trim().toLowerCase()
            : v[key].trim();
        }
      }

      const body = new FormData();

      body.append('donnees', JSON.stringify(donnees));

      const liste: [string, File][] = [
        ...Object.entries(fichiers).filter(
          (entry): entry is [string, File] => !!entry[1],
        ),
        ...autres.map(
          (file): [string, File] => ['Autre pièce', file],
        ),
      ];

      body.append(
        'typesPieces',
        JSON.stringify(liste.map(([libelle]) => libelle)),
      );

      for (const [, file] of liste) {
        body.append('pieces', file);
      }

      return apiFetch<{
        numeroDossier: string;
        statutLibelle: string;
      }>('/public/membership-requests', {
        method: 'POST',
        auth: false,
        body,
      });
    },

    onError: (error) => {
      if (error instanceof ApiError && error.fieldErrors.length) {
        setErrors(
          Object.fromEntries(
            error.fieldErrors.map((field) => [
              field.field,
              field.message,
            ]),
          ),
        );
      }

      window.scrollTo({ top: 0 });
    },

    onSuccess: () => {
      localStorage.removeItem(DRAFT_KEY);
    },
  });

  useEffect(() => {
    // Après une soumission réussie, supprimer le brouillon.
    if (deposer.isSuccess) {
      localStorage.removeItem(DRAFT_KEY);
      return;
    }

    // Ne pas enregistrer un brouillon complètement vide.
    const hasStarted =
      type !== '' ||
      renouvellement !== null ||
      Object.keys(v).length > 0 ||
      currentStep > 1;

    if (!hasStarted) return;

    const draft: MembershipDraft = {
      type,
      renouvellement,
      valeurs: v,
      currentStep,
    };

    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch (error) {
      console.error('Impossible de sauvegarder le brouillon :', error);
    }
  }, [type, renouvellement, v, currentStep, deposer.isSuccess]);


  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!type || renouvellement === null) {
      setCurrentStep(1);
      setErrors({
        profil: 'Veuillez choisir votre profil.',
        demande: 'Veuillez choisir le type de demande.',
      });
      return;
    }

    const typeAdherent: TypeAdherent = type;

    const next = valider(typeAdherent, v, renouvellement);

    const requiredFiles = (pieces.data?.[type] ?? []).filter(
      (piece) => piece.obligatoire && !fichiers[piece.libelle],
    );

    if (requiredFiles.length) {
      next.pieces = `Joignez : ${requiredFiles
        .map((piece) => piece.libelle)
        .join(', ')}.`;
    }

    const allFiles = [
      ...Object.values(fichiers).filter(
        (file): file is File => !!file,
      ),
      ...autres,
    ];

    for (const file of allFiles) {
      const error = checkFile(file);

      if (error) {
        next.pieces = `${file.name} : ${error}`;
        break;
      }
    }

    if (allFiles.length > MAX_FILES) {
      next.pieces = `${MAX_FILES} fichiers au maximum.`;
    }

    setErrors(next);

    if (Object.keys(next).length) {
      setTimeout(
        () => document.getElementById('form-errors')?.focus(),
        0,
      );
      return;
    }

    deposer.mutate();
  }



  if (deposer.isSuccess) {
    return (
      <main className="min-h-screen bg-gray-50 px-4 py-12 sm:py-16">
        <div className="mx-auto max-w-2xl">
          <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            {/* En-tête de réussite */}
            <div className="border-b border-emerald-100 bg-emerald-50 px-6 py-8 text-center sm:px-10">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
                <svg
                  className="h-8 w-8 text-emerald-600"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              </div>

              <h1 className="text-2xl font-semibold text-gray-900">
                Demande déposée avec succès !
              </h1>

              <p className="mt-2 text-sm text-gray-600">
                Votre demande d’adhésion à la CAPH-CI a bien été enregistrée.
              </p>
            </div>

            {/* Contenu */}
            <div className="space-y-6 px-6 py-8 sm:px-10">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-5">
                <p className="text-sm font-medium text-gray-600">
                  Votre numéro de dossier
                </p>

                <p className="mt-2 break-all text-2xl font-bold tracking-wide text-emerald-700">
                  {deposer.data.numeroDossier}
                </p>

                <p className="mt-3 text-sm leading-6 text-gray-600">
                  Conservez précieusement ce numéro. Il vous sera demandé
                  pour suivre l’évolution de votre dossier.
                </p>
              </div>

              <div className="flex gap-3 rounded-lg border border-gray-200 bg-gray-50 p-4">
                <svg
                  className="mt-0.5 h-5 w-5 shrink-0 text-gray-500"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m3 7 9 6 9-6" />
                </svg>

                <p className="text-sm leading-6 text-gray-600">
                  Un e-mail de confirmation vous a été envoyé.
                  Pensez à vérifier votre boîte de réception.
                </p>
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-28 border-t border-gray-200 pt-6 sm:flex-row">
                <LinkButton to="/adherer/suivi" className="cursor-pointer rounded-lg border-2 border-orange-500 bg-white px-5 py-3 text-sm font-semibold text-orange-600 transition-colors hover:bg-orange-50">
                  Suivre mon dossier
                </LinkButton>

                <LinkButton to="/" variant="secondary" className="cursor-pointer rounded-lg border-2 border-orange-500 bg-white px-5 py-3 text-sm font-semibold text-orange-600 transition-colors hover:bg-orange-50">
                  Retour à l’accueil
                </LinkButton>
              </div>
            </div>
          </section>
        </div>
      </main>
    );
  }

  if (pieces.isLoading || delegations.isLoading) {
    return (
      <div className="container">
        <Spinner />
      </div>
    );
  }

  if (pieces.isError || delegations.isError) {
    return (
      <div className="container container--narrow stack">
        <Alert kind="error" title="Chargement impossible">
          Impossible de récupérer les pièces justificatives ou les
          délégations. Veuillez réessayer.
        </Alert>
      </div>
    );
  }



  const optionsDelegations = (delegations.data ?? []).map(
    (delegation) => ({
      value: String(delegation.id),
      label: delegation.name,
    }),
  );

  const optionsHandicaps = (
    references.data?.TYPE_HANDICAP ?? []
  ).map((item) => ({
    value: String(item.id),
    label: item.libelle,
  }));
  const piecesPourType: PieceAdhesion[] = type
    ? pieces.data?.[type] ?? []
    : [];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero pleine largeur */}
      <PageHero
        title="Votre parcours d’adhésion"
        subtitle="Complétez les différentes étapes pour soumettre votre demande d’adhésion à la CAPH-CI."
        breadcrumbs={[
          { label: 'Adhérer', page: 'adhesion' },
          { label: 'Demande d’adhésion' },
        ]}
      />

      {/* Conteneur principal centré */}
      <main className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6">

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <p className="text-sm text-gray-600">
            Les champs marqués d’un astérisque sont obligatoires.{' '}
            <Link
              to="/adherer/informations"
              className="font-semibold text-emerald-800 hover:text-emerald-950 hover:underline"
            >
              Voir les conditions et les pièces à fournir
            </Link>.
          </p>
        </div>


      

<div className="mb-7 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
  <div
    className={`grid gap-3 ${
      type === 'PERSONNE_PHYSIQUE'
        ? 'grid-cols-3'
        : 'grid-cols-2 sm:grid-cols-4'
    }`}
  >
    {[
      { number: 1, title: 'Votre demande', subtitle: 'Profil et type de demande' },
      { number: 2, title: 'Informations', subtitle: 'Identité et coordonnées' },
      ...(type === 'PERSONNE_MORALE'
        ? [{ number: 3, title: 'Responsables', subtitle: 'Pour les organisations' }]
        : []),
      { number: 4, title: 'Pièces et dépôt', subtitle: 'Documents et confirmation' },
    ].map((step, index) => {
      const active = currentStep === step.number;
      const completed = currentStep > step.number;

      return (
        <button
          key={step.number}
          type="button"
          disabled={!completed}
          onClick={() => goToStep(step.number)}
          className={`flex items-center gap-3 rounded-lg p-3 text-left transition-colors ${
            active
              ? 'bg-emerald-900 text-white'
              : completed
                ? 'bg-emerald-50 text-emerald-900 cursor-pointer hover:bg-emerald-100'
                : 'bg-gray-50 text-gray-500 cursor-not-allowed'
          }`}
        >
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
              active
                ? 'bg-yellow-400 text-gray-900'
                : completed
                  ? 'bg-emerald-700 text-white'
                  : 'bg-gray-200 text-gray-600'
            }`}
          >
            {index + 1}
          </span>

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">
              {step.title}
            </p>
            <p className="hidden text-xs sm:block opacity-75">
              {step.subtitle}
            </p>
          </div>
        </button>
      );
    })}
  </div>
</div>


        {initialDraft && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
            <div className="flex items-start gap-3">
              <span className="text-emerald-700 text-lg">✓</span>

              <div>
                <p className="text-sm font-semibold text-emerald-900">
                  Votre brouillon a été restauré.
                </p>

                <p className="mt-1 text-xs text-emerald-800">
                  Vous pouvez continuer votre demande là où vous vous étiez arrêté.
                  Les pièces justificatives devront être ajoutées à nouveau.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={deleteDraft}
              className="shrink-0 rounded-lg border border-red-300 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 transition-colors"
            >
              Supprimer mon brouillon
            </button>
          </div>
        )}
        {deposer.isError && !Object.keys(errors).length && (
          <Alert kind="error" title="Dépôt impossible">
            {deposer.error.message}
          </Alert>
        )}

        <form onSubmit={submit} noValidate className="stack">
          {currentStep === 1 && (
            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

              {/* En-tête de l'étape */}
              <div className="border-b border-orange-100 bg-orange-50/70 px-6 py-5 sm:px-8">
                <div className="flex items-center justify-between gap-4">
                  <span className="rounded-full bg-orange-500 px-3 py-1 text-xs font-semibold text-white">
                    Étape 1 sur 4
                  </span>

                </div>

                <h2 className="mt-3 text-xl font-bold text-emerald-900 sm:text-xl">
                  Commençons par votre demande
                </h2>

                <p className="mt-1 text-sm text-gray-600">
                  Sélectionnez votre profil et précisez la nature de votre demande.
                </p>

                <div className="mt-5 h-2 overflow-hidden rounded-full bg-orange-100">
                  <div className="h-full w-1/3 rounded-full bg-orange-500" />
                </div>
              </div>

              {/* Contenu */}
              <div className="space-y-7 px-6 py-7 sm:px-8">

                <div>
                  <RadioGroup
                    legend="Vous êtes"
                    value={type}
                    error={errors.profil}
                    onChange={(value) => {
                      setType(value as TypeAdherent);
                      setErrors((previous) => {
                        const next = { ...previous };
                        delete next.profil;
                        return next;
                      });
                    }}
                    options={[
                      {
                        value: 'PERSONNE_MORALE',
                        label: 'Une organisation (OPH)',
                        hint: 'Association, fédération ou union légalement constituée.',
                      },
                      {
                        value: 'PERSONNE_PHYSIQUE',
                        label: 'Une personne physique',
                        hint: 'Personne handicapée, parent, tuteur ou personne engagée.',
                      },
                    ]}
                  />
                </div>

                <div className="border-t border-gray-200 pt-6">
                  <RadioGroup
                    legend="Votre demande"
                    value={
                      renouvellement === null
                        ? ''
                        : renouvellement
                          ? 'R'
                          : 'P'
                    }
                    error={errors.demande}
                    onChange={(value) => {
                      setRenouvellement(value === 'R');
                      setErrors((previous) => {
                        const next = { ...previous };
                        delete next.demande;
                        return next;
                      });
                    }}
                    options={[
                      {
                        value: 'P',
                        label: 'Première adhésion',
                        hint: 'Vous n’avez pas encore de numéro d’adhérent CAPH-CI.',
                      },
                      {
                        value: 'R',
                        label: 'Renouvellement',
                        hint: 'Vous êtes déjà membre et souhaitez renouveler votre adhésion.',
                      },
                    ]}
                  />
                </div>

                {renouvellement === true && (
                  <div className="max-w-xl rounded-lg border border-orange-200 bg-orange-50/70 p-3 sm:p-4">
                    <div className="max-w-md">
                      {t('numeroAdherent', 'Numéro d’adhérent', {
                        required: true,
                      })}

                      <p className="mt-1 text-xs leading-relaxed text-gray-500 " >
                        Saisissez le numéro figurant sur votre carte ou votre attestation d’adhésion.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex flex-col-reverse justify-between gap-3 border-t border-gray-200 px-6 py-5 sm:flex-row sm:items-center sm:px-8">
                <LinkButton
                  to="/adherer/informations"
                  variant="secondary"
                  className=" rounded-lg border-2 border-orange-500 bg-white px-5 py-3 font-semibold text-orange-600 transition-colors hover:bg-orange-50"
                >
                  ← Annuler
                </LinkButton>

                <Button
                  type="button"
                  onClick={nextStep}
                  className="cursor-pointer rounded-lg bg-orange-600 px-5 py-2 font-semibold text-white transition-colors hover:bg-orange-700"
                >
                  Étape suivante →
                </Button>
              </div>
            </section>
          )}




          {(currentStep === 2 || currentStep === 3) && (
            <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">

              {/* EN-TÊTE DE L'ÉTAPE */}
              <div className="border-b border-orange-100 bg-gradient-to-r from-orange-50 to-white px-6 py-5 sm:px-8">

                <div className="flex items-center justify-between gap-4">
                  <span className="rounded-full bg-orange-600 px-4 py-2 text-sm font-semibold text-white">
                    Étape {currentStep} sur 4
                  </span>
                </div>

              <h2 className="mt-4 text-xl font-bold text-emerald-900">
  {currentStep === 2
    ? type === 'PERSONNE_PHYSIQUE'
      ? 'Vos informations personnelles'
      : 'Vos informations générales'
    : 'Les responsables de votre organisation'}
</h2>

<p className="mt-2 text-sm text-gray-600">
  {currentStep === 2
    ? type === 'PERSONNE_PHYSIQUE'
      ? 'Renseignez vos informations personnelles et vos coordonnées.'
      : 'Renseignez les informations de votre organisation et ses coordonnées.'
    : 'Renseignez les informations du représentant légal, du secrétaire général et du trésorier.'}
</p>

                <div className="mt-7 h-2 overflow-hidden rounded-full bg-orange-100">
                  <div
                    className="h-full rounded-full bg-orange-600 transition-all"
                    style={{ width: `${(currentStep / 4) * 100}%` }}
                  />      </div>
              </div>

              {/* CONTENU DE L'ÉTAPE */}
              <div className="space-y-7 px-5 py-7 sm:px-8 sm:py-8">

                {type === 'PERSONNE_MORALE' ? (

                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                    {currentStep === 2 && (
                      <>

                        {/* 01 - ORGANISATION */}
                        <section
                          className="space-y-6 rounded-2xl border border-gray-200 bg-gray-50/70 p-6 sm:p-8"
                          aria-labelledby="org"
                        >
                          <div className="flex items-center gap-3">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-900 text-base font-bold text-white">
                              01
                            </span>

                            <div>
                              <h2 id="org" className="text-lg font-bold text-gray-900">
                                L’organisation
                              </h2>
                              <p className="text-sm text-gray-500">
                                Identité et implantation de la structure.
                              </p>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-5">

                            {t('denomination', 'Dénomination', { required: true })}

                            {t('siege', 'Siège (adresse)')}

                            {t('numeroRecepisse', 'N° de récépissé de déclaration')}

                            {t('domaineZoneIntervention', 'Domaine et zone d’intervention', {
                              hint: 'Exemple : Éducation inclusive — Gôh',
                            })}

                          </div>
                        </section>
                        {/* 02 - CONTACT ET DÉLÉGATION */}
                        <section
                          className="space-y-6 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-6 sm:p-8"
                          aria-labelledby="ctc"
                        >
                          <div className="flex items-center gap-3">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-yellow-400 text-base font-bold text-gray-900">
                              02
                            </span>


                            <div>
                             <h2 id="ctc" className="text-lg font-bold text-gray-900">
  Vos coordonnées et votre délégation
</h2>

<p className="text-sm text-gray-500">
  Indiquez vos coordonnées afin de faciliter le suivi de votre demande
  et votre rattachement territorial.
</p>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-5">

                            {t('telephone', 'Téléphone', {
                              required: true,
                              type: 'tel',
                            })}

                            {t('email', 'E-mail', {
                              required: false,
                              type: 'email',
                              hint: 'Pour recevoir le numéro de dossier et la décision.',
                            })}

                            <SelectField
                              label="Délégation sollicitée"
                              value={v.delegationSolliciteeId ?? ''}
                              placeholder="Choisir…"
                              options={optionsDelegations}
                              onChange={(event) =>
                                set('delegationSolliciteeId', event.target.value)
                              }
                              hint="La délégation CAPH-CI de votre zone."
                            />

                            <SelectField
                              label="Autre délégation souhaitée (dérogation)"
                              value={v.delegationDerogatoireId ?? ''}
                              placeholder="Aucune"
                              options={optionsDelegations}
                              onChange={(event) =>
                                set('delegationDerogatoireId', event.target.value)
                              }
                            />

                            {v.delegationDerogatoireId && (
                              <TextAreaField
                                label="Motif de la dérogation"
                                required
                                rows={3}
                                value={v.motifDerogation ?? ''}
                                error={errors.motifDerogation}
                                onChange={(event) =>
                                  set('motifDerogation', event.target.value)
                                }
                              />
                            )}

                          </div>
                        </section>
                      </>
                    )}
                    {/* 03 - REPRÉSENTANT LÉGAL */}
                    {currentStep === 3 && (
                      <>
                        <section
                          className="space-y-6 rounded-2xl border border-gray-200 bg-white p-6 sm:p-8"
                          aria-labelledby="representant"
                        >
                          <div className="flex items-center gap-3">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-600 text-base font-bold text-white">
                              03
                            </span>

                            <div>
                              <h2 id="representant" className="text-lg font-bold text-gray-900">
                                Représentant légal
                              </h2>
                              <p className="text-sm text-gray-500">
                                Personne habilitée à représenter l’organisation.
                              </p>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-5">
                            {t('representantNom', 'Nom et prénoms', { required: true })}

                            {t('representantFonction', 'Fonction')}

                            {t('representantTelephone', 'Téléphone', { type: 'tel' })}

                            {t('representantEmail', 'E-mail', {
                              required: true,
                              type: 'email',
                              hint: 'Son compte de l’espace membres sera créé avec cette adresse.',
                            })}
                          </div>
                        </section>

                        {/* 04 - SECRÉTAIRE ET TRÉSORIER */}
                        <section
                          className="space-y-6 rounded-2xl border border-gray-200 bg-white p-6 sm:p-8"
                          aria-labelledby="secretaire"
                        >
                          <div className="flex items-center gap-3">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-base font-bold text-white">
                              04
                            </span>

                            <div>
                              <h2 id="secretaire" className="text-lg font-bold text-gray-900">
                                Secrétaire général et trésorier
                              </h2>
                              <p className="text-sm text-gray-500">
                                Facultatif
                              </p>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-5">
                            {t('secretaireNom', 'Secrétaire général : nom')}

                            {t('secretaireEmail', 'Secrétaire général : e-mail', {
                              type: 'email',
                            })}

                            {t('tresorierNom', 'Trésorier : nom')}

                            {t('tresorierEmail', 'Trésorier : e-mail', {
                              type: 'email',
                            })}
                          </div>
                        </section>

                      </>
                    )}
                  </div>

                ) : (

                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">

                    {/* 01 - INFORMATIONS PERSONNELLES */}
                    <section
                      className="space-y-6 rounded-2xl border border-gray-200 bg-gray-50/70 p-6 sm:p-8"
                      aria-labelledby="pers"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-900 text-base font-bold text-white">
                          01
                        </span>

                        <div>
                          <h2 id="pers" className="text-lg font-bold text-gray-900">
                            Vos informations personnelles
                          </h2>
                          <p className="text-sm text-gray-500">
                            Identité et informations complémentaires.
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                        {t('nom', 'Nom', { required: true })}

                        {t('prenoms', 'Prénoms', { required: true })}

                        {t('dateNaissance', 'Date de naissance', {
                          type: 'date',
                        })}

                        {t('lieuNaissance', 'Lieu de naissance')}

                        {t('ville', 'Ville')}

                        {t('commune', 'Commune')}

                        {t('quartier', 'Quartier')}

                        {t('profession', 'Profession')}
                      </div>

                      <SelectField
                        label="Votre situation"
                        required
                        value={v.categoriePersonne ?? ''}
                        placeholder="Choisir…"
                        options={CATEGORIES}
                        error={errors.categoriePersonne}
                        onChange={(event) =>
                          set('categoriePersonne', event.target.value)
                        }
                      />

                      <SelectField
                        label="Type de handicap"
                        value={v.typeHandicapId ?? ''}
                        placeholder="Non précisé"
                        options={optionsHandicaps}
                        onChange={(event) =>
                          set('typeHandicapId', event.target.value)
                        }
                      />

                      <TextAreaField
                        label="Besoins d’aménagement"
                        rows={3}
                        value={v.besoinsAmenagement ?? ''}
                        onChange={(event) =>
                          set('besoinsAmenagement', event.target.value)
                        }
                        placeholder="Facultatif. Exemple : documents en gros caractères, interprète en langue des signes."
                      />

                      <div className="grid grid-cols-1 items-end gap-5 ">
                        {t('tuteurNom', 'Tuteur ou représentant (si mineur ou sous tutelle)')}

                        {t('tuteurContact', 'Contact du tuteur')}
                      </div>
                    </section>

                    {/* 02 - CONTACT ET DÉLÉGATION */}
                    <section
                      className="space-y-6 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-6 sm:p-8"
                      aria-labelledby="ctc"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-yellow-400 text-base font-bold text-gray-900">
                          02
                        </span>

                        <div>
                          <h2 id="ctc" className="text-lg font-bold text-gray-900">
                            Contact 
                          </h2>
                          <p className="text-sm text-gray-500">
                            Coordonnées de suivi et rattachement territorial.
                          </p>
                        </div>
                      </div>

                      {t('telephone', 'Téléphone', {
                        required: true,
                        type: 'tel',
                      })}

                      {t('email', 'E-mail', {
                        required: true,
                        type: 'email',
                        hint: 'Pour recevoir le numéro de dossier et la décision.',
                      })}

                      <SelectField
                        label="Délégation sollicitée"
                        value={v.delegationSolliciteeId ?? ''}
                        placeholder="Choisir…"
                        options={optionsDelegations}
                        onChange={(event) =>
                          set('delegationSolliciteeId', event.target.value)
                        }
                        hint="La délégation CAPH-CI de votre zone."
                      />

                      <SelectField
                        label="Autre délégation souhaitée (dérogation)"
                        value={v.delegationDerogatoireId ?? ''}
                        placeholder="Aucune"
                        options={optionsDelegations}
                        onChange={(event) =>
                          set('delegationDerogatoireId', event.target.value)
                        }
                      />

                      {v.delegationDerogatoireId && (
                        <TextAreaField
                          label="Motif de la dérogation"
                          required
                          rows={3}
                          value={v.motifDerogation ?? ''}
                          error={errors.motifDerogation}
                          onChange={(event) =>
                            set('motifDerogation', event.target.value)
                          }
                        />
                      )}
                    </section>

                  </div>
                )}

                {/* NAVIGATION */}
                <div className="flex flex-col-reverse justify-between gap-4 border-t border-gray-200 pt-7 sm:flex-row sm:items-center">

                  <Button
                    type="button"
                    variant="secondary"
                    onClick={previousStep}
                    className="cursor-pointer rounded-lg border-2 border-orange-500 bg-white px-5 py-3µ2 font-semibold text-orange-600 transition-colors hover:bg-orange-50"
                  >
                    ← Précédent
                  </Button>

                  <Button
                    type="button"
                    onClick={nextStep}
                    className="cursor-pointer rounded-lg bg-orange-600 px-5 py-2 font-semibold text-white transition-colors hover:bg-orange-700"
                  >
                    Étape suivante →
                  </Button>

                </div>

              </div>
            </section>
          )}

          {currentStep === 4 && (
            <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
              {/* En-tête */}
              <div className="border-b border-gray-200 bg-gray-50 px-5 py-6 sm:px-8">
                <div className="mb-3 flex items-center justify-between">
                  <span className="rounded-full bg-orange-100 px-3 py-1 text-sm font-medium text-orange-700">
                    Étape  4 sur 4
                  </span>
                  <span className="text-sm font-semibold text-gray-600">100 %</span>
                </div>

                <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-gray-200">
                  <div className="h-full w-full rounded-full bg-orange-500" /> </div>

                <h2 className="text-xl font-semibold text-gray-900">
                  Pièces justificatives
                </h2>
                <p className="mt-2 text-sm text-gray-600">
                  Ajoutez les documents nécessaires à l’étude de votre demande d’adhésion.
                </p>
              </div>

              <div className="space-y-7 px-5 py-7 sm:px-8 sm:py-8">
                {errors.pieces && (
                  <p
                    className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
                    role="alert"
                  >
                    {errors.pieces}
                  </p>
                )}

      {/* Pièces justificatives */}
<div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
  {piecesType.map((piece) => {
    const fichier = fichiers[piece.libelle];

    return (
      <div
        className="rounded-xl border border-gray-200 bg-white p-4 sm:p-5"
        key={piece.libelle}
      >
        <label
          className="mb-3 block text-sm font-medium text-gray-800"
          htmlFor={`piece-${piece.libelle}`}
        >
          {piece.libelle}
          {piece.obligatoire && (
            <span className="ml-1 text-red-500">*</span>
          )}
        </label>

        <input
          key={`${piece.libelle}-${fichier?.name ?? 'empty'}`}
          id={`piece-${piece.libelle}`}
          className="block w-full cursor-pointer rounded-lg border border-gray-300 bg-gray-50 text-sm text-gray-600 file:mr-3 file:cursor-pointer file:border-0 file:bg-orange-50 file:px-3 file:py-2.5 file:text-sm file:font-medium file:text-orange-700 hover:file:bg-orange-100"
          type="file"
          accept={ACCEPT}
          onChange={(event) =>
            setFichiers((previous) => ({
              ...previous,
              [piece.libelle]: event.target.files?.[0] ?? null,
            }))
          }
        />

        {fichier && (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-emerald-50 px-3 py-2">
            <span className="min-w-0 truncate text-xs text-emerald-700">
              {fichier.name}
            </span>

            <button
              type="button"
              className="shrink-0 text-xs font-semibold text-red-600 hover:text-red-700"
              onClick={() =>
                setFichiers((previous) => ({
                  ...previous,
                  [piece.libelle]: null,
                }))
              }
            >
              Retirer
            </button>
          </div>
        )}
      </div>
    );
  })}

  {/* Autres pièces facultatives */}
  <div className="rounded-xl border border-gray-200 bg-white p-4 sm:p-5">
    <label
      className="mb-3 block text-sm font-medium text-gray-800"
      htmlFor="piece-autres"
    >
      Autres pièces
      <span className="ml-2 text-xs font-normal text-gray-500">
        (facultatif)
      </span>
    </label>

    <input
      key={autres.map((file) => file.name).join('|')}
      id="piece-autres"
      className="block w-full cursor-pointer rounded-lg border border-gray-300 bg-gray-50 text-sm text-gray-600 file:mr-3 file:cursor-pointer file:border-0 file:bg-orange-50 file:px-3 file:py-2.5 file:text-sm file:font-medium file:text-orange-700 hover:file:bg-orange-100"
      type="file"
      multiple
      accept={ACCEPT}
      onChange={(event) =>
        setAutres(Array.from(event.target.files ?? []))
      }
    />

    <p className="mt-3 text-xs leading-5 text-gray-500">
      PDF, Word ou image. 10 Mo au plus par fichier,
      10 fichiers au maximum en tout.
    </p>

    {autres.length > 0 && (
      <div className="mt-4 space-y-2">
        <p className="text-sm font-medium text-gray-700">
          Fichiers ajoutés ({autres.length})
        </p>

        {autres.map((fichier, index) => (
          <div
            key={`${fichier.name}-${index}`}
            className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white px-3 py-2"
          >
            <span className="min-w-0 truncate text-xs text-gray-700">
              {fichier.name}
            </span>

            <button
              type="button"
              className="shrink-0 text-xs font-semibold text-red-600 hover:text-red-700"
              onClick={() =>
                setAutres((previous) =>
                  previous.filter((_, i) => i !== index)
                )
              }
            >
              Retirer
            </button>
          </div>
        ))}
      </div>
    )}
  </div>
</div>

                {/* Confirmation */}
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-4">
                  <p className="text-sm leading-6 text-emerald-800">
                    En déposant cette demande, vous certifiez l’exactitude
                    des informations fournies et acceptez leur traitement
                    par la CAPH-CI pour l’étude de votre adhésion.
                  </p>
                </div>

                {/* Actions */}
                <div className="flex flex-col-reverse gap-4 border-t border-gray-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={previousStep}
                      className="min-h-11 rounded-lg border border-gray-300 bg-white px-6 py-3 font-semibold text-gray-700 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
                    >
                      ← Précédent
                    </Button>

                    <LinkButton
                      to="/adhesion"
                      variant="secondary"
                      className="min-h-11 rounded-lg border border-gray-200 bg-gray-50 px-6 py-3 text-center font-medium text-gray-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                    >
                      Annuler
                    </LinkButton>
                  </div>

                  <Button
                    type="submit"
                    loading={deposer.isPending}
                    className="min-h-12 rounded-lg bg-orange-600 px-7 py-3 font-semibold text-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-orange-700 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2"
                  >
                    {deposer.isPending ? 'Envoi en cours…' : 'Déposer ma demande →'}
                  </Button>
                </div>
              </div>
            </section>
          )}
        </form>
      </main>
    </div>
  );
}