import { useState } from 'react';
import PageHero from '../components/PageHero';
import { useNavigation } from '../context/NavigationContext';
import QueryState from '../components/QueryState';
import { useDomains, useDomain } from '../hooks/queries';
import type { Domain, ApiDomainDetail } from '../types';
import {
  Scale,
  BriefcaseBusiness,
  GraduationCap,
  HeartPulse,
  Accessibility,
  MonitorSmartphone,
  HandHeart,
  UsersRound,
} from 'lucide-react';
const domainIcons = {
  droits: Scale,
  emploi: BriefcaseBusiness,
  education: GraduationCap,
  sante: HeartPulse,
  accessibilite: Accessibility,
  numerique: MonitorSmartphone,
  paix: HandHeart,
  developpement: UsersRound,
};


type Props = { detail?: boolean };

function ActionsPageContent({
  detail,
  domains,
  domainDetail,
}: Props & {
  domains: Domain[];
  domainDetail?: ApiDomainDetail;
}) {  
  const { navigate } = useNavigation();
const selectedDomain = domainDetail;

const SelectedIcon = domains.find(
  (d) => d.slug === domainDetail?.slug
)?.icon ?? Scale;


if (detail && selectedDomain) {
  return (
    <>
     <PageHero
  title={selectedDomain.titre}
  subtitle={selectedDomain.resume ?? ''}
  breadcrumbs={[
    { label: 'Nos actions', page: 'actions' },
    { label: selectedDomain.titre },
  ]}
/>

     
<section className="bg-white py-12 sm:py-16">
  <div className="mx-auto max-w-6xl px-4 sm:px-6">
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-12">

      {/* Présentation du domaine */}
      <div>
        <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#E3702C]">
          Notre engagement
        </p>

        <h2 className="mt-2 text-2xl font-extrabold leading-tight text-[#1A1A1A]">
          Présentation du domaine
        </h2>

      {domainDetail?.contenu ? (
  <p className="mt-5 max-w-4xl whitespace-pre-line text-[15px] leading-[2.25] text-[#444444]">
    {domainDetail.contenu}
  </p>
        ) : (
          <p className="mt-5 text-sm leading-7 text-slate-500">
            La présentation détaillée de ce domaine sera prochainement
            disponible.
          </p>
        )}
      </div>

      {/* Encadré partenaire */}
      <aside className="w-full rounded-2xl bg-[#00502F] p-6 text-white lg:w-[280px]">
        

        <p className="mt-5 text-sm leading-7 text-white/85">
          {domainDetail.resume ??
  'Découvrez nos actions en faveur de l’inclusion.'}
        </p>

        <button
          type="button"
          onClick={() => navigate('partner')}
          className="mt-6 w-full rounded-lg bg-[#F36C00] px-4 py-3 text-sm font-extrabold text-white transition-colors hover:bg-[#D95E00]"
        >
          Devenir partenaire
        </button>
      </aside>

    </div>
  </div>
</section>

{/* Projets associés au domaine */}
<section className="bg-[#F8F9F7] py-12 sm:py-16">
  <div className="mx-auto max-w-6xl px-4 sm:px-6">

    <div className="mb-8">
      <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#E3702C]">
        Nos réalisations
      </p>

      <h2 className="mt-2 text-2xl font-extrabold text-[#1A1A1A]">
        Projets dans ce domaine
      </h2>

      <p className="mt-2 text-sm text-slate-600">
        Découvrez les projets menés par la CAPH-CI dans ce domaine.
      </p>
    </div>

    {domainDetail.projets?.length ? (
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {domainDetail.projets.map((projet) => (
         <article
  key={projet.slug}
  onClick={() => navigate('project-detail', projet.slug)}
  role="link"
  tabIndex={0}
  onKeyDown={(e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      navigate('project-detail', projet.slug);
    }
  }}
  className="cursor-pointer overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-md"
>
            <div className="aspect-[16/9] overflow-hidden bg-gray-100">
              {projet.imageUrl ? (
                <img
                  src={projet.imageUrl}
                  alt={projet.titre}
                  className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-gray-400">
                  Image non disponible
                </div>
              )}
            </div>

            <div className="p-5">
              <h3 className="text-base font-bold text-gray-900">
                {projet.titre}
              </h3>

              <p className="mt-2 line-clamp-3 text-sm leading-6 text-gray-600">
                {projet.resume || 'Aucune description disponible pour ce projet.'}
              </p>
            </div>
          </article>
        ))}
      </div>
    ) : (
      <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-10 text-center">
        <p className="text-sm text-gray-500">
          Aucun projet n’est actuellement associé à ce domaine.
        </p>
      </div>
    )}

  </div>
</section>
 {/* Actualités associées au domaine */}
<section className="bg-white py-12 sm:py-16">
  <div className="mx-auto max-w-6xl px-4 sm:px-6">
    <div className="mb-8">
      <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#E3702C]">
        À la une
      </p>

      <h2 className="mt-2 text-2xl font-extrabold text-[#1A1A1A]">
        Actualités de ce domaine
      </h2>

      <p className="mt-2 text-sm text-slate-600">
        Retrouvez les dernières informations et actualités liées à ce domaine.
      </p>
    </div>
{domainDetail?.actualites?.length ? (
  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
    {domainDetail.actualites.map((actualite) => (
     <article
  key={actualite.slug}
  onClick={() => navigate('news-detail', actualite.slug)}
  role="link"
  tabIndex={0}
  onKeyDown={(e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      navigate('news-detail', actualite.slug);
    }
  }}
  className="cursor-pointer overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-md"
>
        {/* Image */}
        <div className="aspect-[16/9] overflow-hidden bg-gray-100">
          {actualite.imageUrl ? (
            <img
              src={actualite.imageUrl}
              alt={actualite.texteAlternatif || actualite.titre}
              className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-gray-400">
              Image non disponible
            </div>
          )}
        </div>

        <div className="p-5">
          {/* Catégorie et date */}
          <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-green-50 px-3 py-1 font-semibold text-green-700">
              {actualite.categorie?.libelle || 'Actualité'}
            </span>

            <span className="text-gray-500">
              {new Date(actualite.datePublication).toLocaleDateString(
                'fr-FR',
                {
                  day: '2-digit',
                  month: 'long',
                  year: 'numeric',
                }
              )}
            </span>
          </div>

          {/* Titre */}
          <h3 className="text-base font-bold text-gray-900">
            {actualite.titre}
          </h3>

          {/* Résumé */}
          <p className="mt-2 line-clamp-3 text-sm leading-6 text-gray-600">
            {actualite.resume ||
              'Aucun résumé disponible pour cette actualité.'}
          </p>
        </div>
      </article>
    ))}
  </div>
) : (
  <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 px-6 py-10 text-center">
    <p className="text-sm text-gray-500">
      Aucune actualité n’est actuellement associée à ce domaine.
    </p>
  </div>
)}
  </div>
</section>


    </>
  );
}


  return (
    <>
      <PageHero
        title="Nos domaines d'action"
        subtitle="Des actions concrètes pour une inclusion durable : agir sur les obstacles, valoriser les capacités et ouvrir davantage d’opportunités."
        breadcrumbs={[{ label: 'Nos actions' }]}
      />
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
     
{domains.map((d, i) => {
  const Icon = domainIcons[d.id as keyof typeof domainIcons] ?? Scale;

  return (
    <button
      key={d.id}
      onClick={() => {
        navigate('action-detail', d.slug);
      }}
      className="group text-left p-6 rounded-xl border border-slate-200 hover:border-blue-300 hover:shadow-md transition-all bg-white"
    >
      <div className="text-blue-600 mb-3" aria-hidden="true">
        <Icon size={32} strokeWidth={1.8} />
      </div>

      <div className="text-xs text-blue-600 font-bold mb-2 font-display tracking-wider">
        DOMAINE 0{i + 1}
      </div>

      <h3 className="font-bold text-slate-900 font-display mb-3">
        {d.title}
      </h3>

      <p className="text-slate-500 text-xs leading-relaxed mb-4">
        {d.description}
      </p>

      <span className="text-blue-600 text-xs font-semibold group-hover:underline">
        Découvrir ce domaine →
      </span>
    </button>
  );
})}

          </div>

          {/* CTA */}
          <div className="mt-16 bg-slate-50 rounded-2xl p-10 text-center">
            <h2 className="text-2xl font-bold text-slate-900 font-display mb-4">Vous souhaitez vous engager ?</h2>
            <p className="text-slate-600 mb-6 max-w-xl mx-auto text-sm">Que ce soit en tant que partenaire technique, financier ou bénévole, votre soutien peut transformer la vie de milliers de personnes handicapées en Côte d'Ivoire.</p>
            <div className="flex gap-3 justify-center flex-wrap">
              <button onClick={() => navigate('partner')} className="px-5 py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors text-sm">Devenir partenaire</button>
              <button onClick={() => navigate('donate')} className="px-5 py-2.5 border border-blue-600 text-blue-600 rounded-lg font-medium hover:bg-blue-50 transition-colors text-sm">Faire un don</button>
              <button onClick={() => navigate('contact')} className="px-5 py-2.5 border border-slate-300 text-slate-700 rounded-lg font-medium hover:border-slate-400 transition-colors text-sm">Nous contacter</button>
            </div>
          </div>
        </div>
      </section>
     
    </>
  );
}

export default function ActionsPage({ detail }: Props) {
  const { selectedId } = useNavigation();

  const qDomains = useDomains();
  const qDomain = useDomain(detail ? selectedId ?? '' : '');

  if (detail) {
    return (
      <QueryState queries={[qDomains, qDomain]}>
        {() => (
          <ActionsPageContent
            detail
            domains={qDomains.data ?? []}
            domainDetail={qDomain.data}
          />
        )}
      </QueryState>
    );
  }

  return (
    <QueryState queries={[qDomains]}>
      {() => (
        <ActionsPageContent
          domains={qDomains.data ?? []}
        />
      )}
    </QueryState>
  );
}
