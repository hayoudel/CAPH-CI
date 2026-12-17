
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api';
import type { PiecesAdhesion } from '../../types';
import { usePageTitle } from '../../lib/usePageTitle';
import { Alert } from '../../ui/Alert';
import { Link } from 'react-router-dom';
import { Spinner } from '../../ui/Spinner';
import PageHero from '../../components/PageHero';

export const usePiecesAdhesion = () =>
  useQuery<PiecesAdhesion>({
    queryKey: ['adhesion', 'pieces'],
    queryFn: () => api.membershipPieces(),
    staleTime: 3_600_000,
  });

function Pieces({
  titre,
  pieces,
}: {
  titre: string;
  pieces: PiecesAdhesion[keyof PiecesAdhesion];
}) {
  return (
    <div className="mb-6 last:mb-0">
      <h3 className="mb-3 border-l-4 border-orange-500 pl-4 text-lg font-bold text-emerald-900">
        {titre}
      </h3>

      <ul className="space-y-3">
        {pieces.map((p) => (
          <li
            key={p.libelle}
            className="flex items-start gap-3 text-sm leading-6 text-slate-700"
          >
            <span className="mt-0.5 text-orange-500">●</span>
            <span>
              {p.libelle}{' '}
              <span className="text-slate-500">
                ({p.obligatoire ? 'obligatoire' : 'si disponible'})
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AdhesionInfoPage() {
  usePageTitle('Adhérer à la CAPH-CI');

  const pieces = usePiecesAdhesion();

  const etapes = [
    {
      numero: '01',
      description:
        'Vous déposez le formulaire et les pièces : vous recevez un numéro de dossier par e-mail.',
    },
    {
      numero: '02',
      description:
        'Le service des adhésions vérifie le dossier ; il peut vous demander un complément.',
    },
    {
      numero: '03',
      description:
        "La décision vous est communiquée par e-mail. Si elle est favorable, les comptes de l’espace membres sont créés et vous recevez une invitation.",
    },
  ];

  return (
 <main className="min-h-screen bg-[#f5f7f5]">

  {/* Hero pleine largeur */}
  <PageHero
    title="Conditions d’adhésion"
    subtitle="Découvrez les conditions, les profils éligibles et les démarches nécessaires pour rejoindre la CAPH-CI et contribuer à la défense des droits des personnes handicapées en Côte d’Ivoire."
    breadcrumbs={[
      { label: 'Adhérer', page: "adhesion" },
      { label: 'Conditions d’adhésion' },
    ]}
  />

  {/* Contenu centré */}
  <div className="mx-auto max-w-7xl px-4 pb-8 pt-8 sm:px-6 lg:px-8">

    {/* Bloc principal */}
    <section className="mb-6 rounded-xl border border-orange-100 bg-white p-5 shadow-sm">
      <div className="grid grid-cols-1 items-center gap-5 lg:grid-cols-[2fr_1fr]">

        {/* Partie gauche */}
        <div>
          <h1 className="text-lg font-bold text-emerald-900 sm:text-xl">
            Prêt à rejoindre la Coordination ?
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            L’adhésion est ouverte aux organisations et aux personnes physiques
            <br />
            engagées dans la promotion des droits des personnes handicapées.
          </p>

          <p className="mt-3 text-sm font-bold text-slate-800">
            Qui peut adhérer ?
          </p>

          <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-slate-600">
            <li className="flex items-start gap-2">
              <span className="text-orange-500">●</span>
              Organisations de personnes handicapées (OPH)
            </li>
            <li className="flex items-start gap-2">
              <span className="text-orange-500">●</span>
              Personnes handicapées
            </li>
            <li className="flex items-start gap-2">
              <span className="text-orange-500">●</span>
              Parents ou tuteurs
            </li>
            <li className="flex items-start gap-2">
              <span className="text-orange-500">●</span>
              Personnes engagées pour la cause
            </li>
          </ul>
        </div>

        {/* Partie droite : boutons */}
        <div className="flex flex-nowrap items-center gap-3 lg:justify-end">
          <Link
            to="/adherer/demande"
            className="inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-lg border-2 border-orange-600 bg-orange-500 px-4 py-2.5 text-sm font-bold !text-white transition hover:bg-orange-600"
          >
            Déposer ma demande
          </Link>

          <Link
            to="/adherer/suivi"
            className="inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-lg border-2 border-emerald-700 bg-white px-4 py-2.5 text-sm font-bold text-emerald-800 transition hover:bg-emerald-50"
          >
            Suivre mon dossier
          </Link>
        </div>

      </div>
    </section>

        {/* Conditions d'adhésion */}
        <section className="mb-14">
<div className="grid grid-cols-1 gap-4 md:grid-cols-2">
  <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
    <h3 className="text-base font-bold text-emerald-900">
      Organisation de personnes handicapées (OPH)
    </h3>

    <p className="mt-2 text-sm leading-5 text-slate-600">
      Les organisations légalement déclarées souhaitant rejoindre
      la Coordination.
    </p>

    <ul className="mt-3 space-y-2 text-sm font-semibold text-slate-800">
      <li className="flex gap-2">
        <span className="text-orange-500">●</span>
        Associations
      </li>
      <li className="flex gap-2">
        <span className="text-orange-500">●</span>
        Fédérations
      </li>
      <li className="flex gap-2">
        <span className="text-orange-500">●</span>
        Unions
      </li>
    </ul>
  </article>

  <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
    <h3 className="text-base font-bold text-emerald-900">
      Personne physique
    </h3>

    <p className="mt-2 text-sm leading-5 text-slate-600">
      Les personnes souhaitant contribuer à la défense des droits
      et à l’inclusion des personnes handicapées.
    </p>

    <ul className="mt-3 space-y-2 text-sm font-semibold text-slate-800">
      <li className="flex gap-2">
        <span className="text-orange-500">●</span>
        Personne handicapée
      </li>
      <li className="flex gap-2">
        <span className="text-orange-500">●</span>
        Parent ou tuteur
      </li>
      <li className="flex gap-2">
        <span className="text-orange-500">●</span>
        Personne engagée pour la cause
      </li>
    </ul>
  </article>
</div>
         <div className="mt-8 rounded-lg border border-orange-200 bg-orange-50 px-1 py-2">
  <p className="text-sm leading-4 text-orange-950">
    <strong>Renouvellement :</strong> une OPH déjà membre peut aussi
    demander le renouvellement de son adhésion avec son numéro
    d’adhérent.
  </p>
</div>
        </section>

        {/* Pièces et processus : deux colonnes */}
   <section className="mt-3 grid grid-cols-1 items-stretch gap-5 pt-3 lg:grid-cols-2">

  {/* Pièces justificatives */}
  <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex-1">
      <p className="text-xs font-bold uppercase tracking-[0.15em] text-orange-700">
        Documents nécessaires
      </p>

      <h2 className="mb-5 mt-2 text-xl font-bold text-slate-900">
        Pièces à préparer
      </h2>

      {pieces.isLoading && (
        <div className="flex justify-center py-6">
          <Spinner />
        </div>
      )}

      {pieces.isError && (
        <Alert kind="error" title="Chargement impossible">
          {pieces.error.message}
        </Alert>
      )}

      {pieces.data && (
        <>
          <Pieces
            titre="Organisation (OPH)"
            pieces={pieces.data.PERSONNE_MORALE}
          />

          <Pieces
            titre="Personne physique"
            pieces={pieces.data.PERSONNE_PHYSIQUE}
          />

          <div className="mt-3 border-t border-slate-200 pt-3">
            <p className="text-xs font-semibold leading-6 text-slate-500">
              PDF, Word ou image, 10 Mo au plus par fichier,
              10 fichiers au maximum.
            </p>
          </div>
        </>
      )}
    </div>
  </div>

 {/* Étude du dossier */}
<div className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
  <div className="flex-1">
    <p className="text-xs font-bold uppercase tracking-[0.15em] text-emerald-700">
      Notre processus
    </p>

    <h2 className="mb-6 mt-2 text-xl font-bold text-slate-900">
      Comment se passe l’étude du dossier ?
    </h2>

    <div className="space-y-3">
      {etapes.map((etape) => (
        <div key={etape.numero} className="flex items-start gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-500 text-xs font-bold text-white">
            {etape.numero}
          </span>

          <p className="pt-1 text-sm leading-6 text-slate-700">
            {etape.description}
          </p>
        </div>
      ))}
    </div>

    <div className="mt-5 rounded-lg bg-emerald-50 px-3 py-3">
      <p className="text-xs font-semibold leading-5 text-emerald-900">
        Suivez l’avancement à tout moment avec votre numéro de dossier
        et votre adresse e-mail.
      </p>
    </div>
  </div>

  {/* Boutons en bas de la carte */}
  <div className="mt-5 flex flex-wrap items-center gap-2  border-slate-200 pt-4">
    <Link
      to="/adherer/demande"
      className="inline-flex items-center justify-center rounded-lg border-2 border-orange-600 bg-orange-500 px-3 py-2 text-sm font-bold text-white transition hover:bg-orange-600"
    >
      Déposer ma demande
    </Link>

    <Link
      to="/adherer/suivi"
      className="inline-flex items-center justify-center rounded-lg border-2 border-emerald-700 bg-white px-3 py-2 text-sm font-bold text-emerald-800 transition hover:bg-emerald-50"
    >
      Suivre mon dossier
    </Link>

    <Link
      to="/adherer"
      className="inline-flex items-center justify-center rounded-lg border-2 border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
    >
      Retour
    </Link>
  </div>
</div>

</section>
        
      </div>
    </main>
  );
}
