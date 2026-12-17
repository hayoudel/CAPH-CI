import PageHero from '../components/PageHero';
import { useNavigation } from '../context/NavigationContext';
import QueryState from '../components/QueryState';
import {
  useResources,
  useTestimonials,
  useIndicators,
} from '../hooks/queries';

import type {
  Resource,
  Testimonial,
  Indicator,
} from '../types';



const achievements = [
  'Plus de 500 cannes anglaises et béquilles distribuées.',
  'Plus de 300 cannes blanches remises à des personnes déficientes visuelles.',
  'Plus de 20 prothèses et orthèses réalisées.',
  '200 000 masques distribués pendant la pandémie de COVID-19.',
];


function TransparencyPageContent({
  resources,
  testimonials,
  indicators,
}: {
  resources: Resource[];
  testimonials: Testimonial[];
  indicators: Indicator[];
}) {
  const { navigate } = useNavigation();
  const reports = resources.filter(resource => resource.category === 'Rapports').slice(0, 3);

  return (
    <>
      <PageHero
        title="Transparence & Impact"
        subtitle="Des résultats accessibles, des indicateurs vérifiables et une information claire sur l’utilisation de nos ressources."
        breadcrumbs={[{ label: 'Transparence & Impact' }]}
      />

      <section className="py-12 bg-white" aria-labelledby="overview-title">
        <div className="max-w-7xl mx-auto px-4">
          <div className="max-w-3xl mb-10">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700 mb-2">Notre engagement</p>
            <h2 id="overview-title" className="text-3xl font-bold text-slate-900 font-display mb-4">Rendre compte de notre action</h2>
            <p className="text-slate-600 leading-relaxed">
              La CAPH-CI publie progressivement les résultats de ses programmes, ses indicateurs d’impact et les informations financières destinées au public. Cette démarche permet à chacun de suivre les avancées, les réalisations et les ressources mobilisées en faveur de l’inclusion.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {indicators
              .filter(indicator =>
                ['MEMBRES', 'DELEGATIONS', 'ORGANISATIONS', 'ANNEE_CREATION'].includes(indicator.code)
              )
              .map(figure => (
                <div
                  key={figure.id}
                  className="rounded-xl border border-slate-200 p-5 bg-slate-50"
                >
                  <div className="text-3xl font-extrabold text-blue-700 font-display">
                    {figure.prefix}{figure.value.toLocaleString('fr-FR')}
                  </div>

                  <div className="font-semibold text-slate-900 text-sm mt-1">
                    {figure.label}
                  </div>

                  {figure.description && (
                    <div className="text-xs text-slate-500 mt-2">
                      {figure.description}
                    </div>
                  )}
                </div>
              ))}
          </div>
        </div>
      </section>

      <section className="py-14 bg-slate-50 border-y border-slate-200" aria-labelledby="indicators-title">
        <div className="max-w-7xl mx-auto px-3">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-blue-700 mb-2">Suivi des résultats</p>
              <h2 id="indicators-title" className="text-2xl font-bold text-slate-900 font-display">Indicateurs d’impact</h2>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            {indicators
              .filter(indicator => ![
                'MEMBRES',
                'DELEGATIONS',
                'ORGANISATIONS',
                'ANNEE_CREATION',
              ].includes(indicator.code))
              .map(indicator => (
                <div
                  key={indicator.id}
                  className="rounded-xl border border-slate-200 bg-white p-5"
                >
                  <div className="text-3xl font-extrabold text-blue-700 font-display">
                    {indicator.prefix}{indicator.value.toLocaleString('fr-FR')}
                    {indicator.unit && ` ${indicator.unit}`}
                  </div>

                  <h3 className="font-bold text-slate-900 font-display mt-2">
                    {indicator.label}
                  </h3>

                  {indicator.description && (
                    <p className="text-sm text-slate-500 mt-2">
                      {indicator.description}
                    </p>
                  )}
                </div>
              ))}
          </div>
        </div>
      </section>

      <section className="py-14 bg-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-10">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-blue-700 mb-2">Couverture nationale</p>
              <h2 className="text-2xl font-bold text-slate-900 font-display mb-5">Zones d’intervention</h2>
              <div className="rounded-2xl bg-slate-900 text-white p-7">
                <p className="text-slate-300 text-sm leading-relaxed mb-6">
                  La CAPH-CI agit sur le territoire national grâce à un réseau de 45 délégations régionales et communales. Le détail des implantations sera publié après validation de l’annuaire officiel.
                </p>
                <div className="flex flex-wrap gap-2">
                  <span className="px-3 py-1.5 rounded-full bg-white/10 border border-white/10 text-xs font-medium">Territoire national</span>
                  <span className="px-3 py-1.5 rounded-full bg-white/10 border border-white/10 text-xs font-medium">délégations régionales et communales</span>
                </div>
                <button onClick={() => navigate('delegations')} className="mt-7 text-sm font-semibold text-blue-300 hover:text-white transition-colors">
                  Explorer nos délégations →
                </button>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-blue-700 mb-2">Sur le terrain</p>
              <h2 className="text-2xl font-bold text-slate-900 font-display mb-5">Réalisations majeures</h2>
              <ul className="grid sm:grid-cols-2 gap-3">
                {achievements.map(item => (
                  <li key={item} className="flex gap-3 rounded-xl border border-slate-200 p-4 text-sm text-slate-600 leading-relaxed">
                    <svg className="w-5 h-5 text-blue-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    {item}
                  </li>
                ))}
              </ul>
              <button onClick={() => navigate('projects')} className="mt-6 text-sm font-semibold text-blue-700 hover:underline">
                Consulter les résultats par projet →
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="py-14 bg-slate-50 border-y border-slate-200" aria-labelledby="testimonials-title">
        <div className="max-w-5xl mx-auto px-4">
          <div className="max-w-3xl mb-8">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700 mb-2">Paroles du terrain</p>
            <h2 id="testimonials-title" className="text-2xl font-bold text-slate-900 font-display mb-3">Des parcours et des communautés transformés</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Derrière chaque indicateur, il y a des personnes, des familles et des communautés. Leurs témoignages permettent de comprendre les changements concrets produits par les actions de la CAPH-CI.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-5">
            {testimonials.map(testimonial => (
              <article
                key={testimonial.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white"
              >
                <div className="relative h-52 overflow-hidden bg-slate-100">
                  {testimonial.photoUrl ? (
                    <img
                      src={testimonial.photoUrl}
                      alt={testimonial.texteAlternatif ?? `Photo de ${testimonial.author}`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <span className="text-sm">Photo non disponible</span>
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <svg
                    className="w-8 h-8 text-blue-200 mb-4"
                    fill="currentColor"
                    viewBox="0 0 32 32"
                    aria-hidden="true"
                  >
                    <path d="M6.4 8C3.2 10.4 1.6 13.2 1.6 16.4c0 4.4 2.8 7.6 7.2 7.6 3.2 0 5.6-2.4 5.6-5.6 0-3.2-2.4-5.2-5.2-5.2-.4 0-.8 0-1.2.4.8-2 2.4-3.6 4.4-4.8L6.4 8Zm16 0c-3.2 2.4-4.8 5.2-4.8 8.4 0 4.4 2.8 7.6 7.2 7.6 3.2 0 5.6-2.4 5.6-5.6 0-3.2-2.4-5.2-5.2-5.2-.4 0-.8 0-1.2.4.8-2 2.4-3.6 4.4-4.8L22.4 8Z" />
                  </svg>

                  <blockquote className="flex-1 text-sm text-slate-700 leading-relaxed">
                    « {testimonial.quote} »
                  </blockquote>

                  <div className="mt-6 pt-4 border-t border-slate-200">
                    <div className="font-bold text-slate-900 font-display text-sm">
                      {testimonial.author}
                    </div>

                    <div className="text-xs text-slate-500 mt-1 leading-relaxed">
                      {testimonial.role}
                    </div>

                    {testimonial.projectTitle && (
                      <div className="text-xs font-medium text-blue-700 mt-2">
                        Projet : {testimonial.projectTitle}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14 bg-white" aria-labelledby="reports-title">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-blue-700 mb-2">Documents publics</p>
              <h2 id="reports-title" className="text-2xl font-bold text-slate-900 font-display">Rapports d’activités et rapports annuels</h2>
            </div>
            <button onClick={() => navigate('resources')} className="text-sm font-semibold text-blue-700 hover:underline">Voir toutes les ressources →</button>
          </div>

          <div className="grid md:grid-cols-3 gap-5">
            {reports.map(report => (
              <button key={report.id} onClick={() => navigate('resource-detail', report.id)} className="group text-left rounded-xl border border-slate-200 p-5 hover:border-blue-300 hover:shadow-md transition-all">
                <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center mb-5" aria-hidden="true">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 3h7l5 5v13H7V3Zm7 0v5h5M10 13h6m-6 4h6" />
                  </svg>
                </div>
                <div className="text-xs font-semibold text-blue-700 mb-2">{report.date} · {report.type}</div>
                <h3 className="font-bold text-slate-900 font-display line-clamp-2">{report.title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed mt-3 line-clamp-2">{report.description}</p>
                <span className="inline-block text-xs font-semibold text-blue-700 mt-5 group-hover:underline">Consulter le rapport →</span>
              </button>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export default function TransparencyPage(
  props: Omit<
    Parameters<typeof TransparencyPageContent>[0],
    'resources' | 'testimonials' | 'indicators'
  >
) {
  const q_resources = useResources();
  const q_testimonials = useTestimonials();
  const q_indicators = useIndicators();

  return (
    <QueryState
      queries={[q_resources, q_testimonials, q_indicators]}
    >
      {() => (
        <TransparencyPageContent
          {...props}
          resources={q_resources.data!}
          testimonials={q_testimonials.data!}
          indicators={q_indicators.data!}
        />
      )}
    </QueryState>
  );
}
