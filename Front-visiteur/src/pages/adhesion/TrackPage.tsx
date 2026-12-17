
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
  const [resultOpen, setResultOpen] = useState(false);

  const suivi = useMutation<SuiviDossier, Error>({
    mutationFn: () =>
      api.trackMembershipRequest({
        numeroDossier: f.numeroDossier.trim(),
        email: f.email.trim().toLowerCase(),
      }),
    onSuccess: () => setResultOpen(true),
  });
  const [message, setMessage] = useState('');
  const [fichiers, setFichiers] = useState<File[]>([]);
  const [complementErreur, setComplementErreur] = useState<string | null>(
    null,
  );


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
  <div className="bg-[#F5F7F6]">
      <PageHero
        title="Suivre mon dossier"
        subtitle="Retrouvez l’état d’avancement de votre demande d’adhésion."
        breadcrumbs={[
          { label: 'Adhérer', page: 'adhesion' },
          { label: 'Suivi du dossier' },
        ]}
      />

      <main className="mx-auto max-w-5xl space-y-7 px-4 py-10 sm:px-6 sm:py-14">

        {/* Formulaire de recherche */}
        <section className="overflow-hidden rounded-2xl border border-[#E8E5DF] bg-white shadow-sm">
          <div className="flex items-center gap-4 border-b border-orange-100 bg-[#FFF4E8] px-4 py-4 sm:px-5">

            <div>
              <h2 className="text-xl font-bold text-[#00552F] sm:text-2xl">
                Rechercher mon dossier
              </h2>
              <p className="mt-1 text-sm leading-6 text-gray-700">
                Saisissez le numéro de dossier reçu par e-mail et l’adresse utilisée lors de votre demande.
              </p>
            </div>
          </div>

          <form
            className="space-y-6 px-5 py-7 sm:px-8 sm:py-8"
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

            <div className="flex flex-col gap-4 border-t border-gray-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-gray-600">
                Renseignez les informations utilisées lors de votre demande d’adhésion.
              </p>

              <button
                type="submit"
                disabled={suivi.isPending}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#F56600] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#DD5900] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {suivi.isPending ? 'Recherche en cours…' : 'Voir mon dossier'}
                {!suivi.isPending && <span aria-hidden="true">→</span>}
              </button>
            </div>
          </form>
        </section>


      
{/* Résultat dans une fenêtre modale */}
{d && resultOpen && (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-5"
    role="presentation"
    onMouseDown={(e) => {
      if (e.target === e.currentTarget) setResultOpen(false);
    }}
  >
    <div
      className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="suivi-modal-title"
    >
      {/* En-tête */}
      <div className="flex shrink-0 items-center justify-between border-b border-gray-200 px-5 py-3 sm:px-7">
        <div>
          <h2
            id="suivi-modal-title"
            className="mt-1 text-xl font-bold text-[#00552F] sm:text-2xl"
          >
            Résultat du suivi
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setResultOpen(false)}
          aria-label="Fermer"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-[#F56600] text-xl font-semibold text-gray-800 transition hover:bg-orange-50"
        >
          ×
        </button>
      </div>

      {/* Contenu défilant */}
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">

        {/* Statut du dossier */}
        <section className="rounded-xl border border-emerald-200 bg-[#F56600] px-4 py-4 sm:px-5">
          <p className="text-sm font-semibold text-white">
            Numéro de dossier
          </p>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <h3 className="break-all text-xl font-extrabold text-white">
              {d.numeroDossier}
            </h3>

            <span className="rounded-full bg-[#00783E] px-3 py-1.5 text-xs font-bold text-white">
              {d.statutLibelle}
            </span>
          </div>

          <p className="mt-3 text-sm leading-6 text-white">
            {d.decision === 'ACCEPTEE'
              ? 'Votre demande a été acceptée. Les informations relatives à votre accès à l’espace membres vous seront communiquées par e-mail.'
              : d.decision === 'REFUSEE'
                ? d.motifDecision || 'Votre demande n’a pas été retenue.'
                : EXPLICATIONS[d.statut].texte}
          </p>
        </section>

        {/* Informations générales */}
        <section className="grid grid-cols-1 gap-x-6 gap-y-4 rounded-xl border border-gray-200 px-4 py-4 sm:grid-cols-2 sm:px-5">
          <div>
            <p className="text-sm text-gray-500">Demandeur</p>
            <p className="mt-1 text-sm font-bold text-gray-900">
              {d.demandeur}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-500">Type de demande</p>
            <p className="mt-1 text-sm font-bold text-gray-900">
              {d.nature === 'RENOUVELLEMENT'
                ? 'Renouvellement d’adhésion'
                : 'Première adhésion'}
              {' · '}
              {d.typeDemandeur === 'PERSONNE_MORALE'
                ? 'Organisation (OPH)'
                : 'Personne physique'}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-500">Date de dépôt</p>
            <p className="mt-1 text-sm font-bold text-gray-900">
              {formatDate(d.createdAt)}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-500">Dernière mise à jour</p>
            <p className="mt-1 text-sm font-bold text-gray-900">
              {formatDateTime(d.updatedAt)}
            </p>
          </div>
        </section>

        {/* Avancement */}
        <section className="px-1 py-1">
          <h2 className="text-lg font-bold text-[#00552F]">
            Avancement du dossier
          </h2>

          <div className="mt-3">
            <Etapes d={d} />
          </div>
        </section>

  

        {/* Complément demandé */}
        {d.statut === 'COMPLEMENT_DEMANDE' && (
          <section className="overflow-hidden rounded-xl border border-orange-200">
            <div className="border-b border-orange-100 bg-orange-50 px-4 py-3">
              <h2 className="text-base font-bold text-gray-900">
                Complément demandé
              </h2>
              <p className="mt-1 text-sm text-gray-700">
                La CAPH-CI a besoin d’informations ou de documents supplémentaires.
              </p>
            </div>

            <form
              className="space-y-4 p-4"
              onSubmit={envoyerComplement}
              noValidate
            >
              <div className="rounded-lg bg-orange-50 p-3 text-sm text-gray-800">
                {d.complementDemande}
              </div>

              {complementErreur && (
                <p
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600"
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
                  className="block w-full rounded-lg border border-gray-300 bg-gray-50 text-sm text-gray-600 file:mr-3 file:border-0 file:bg-orange-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-orange-700"
                  type="file"
                  multiple
                  accept={ACCEPT}
                  onChange={(e) =>
                    setFichiers(Array.from(e.target.files ?? []))
                  }
                />

                {fichiers.length > 0 && (
                  <div className="mt-2 space-y-2">
                    {fichiers.map((fichier, index) => (
                      <div
                        key={`${fichier.name}-${index}`}
                        className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 px-3 py-2"
                      >
                        <span className="min-w-0 truncate text-xs text-gray-700">
                          {fichier.name}
                        </span>

                        <button
                          type="button"
                          className="shrink-0 text-xs font-semibold text-red-600"
                          onClick={() =>
                            setFichiers((previous) =>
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

              <div className="flex justify-end border-t border-gray-100 pt-3">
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
        <section className="rounded-xl bg-[#F3F5F4] px-4 py-3 sm:px-5">
          <h2 className="text-base font-bold text-[#00552F]">
            Pièces transmises
          </h2>

          {d.pieces.length > 0 ? (
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {d.pieces.map((piece, index) => (
                <div
                  key={`${piece.nomFichier}-${index}`}
                  className="flex min-w-0 items-start gap-3 rounded-lg border border-gray-200 bg-white p-3"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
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
                    <p className="text-sm font-semibold text-gray-900">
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
            <p className="mt-1 text-sm text-gray-600">
              Aucune pièce transmise pour le moment.
            </p>
          )}
        </section>

        {/* Information */}
        <p className="px-1 text-xs leading-5 text-gray-500">
          La réception d’un dossier ne vaut pas admission : seules les instances compétentes de la CAPH-CI décident.
        </p>
      </div>

      {/* Pied de fenêtre */}
      <div className="flex shrink-0 justify-end border-t border-gray-100 px-5 py-3 sm:px-7">
        <button
          type="button"
          onClick={() => setResultOpen(false)}
          className="rounded-lg bg-[#F56600] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#DD5900]"
        >
          Fermer
        </button>
      </div>
    </div>
  </div>
)}


        <div className="flex justify-start border-t border-gray-200 pt-5">
  <LinkButton
  to="/adherer"
  variant="ghost"
  className="!h-auto !min-h-0 !border-0 !bg-transparent !px-0 !py-1 !text-sm !font-semibold !text-[#006B35] !shadow-none hover:!text-[#00552F] hover:!underline"
>
  ← Retour à la page d’adhésion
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
    <ol className="space-y-3" aria-label="Avancement du dossier">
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
          <li key={etape.libelle} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
          
  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${etat === 'faite'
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
                  className={`mt-2 min-h-7 w-0.5 flex-1 ${etat === 'faite' ? 'bg-emerald-200' : 'bg-gray-200'
                    }`}
                />
              )}
            </div>

            <div className="min-w-0 flex-1 pb-2">
              <p
                className={`text-sm font-semibold ${etat === 'a-venir' ? 'text-gray-400' : 'text-gray-900'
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
