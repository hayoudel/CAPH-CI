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

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid lg:grid-cols-3 gap-10">

            {/* Contenu principal */}
            <div className="lg:col-span-2 space-y-8">

              {/* Présentation du domaine */}
              <div>
                <div className="text-blue-600 mb-4" aria-hidden="true">
                  <SelectedIcon size={48} strokeWidth={1.8} />
                </div>

                {selectedDomain.contenu && (
                  <>
                    <h2 className="text-2xl font-bold text-slate-900 font-display mb-4">
                      Présentation du domaine
                    </h2>

                    <p className="text-slate-600 text-sm leading-relaxed whitespace-pre-line">
                      {selectedDomain.contenu}
                    </p>
                  </>
                )}
              </div>

              {/* Projets */}
              <div>
                <h2 className="text-xl font-bold text-slate-900 font-display mb-4">
                  Projets dans ce domaine
                </h2>

                <div className="space-y-3">
                  {selectedDomain.projets?.length ? (
                    selectedDomain.projets.map((project) => (
                      <div
                        key={project.id}
                        className="flex gap-4 p-4 rounded-lg border border-slate-200"
                      >
                        {project.imageUrl && (
                          <img
                            src={project.imageUrl}
                            alt={project.titre}
                            className="w-16 h-12 object-cover rounded flex-shrink-0"
                          />
                        )}

                        <div className="min-w-0">
                          <h3 className="font-semibold text-slate-900 text-sm">
                            {project.titre}
                          </h3>

                          {project.resume && (
                            <p className="text-slate-500 text-xs mt-1">
                              {project.resume}
                            </p>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-slate-400 text-sm">
                      Aucun projet associé actuellement.
                    </p>
                  )}
                </div>
              </div>

              {/* Actualités */}
              <div>
                <h2 className="text-xl font-bold text-slate-900 font-display mb-4">
                  Actualités de ce domaine
                </h2>

                <div className="grid sm:grid-cols-2 gap-5">
                  {selectedDomain.actualites?.length ? (
                    selectedDomain.actualites.map((news) => (
                      <article
                        key={news.id}
                        className="border border-slate-200 rounded-xl overflow-hidden"
                      >
                        {news.imageUrl && (
                          <img
                            src={news.imageUrl}
                            alt={news.texteAlternatif ?? news.titre}
                            className="w-full h-44 object-cover"
                          />
                        )}

                        <div className="p-4">
                          <span className="text-xs text-blue-600 font-semibold">
                            {news.categorie.libelle}
                          </span>

                          <h3 className="font-bold text-slate-900 mt-2">
                            {news.titre}
                          </h3>

                          {news.resume && (
                            <p className="text-sm text-slate-500 mt-2">
                              {news.resume}
                            </p>
                          )}

                          <p className="text-xs text-slate-400 mt-3">
                            {new Date(news.datePublication).toLocaleDateString('fr-FR')}
                          </p>
                        </div>
                      </article>
                    ))
                  ) : (
                    <p className="text-slate-400 text-sm">
                      Aucune actualité publiée dans ce domaine.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Colonne latérale */}
            <div>
              <div className="sticky top-24 space-y-5">
                <div className="p-5 rounded-xl bg-blue-600 text-white">
                  <h3 className="font-bold font-display mb-3">
                    Nos actions
                  </h3>
                  <p className="text-blue-100 text-sm leading-relaxed">
                    {selectedDomain.resume ??
                      'Découvrez nos actions en faveur de l’inclusion.'}
                  </p>
                </div>

                <div className="p-5 rounded-xl border border-slate-200 space-y-3">
                  <h3 className="font-bold font-display text-slate-900">
                    Vous souhaitez agir ?
                  </h3>

                  <button
                    onClick={() => navigate('partner')}
                    className="w-full py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors"
                  >
                    Devenir partenaire
                  </button>

                  <button
                    onClick={() => navigate('donate')}
                    className="w-full py-2.5 border border-blue-600 text-blue-600 rounded-lg text-sm font-medium hover:bg-blue-50 transition-colors"
                  >
                    Faire un don
                  </button>

                  <button
                    onClick={() => navigate('contact')}
                    className="w-full py-2.5 border border-slate-200 text-slate-600 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors"
                  >
                    Nous contacter
                  </button>
                </div>
              </div>
            </div>

          </div>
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
