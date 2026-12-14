
import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api } from '../../api';
import type { SuiviDossier } from '../../types';
import { EMAIL } from '../../lib/adhesion';
import { formatDate, formatDateTime } from '../../lib/format';
import { usePageTitle } from '../../lib/usePageTitle';
import { Alert } from '../../ui/Alert';
import { ACCEPT, checkFile } from '../../ui/Attachments';
import { Button, LinkButton } from '../../ui/Button';
import { TextAreaField, TextField } from '../../ui/Field';
import PageHero from '../../components/PageHero';

type Statut = SuiviDossier['statut'];

const ETAPES: { statuts: Statut[]; libelle: string }[] = [
  { statuts: ['DEMANDE_RECUE'], libelle: 'Demande reçue' },
  {
    statuts: ['VERIFICATION', 'COMPLEMENT_DEMANDE'],
    libelle: 'Vérification du dossier',
  },
  { statuts: ['VALIDATION_EN_COURS'], libelle: 'Validation en cours' },
  { statuts: ['DECISION_COMMUNIQUEE'], libelle: 'Décision' },
];

const EXPLICATIONS: Record<
  Statut,
  { texte: string; suite: string | null }
> = {
  DEMANDE_RECUE: {
    texte:
      'Votre demande a bien été enregistrée. Elle attend d’être prise en charge par le service des adhésions de la CAPH-CI.',
    suite:
      'Un gestionnaire va vérifier vos informations et vos pièces justificatives.',
  },
  VERIFICATION: {
    texte:
      'Un gestionnaire des adhésions vérifie vos informations et les pièces jointes à votre dossier.',
    suite:
      'Si tout est complet, le dossier passe en validation. S’il manque un élément, vous serez prévenu par e-mail.',
  },
  COMPLEMENT_DEMANDE: {
    texte:
      'L’étude de votre dossier est suspendue : il manque des éléments. Envoyez-les ci-dessous pour qu’elle reprenne.',
    suite:
      'Dès réception de votre complément, le dossier repasse en vérification.',
  },
  VALIDATION_EN_COURS: {
    texte:
      'Votre dossier est complet. Il est soumis à la décision de la CAPH-CI.',
    suite: 'La décision vous sera communiquée par e-mail.',
  },
  DECISION_COMMUNIQUEE: {
    texte: 'La CAPH-CI a rendu sa décision sur votre demande.',
    suite: null,
  },
};

export function TrackPage() {
  usePageTitle('Suivre mon dossier');

  const [f, setF] = useState({
    numeroDossier: '',
    email: '',
  });

  const [errors, setErrors] = useState<{
    numeroDossier?: string;
    email?: string;
  }>({});

  const [message, setMessage] = useState('');
  const [fichiers, setFichiers] = useState<File[]>([]);
  const [complementErreur, setComplementErreur] = useState<string | null>(
    null,
  );

  // Recherche du dossier
  const suivi = useMutation<SuiviDossier, Error>({
    mutationFn: () =>
      api.trackMembershipRequest({
        numeroDossier: f.numeroDossier.trim(),
        email: f.email.trim().toLowerCase(),
      }),
  });

  // Envoi des pièces complémentaires
  const complement = useMutation<SuiviDossier, Error>({
    mutationFn: () =>
      api.submitMembershipComplement({
        numeroDossier: f.numeroDossier.trim(),
        email: f.email.trim().toLowerCase(),
        message: message.trim(),
        fichiers,
      }),
    onSuccess: () => {
      setMessage('');
      setFichiers([]);
      setComplementErreur(null);
      suivi.mutate();
    },
  });

  function submit(e: FormEvent) {
    e.preventDefault();

    const next: typeof errors = {};

    if (f.numeroDossier.trim().length < 4) {
      next.numeroDossier = 'Saisissez votre numéro de dossier.';
    }

    if (!EMAIL.test(f.email.trim())) {
      next.email = 'Adresse e-mail invalide.';
    }

    setErrors(next);

    if (!Object.keys(next).length) {
      suivi.mutate();
    }
  }

  function envoyerComplement(e: FormEvent) {
    e.preventDefault();

    const probleme = fichiers.map((fichier) => checkFile(fichier)).find(Boolean);

    if (probleme) {
      setComplementErreur(probleme);
      return;
    }

    if (!fichiers.length && !message.trim()) {
      setComplementErreur(
        'Joignez les pièces demandées ou écrivez un message.',
      );
      return;
    }

    setComplementErreur(null);
    complement.mutate();
  }

  const d = suivi.data;

  return (
    <div className="min-h-screen bg-gray-50">
      <PageHero
        title="Suivre mon dossier"
        subtitle="Retrouvez l’état d’avancement de votre demande d’adhésion."
        breadcrumbs={[
          { label: 'Adhérer', page: 'adhesion' },
          { label: 'Suivi du dossier' },
        ]}
      />

      <main className="mx-auto max-w-4xl space-y-7 px-4 py-8 sm:px-6 sm:py-10">

        {/* Formulaire de recherche */}
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 bg-gray-50 px-5 py-6 sm:px-8">
            <h2 className="text-xl font-semibold text-gray-900">
              Rechercher mon dossier
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-600">
              Saisissez le numéro de dossier reçu par e-mail et l’adresse
              e-mail utilisée lors de votre demande.
            </p>
          </div>

          <form
            className="space-y-5 px-5 py-6 sm:px-8 sm:py-7"
            onSubmit={submit}
            noValidate
            aria-label="Rechercher mon dossier"
          >
            {suivi.isError && (
              <Alert kind="error" title="Recherche impossible">
                {suivi.error.message}
              </Alert>
            )}

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <TextField
                label="Numéro de dossier"
                required
                value={f.numeroDossier}
                error={errors.numeroDossier}
                placeholder="Exemple : CAPH-2026-000123"
                autoComplete="off"
                onChange={(e) => {
                  setF({ ...f, numeroDossier: e.target.value });
                  setErrors((previous) => ({
                    ...previous,
                    numeroDossier: undefined,
                  }));
                }}
              />

              <TextField
                label="Adresse e-mail"
                type="email"
                required
                value={f.email}
                error={errors.email}
                autoComplete="email"
                placeholder="exemple@email.com"
                onChange={(e) => {
                  setF({ ...f, email: e.target.value });
                  setErrors((previous) => ({
                    ...previous,
                    email: undefined,
                  }));
                }}
              />
            </div>

            <div className="flex justify-end border-t border-gray-100 pt-5">
              <Button type="submit" loading={suivi.isPending}>
                {suivi.isPending ? 'Recherche en cours…' : 'Voir mon dossier'}
              </Button>
            </div>
          </form>
        </section>

        {/* Résultat */}
        {d && (
          <div className="space-y-6" aria-live="polite">

            {/* Informations générales */}
            <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
              <div className="border-b border-gray-200 px-5 py-6 sm:px-8">
                <p className="text-sm font-medium text-gray-500">
                  Numéro de dossier
                </p>

                <h2 className="mt-1 break-all text-xl font-semibold text-gray-900">
                  {d.numeroDossier}
                </h2>

                <span className="mt-3 inline-flex rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
                  {d.statutLibelle}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-5 px-5 py-6 sm:grid-cols-2 sm:px-8">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                    Demandeur
                  </p>
                  <p className="mt-1 font-medium text-gray-900">
                    {d.demandeur}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                    Type de demande
                  </p>
                  <p className="mt-1 font-medium text-gray-900">
                    {d.nature === 'RENOUVELLEMENT'
                      ? 'Renouvellement d’adhésion'
                      : 'Première adhésion'}
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    {d.typeDemandeur === 'PERSONNE_MORALE'
                      ? 'Organisation (OPH)'
                      : 'Personne physique'}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                    Date de dépôt
                  </p>
                  <p className="mt-1 font-medium text-gray-900">
                    {formatDate(d.createdAt)}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                    Dernière mise à jour
                  </p>
                  <p className="mt-1 font-medium text-gray-900">
                    {formatDateTime(d.updatedAt)}
                  </p>
                </div>
              </div>
            </section>

            {/* Avancement */}
            <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-8">
              <h2 className="text-lg font-semibold text-gray-900">
                Avancement de votre dossier
              </h2>

              <div className="mt-6">
                <Etapes d={d} />
              </div>

              <div
                className={`mt-7 rounded-xl border p-5 ${
                  d.statut === 'COMPLEMENT_DEMANDE'
                    ? 'border-orange-200 bg-orange-50'
                    : d.decision === 'ACCEPTEE'
                      ? 'border-emerald-200 bg-emerald-50'
                      : d.decision === 'REFUSEE'
                        ? 'border-red-200 bg-red-50'
                        : 'border-blue-200 bg-blue-50'
                }`}
                role="status"
              >
                <p className="font-semibold text-gray-900">
                  État actuel : {d.statutLibelle}
                </p>

                <p className="mt-2 text-sm leading-6 text-gray-700">
                  {EXPLICATIONS[d.statut].texte}
                </p>

                {EXPLICATIONS[d.statut].suite && (
                  <p className="mt-3 text-sm leading-6 text-gray-700">
                    <strong>Prochaine étape :</strong>{' '}
                    {EXPLICATIONS[d.statut].suite}
                  </p>
                )}
              </div>
            </section>

            {/* Décision */}
            {d.decision && (
              <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-8">
                <Alert
                  kind={d.decision === 'ACCEPTEE' ? 'success' : 'error'}
                  title={
                    d.decision === 'ACCEPTEE'
                      ? 'Adhésion acceptée'
                      : 'Demande non retenue'
                  }
                >
                  {d.decision === 'ACCEPTEE'
                    ? 'Bienvenue à la CAPH-CI ! Les informations relatives à votre accès à l’espace membres vous seront communiquées par e-mail.'
                    : d.motifDecision || 'Aucun motif communiqué.'}
                </Alert>
              </section>
            )}

            {/* Complément demandé */}
            {d.statut === 'COMPLEMENT_DEMANDE' && (
              <section className="overflow-hidden rounded-2xl border border-orange-200 bg-white shadow-sm">
                <div className="border-b border-orange-100 bg-orange-50 px-5 py-6 sm:px-8">
                  <h2 className="text-lg font-semibold text-gray-900">
                    Complément demandé
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-gray-700">
                    La CAPH-CI a besoin d’informations ou de documents
                    supplémentaires pour poursuivre l’étude de votre dossier.
                  </p>
                </div>

                <form
                  className="space-y-5 px-5 py-6 sm:px-8"
                  onSubmit={envoyerComplement}
                  noValidate
                >
                  <div className="rounded-lg border border-orange-200 bg-orange-50/50 p-4">
                    <p className="text-sm leading-6 text-gray-800">
                      {d.complementDemande}
                    </p>
                  </div>

                  {complementErreur && (
                    <p
                      className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
                      role="alert"
                    >
                      {complementErreur}
                    </p>
                  )}

                  {complement.isError && (
                    <Alert kind="error" title="Envoi impossible">
                      {complement.error.message}
                    </Alert>
                  )}

                  <div>
                    <label
                      className="mb-2 block text-sm font-medium text-gray-800"
                      htmlFor="compl-pieces"
                    >
                      Pièces à joindre
                    </label>

                    <input
                      id="compl-pieces"
                      className="block w-full cursor-pointer rounded-lg border border-gray-300 bg-gray-50 text-sm text-gray-600 file:mr-3 file:cursor-pointer file:border-0 file:bg-orange-50 file:px-3 file:py-2.5 file:text-sm file:font-medium file:text-orange-700 hover:file:bg-orange-100"
                      type="file"
                      multiple
                      accept={ACCEPT}
                      onChange={(e) =>
                        setFichiers(Array.from(e.target.files ?? []))
                      }
                    />

                    {fichiers.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {fichiers.map((fichier, index) => (
                          <div
                            key={`${fichier.name}-${index}`}
                            className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2"
                          >
                            <span className="min-w-0 truncate text-xs text-gray-700">
                              {fichier.name}
                            </span>

                            <button
                              type="button"
                              className="shrink-0 text-xs font-semibold text-red-600 hover:text-red-700"
                              onClick={() =>
                                setFichiers((previous) =>
                                  previous.filter((_, i) => i !== index),
                                )
                              }
                            >
                              Retirer
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <p className="mt-2 text-xs text-gray-500">
                      Formats acceptés : PDF, Word ou image.
                    </p>
                  </div>

                  <TextAreaField
                    label="Message"
                    rows={3}
                    value={message}
                    placeholder="Ajoutez une précision si nécessaire..."
                    onChange={(e) => setMessage(e.target.value)}
                  />

                  <div className="flex justify-end border-t border-gray-100 pt-5">
                    <Button type="submit" loading={complement.isPending}>
                      {complement.isPending
                        ? 'Envoi en cours…'
                        : 'Envoyer le complément'}
                    </Button>
                  </div>
                </form>
              </section>
            )}

            {/* Pièces transmises */}
            <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-8">
              <h2 className="text-lg font-semibold text-gray-900">
                Pièces transmises
              </h2>

              {d.pieces.length > 0 ? (
                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {d.pieces.map((piece, index) => (
                    <div
                      key={`${piece.nomFichier}-${index}`}
                      className="flex min-w-0 items-start gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                        <svg
                          viewBox="0 0 24 24"
                          className="h-5 w-5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          aria-hidden="true"
                        >
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <path d="M14 2v6h6M8 13h8M8 17h8" />
                        </svg>
                      </div>

                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900">
                          {piece.typePiece}
                        </p>
                        <p className="mt-1 break-all text-xs text-gray-600">
                          {piece.nomFichier}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                          Ajouté le {formatDate(piece.createdAt)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-4 rounded-lg bg-gray-50 px-4 py-5 text-sm text-gray-500">
                  Aucune pièce transmise pour le moment.
                </p>
              )}
            </section>

            {/* Information */}
            <div className="rounded-xl border border-gray-200 bg-gray-50 px-5 py-4">
              <p className="text-sm leading-6 text-gray-600">
                La réception d’un dossier ne vaut pas admission : seules les
                instances compétentes de la CAPH-CI décident.
              </p>
            </div>
          </div>
        )}

        <div className="flex justify-start border-t border-gray-200 pt-5">
          <LinkButton to="/adherer" variant="secondary">
            Retour à la page d’adhésion
          </LinkButton>
        </div>
      </main>
    </div>
  );
}

/** Frise des quatre étapes du traitement du dossier. */
function Etapes({ d }: { d: SuiviDossier }) {
  const courante = ETAPES.findIndex((etape) =>
    etape.statuts.includes(d.statut),
  );

  const termine = d.statut === 'DECISION_COMMUNIQUEE';

  const dateDe = (i: number) =>
    i === 0
      ? d.createdAt
      : i === 3
        ? d.dateDecision ?? d.updatedAt
        : i === courante
          ? d.updatedAt
          : undefined;

  return (
    <ol className="space-y-5" aria-label="Avancement du dossier">
      {ETAPES.map((etape, i) => {
        const etat =
          i < courante || (termine && i === courante)
            ? 'faite'
            : i === courante
              ? 'en-cours'
              : 'a-venir';

        const libelle =
          i === 3 && d.decision
            ? d.decision === 'ACCEPTEE'
              ? 'Adhésion acceptée'
              : 'Demande non retenue'
            : etape.libelle;

        const date = etat !== 'a-venir' ? dateDe(i) : undefined;

        return (
          <li key={etape.libelle} className="flex gap-4">
            <div className="flex flex-col items-center">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                  etat === 'faite'
                    ? d.decision === 'REFUSEE' && i === 3
                      ? 'bg-red-100 text-red-700'
                      : 'bg-emerald-100 text-emerald-700'
                    : etat === 'en-cours'
                      ? 'bg-orange-100 text-orange-700 ring-4 ring-orange-50'
                      : 'bg-gray-100 text-gray-400'
                }`}
              >
                {etat === 'faite'
                  ? d.decision === 'REFUSEE' && i === 3
                    ? '×'
                    : '✓'
                  : i + 1}
              </span>

              {i !== ETAPES.length - 1 && (
                <span
                  className={`mt-2 min-h-7 w-0.5 flex-1 ${
                    etat === 'faite' ? 'bg-emerald-200' : 'bg-gray-200'
                  }`}
                />
              )}
            </div>

            <div className="min-w-0 flex-1 pb-2">
              <p
                className={`text-sm font-semibold ${
                  etat === 'a-venir' ? 'text-gray-400' : 'text-gray-900'
                }`}
              >
                {libelle}
              </p>

              <p className="mt-1 text-xs text-gray-500">
                {etat === 'faite' &&
                  (date ? `Terminée le ${formatDate(date)}` : 'Terminée')}

                {etat === 'en-cours' &&
                  (d.statut === 'COMPLEMENT_DEMANDE'
                    ? 'Complément demandé — action de votre part'
                    : `En cours${date ? ` depuis le ${formatDate(date)}` : ''}`)}

                {etat === 'a-venir' && 'À venir'}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
