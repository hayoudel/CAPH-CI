import { useNavigation } from '../context/NavigationContext';
import QueryState from '../components/QueryState';
import {
  useDomains,
  useNews,
  useOpportunities,
  useProjects,
  useHome,
  usePartners
} from '../hooks/queries';
import type {
  Domain,
  NewsItem,
  Opportunity,
  Project,
  ApiHomeData,
  ApiPartner,
} from '../types';
import {
  Newspaper,
  Lightbulb,
  MapPin,
  Building2,
  ClipboardList,
  ChevronRight,
  Flag, Globe, Scale,
  BriefcaseBusiness,
  GraduationCap,
  HeartPulse,
  Accessibility,
  MonitorSmartphone,
  HandHeart,
  UsersRound, ScanSearch,
  Award, Plus, Handshake, Heart
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../api';

import PartnersMarquee from "../components/PartnersMarquee"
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

// ─── Helpers ─────────────────────────────────────────────────────────────────

function SectionLabel({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <div className="w-8 h-0.5 bg-blue-600 rounded" aria-hidden="true" />
      <span className="text-xs font-bold tracking-widest uppercase text-blue-600 font-display">{label}</span>
    </div>
  );
}

const statusColor = (s: string) =>
  s === 'En cours' ? 'bg-green-100 text-green-700' : s === 'Terminé' ? 'bg-slate-100 text-slate-600' : 'bg-amber-100 text-amber-700';

// ─── Impact stats (hardcoded per brief) ──────────────────────────────────────


// ─── Component ───────────────────────────────────────────────────────────────
function HomePageContent({
  newsItems,
  opportunities,
  home,
  partners,
}: {
  domains: Domain[];
  projects: Project[];
  newsItems: NewsItem[];
  opportunities: Opportunity[];
  home: ApiHomeData;
  partners: ApiPartner[];
}) {
  const { navigate } = useNavigation();
  const homeDomains = home.domaines;
  const homeProjects = home.projetsPhares;
  const homeNews = home.actualites;
  const homeOpportunities = home.opportunites;
const [totalOPH, setTotalOPH] = useState(0);

useEffect(() => {
  api.directoryOrganizations({
    page: 1,
    limit: 1,
  })
    .then((response) => {
      setTotalOPH(response.meta.total);
    })
    .catch((error) => {
      console.error('Erreur lors du chargement du nombre d’OPH :', error);
    });
}, []);

  const officialAchievements = home.chiffres.map((item) => ({
    value: `${item.prefixe ?? ''}${Number(item.valeur).toLocaleString('fr-FR')}${item.unite ? ` ${item.unite}` : ''}`,
    label: item.libelle,
    detail: item.description ?? '',
  }));



  return (
    <>
      {/* ══════════════════════════════════════════
          HERO
      ══════════════════════════════════════════ */}

      <section
        className="relative min-h-[88vh] flex items-center bg-slate-900 overflow-hidden"
        aria-label="Présentation CAPH-CI"
      >
        {/* Background photo */}
        <img
          src="/hero-accueil.jpg"
          alt="Photo de groupe réunissant des membres et partenaires de la CAPH-CI"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        {/* Gradient overlay */}
        <div
          className="absolute inset-0 bg-gradient-to-r from-slate-900/95 via-slate-900/55 to-transparent"
          aria-hidden="true"
        />
        {/* Blue accent line */}
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-600" aria-hidden="true" />

        <div className="relative max-w-7xl mx-auto px-6 py-20 grid lg:grid-cols-2 gap-16 items-center w-full">
          {/* Left — copy */}
          <div>

            {/* Heading */}
            <h1 className="text-4xl font-bold text-white font-display leading-tight mb-6">
              Ensemble pour une<br />
              <span className="text-[#FFD600]">Côte d'Ivoire inclusive</span>
            </h1>

            {/* Sub */}
            <p className="text-white text-lg max-w-xl leading-relaxed mb-10">
              Unir nos forces, défendre nos droits et construire une société dans laquelle les personnes handicapées peuvent exercer pleinement leurs droits, développer leurs compétences et participer à la vie collective.
            </p>

            {/* 4 CTAs */}
            <div className="flex flex-wrap gap-3 mb-10">
              <button
                onClick={() => navigate('about')}
                className="px-5 py-2.5 bg-white text-slate-900 rounded-lg font-semibold text-sm hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Découvrir la CAPH-CI
              </button>
              <button
                onClick={() => navigate('actions')}
                className="px-5 py-2.5 border border-white/25 text-white rounded-lg font-semibold text-sm hover:bg-white/10 transition-colors cursor-pointer"
              >
                Nos actions
              </button>
              <button
                onClick={() => navigate('adhesion')}
                className="px-5 py-2.5 bg-blue-600 text-white rounded-lg font-semibold text-sm hover:bg-blue-700 transition-colors cursor-pointer"
              >
                Adhérer
              </button>
              <button
                onClick={() => navigate('partner')}
                className="px-5 py-2.5 border border-white/40 text-white rounded-lg font-semibold text-sm hover:bg-white/10 transition-colors cursor-pointer"
              >
                Devenir partenaire
              </button>
              <button
                onClick={() => navigate('donate')}
                className="px-5 py-2.5 bg-blue-600/80 border border-blue-400 text-white rounded-lg font-semibold text-sm hover:bg-blue-600 transition-colors cursor-pointer"
              >
                Faire un don
              </button>
            </div>

            {/* Trust line */}
            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-100">
              <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-green-400" aria-hidden="true" />Organisation nationale de la société civile</span>
              <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-[#FFD600]" aria-hidden="true" />Laïque et apolitique</span>
              <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-[#F56600]" aria-hidden="true" />À but non lucratif</span>
            </div>
          </div>

          {/* Right — quick access */}


          <div className="hidden lg:flex flex-col gap-3">
            {[
              { icon: Newspaper, label: 'Dernières actualités', sub: newsItems[0]?.title, page: 'news' as const },
              { icon: Lightbulb, label: 'Opportunités disponibles', sub: `${opportunities.length} offres actives`, page: 'opportunities' as const },
              { icon: MapPin, label: 'Trouver une délégation', sub: `${home.delegations} délégations régionales et communales`, page: 'delegations' as const },
            {
  icon: Building2,
  label: 'Annuaire des OPH membres',
  sub: `${totalOPH} organisations affiliées`,
  page: 'oph' as const,
},
              { icon: ClipboardList, label: "Suivre ma demande d'adhésion", sub: 'Accès espace OPH', page: 'adhesion-track' as const },
            ].map(item => {
              const Icon = item.icon;

              return (
                <button
                  key={item.page + item.label}
                  onClick={() => navigate(item.page)}
                  className="flex items-center gap-4 p-4 rounded-xl bg-black/30 hover:bg-white/8 border border-white/8 transition-all text-left group cursor-pointer"
                >
                  <span className="w-9 flex-shrink-0 flex items-center justify-center">
                    <Icon
                      size={24}
                      strokeWidth={1.8}
                      className="text-slate-300 group-hover:text-[#006B35] transition-colors"
                      aria-hidden="true"
                    />
                  </span>

                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-white text-lg font-display">
                      {item.label}
                    </div>
                    <div className="text-white/90 text-xs font-medium truncate mt-0.5">
                      {item.sub}
                    </div>
                  </div>

                  <ChevronRight
                    size={18}
                    strokeWidth={2}
                    className="text-slate-600 group-hover:text-blue-400 transition-colors flex-shrink-0"
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>

        </div>

        {/* Scroll cue */}
        <div className="absolute bottom-7 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-slate-500" aria-hidden="true">
          <div className="w-5 h-8 rounded-full border border-slate-700 flex items-start justify-center pt-1.5">
            <div className="w-1 h-2 rounded-full bg-blue-500 animate-bounce" />
          </div>
        </div>
      </section>
      {/* ══════════════════════════════════════════
          À PROPOS
      ══════════════════════════════════════════ */}
      <section className="py-20 bg-white" aria-label="À propos de la CAPH-CI">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <SectionLabel label="Qui sommes-nous ?" />
              <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 font-display mb-6 leading-tight">
                La voix nationale des personnes handicapées de Côte d'Ivoire
              </h2>
              <p className="text-slate-600 leading-relaxed mb-4">
                Créée en 2011, la CAPH-CI est l'organisation faîtière nationale qui fédère les organisations de personnes handicapées à travers tout le territoire ivoirien. Notre mission : défendre les droits, promouvoir l'autonomie et accompagner la pleine participation des personnes handicapées au développement.
              </p>
              <p className="text-slate-600 leading-relaxed mb-8">
                Nous travaillons en partenariat avec les pouvoirs publics, les organisations internationales et le secteur privé pour faire du handicap une priorité nationale et transformer concrètement les conditions de vie des personnes handicapées en Côte d'Ivoire.
              </p>
              <div className="flex flex-wrap gap-3">
                <button onClick={() => navigate('about')} className="px-5 py-2.5 bg-[#006B35] text-white rounded-lg font-semibold hover:bg-[#004D29] transition-colors text-sm cursor-pointer">
                  En savoir plus
                </button>
                <button onClick={() => navigate('gouvernance')} className="px-5 py-2.5 border border-slate-200 text-slate-700 rounded-lg font-medium hover:border-blue-400 hover:text-blue-600 transition-colors text-sm cursor-pointer">
                  Gouvernance & Équipe
                </button>
              </div>
            </div>


            <div className="grid grid-cols-2 gap-4">
              {[
                { icon: Flag, title: 'Mission', text: 'Fédérer et représenter les OPH, porter leur voix auprès des institutions nationales et internationales.' },
                { icon: HandHeart, title: 'Vision', text: 'Une Côte d\'Ivoire inclusive où toute personne peut vivre, apprendre, travailler et participer pleinement.' },
                { icon: Scale, title: 'Plaidoyer', text: 'Défense active des droits des personnes handicapées auprès des pouvoirs publics et des partenaires.' },
                { icon: Globe, title: 'Réseau', text: 'Cohésion entre organisations membres, partage d\'expériences et mutualisation des ressources à l\'échelle nationale.' },
              ].map(v => {
                const Icon = v.icon;

                return (
                  <div key={v.title} className="p-5 rounded-xl border border-slate-200 hover:border-blue-200 hover:bg-blue-50/30 transition-colors group">
                    <div className="mb-3">
                      <Icon
                        size={28}
                        strokeWidth={1.8}
                        className="text-blue-600 group-hover:scale-110 transition-transform"
                        aria-hidden="true"
                      />
                    </div>

                    <div className="font-bold text-slate-900 text-sm font-display mb-2 group-hover:text-blue-600 transition-colors">
                      {v.title}
                    </div>

                    <p className="text-slate-600 text-xs leading-relaxed">
                      {v.text}
                    </p>
                  </div>
                );
              })}
            </div>

          </div>
        </div>
      </section>
      {/* ══════════════════════════════════════════
          IMPACT STATS
      ══════════════════════════════════════════ */}


      <section className="py-20 bg-slate-50" aria-labelledby="achievements-title">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-3xl mb-10">
            <SectionLabel label="Notre impact" />
            <h2 id="achievements-title" className="text-3xl sm:text-4xl font-bold text-slate-900 font-display mb-4">
              Des actions concrètes, des vies transformées
            </h2>
            <p className="text-slate-600 leading-relaxed">
              Depuis 2011, les actions de la CAPH-CI facilitent l’accès à la formation, à l’autonomie, à la mobilité et à l’accompagnement psychosocial.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {officialAchievements.slice(0, 6).map((item) => (
              <div key={item.label} className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="text-2xl font-extrabold text-blue-700 font-display">
                  {item.value}
                </div>
                <h3 className="font-bold text-slate-900 text-sm mt-1">
                  {item.label}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed mt-3">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8">
            <button
              onClick={() => navigate('transparency')}
              className="min-h-11 px-6 py-3 rounded-lg bg-blue-600 text-white font-bold hover:bg-blue-800 transition-colors cursor-pointer"
            >
              Découvrir notre impact
            </button>
          </div>
        </div>
      </section>



      {/* ══════════════════════════════════════════
          DOMAINES D'INTERVENTION (8 cartes)
      ══════════════════════════════════════════ */}
      <section className="py-10 bg-slate-50" aria-label="Nos domaines d'intervention">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-8">
            <SectionLabel label="Nos actions" />
            <h2 className="text-3xl sm:text-2xl font-bold text-slate-900 font-display mb-4">
              8 domaines d'intervention
            </h2>
            <p className="text-slate-500 max-w-2xl mx-auto text-sm leading-relaxed">
              La CAPH-CI agit sur huit priorités stratégiques pour une inclusion réelle, durable et mesurable des personnes handicapées en Côte d'Ivoire.
            </p>
          </div>


          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {homeDomains.map((d, i) => {
              const Icon = domainIcons[d.slug as keyof typeof domainIcons] ?? Globe;

              return (
                <button
                  key={d.id}
                  onClick={() => navigate('action-detail', d.slug)}
                  className="group text-left p-5 rounded-xl bg-white border border-[#006B35] hover:border-[#006B35] hover:shadow-lg transition-all cursor-pointer"
                >
                  <div className="flex items-start justify-between mb-4">
                    <span className="text-xs font-bold text-slate-300 font-display">
                      0{i + 1}
                    </span>
                  </div>

                  <div className="font-bold text-slate-900 text-sm font-display mb-2 group-hover:text-[#006B35] transition-colors">
                    {d.titre}
                  </div>

                  <p className="text-slate-500 text-xs leading-relaxed line-clamp-2 mb-3">
                    {d.resume ?? ''}
                  </p>

                  <span className="text-[#006B35] text-xs font-semibold flex items-center gap-1">
                    Découvrir
                    <ChevronRight size={14} strokeWidth={2.5} />
                  </span>
                </button>
              );
            })}
          </div>


          <div className="text-center mt-8">
            <button
              onClick={() => navigate('actions')}
              className="px-5 py-2 border-2 border-[#006B35] text-[#006B35] rounded-lg font-semibold hover:bg-[#006B35] hover:text-white transition-colors text-sm cursor-pointer"
            >
              Voir toutes nos actions & programmes
            </button>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          CABINET DE CONSEIL EN SOLUTIONS HANDICAP D94F00 F56600 FFC68A
      ══════════════════════════════════════════ */}
      <section className="py-20 bg-white overflow-hidden" aria-label="Cabinet de conseil CAPH-CI">
        <div className="max-w-7xl mx-auto px-6">
          <div className="rounded-2xl bg-gradient-to-br from-[#F56600] via-[#FFC68A] to-[#F56600] overflow-hidden">
            <div className="grid lg:grid-cols-2 gap-0">
              {/* Left content */}
              <div className="p-10 lg:p-14">
                <h2 className="text-3xl font-bold text-white font-display mb-4 leading-tight">
                  Cabinet CAPH-CI Conseil<br />
                  <span className="text-blue-100">en Solutions Handicap</span>
                </h2>
                <p className="text-slate-700 leading-relaxed mb-8 text-sm">
                  Accompagnez votre organisation vers une inclusion réelle et mesurable. Notre cabinet propose des prestations de conseil, audit d'accessibilité, formation RSE et certification pour les entreprises, institutions publiques et organisations internationales.
                </p>


                <div className="grid grid-cols-2 gap-3 mb-8">
                  {[
                    { icon: ScanSearch, label: 'Audits accessibilité', desc: 'Web, physique & numérique' },
                    { icon: GraduationCap, label: 'Formations RSE', desc: 'Management inclusif' },
                    { icon: ClipboardList, label: 'Stratégie handicap', desc: 'Politique & gouvernance' },
                    { icon: Award, label: 'Certification', desc: 'Label Emploi Inclusif' },
                  ].map(s => {
                    const Icon = s.icon;

                    return (
                      <div key={s.label} className="p-3.5 rounded-xl bg-white/6 border border-white/10">
                        <div className="mb-2">
                          <Icon
                            size={23}
                            strokeWidth={1.8}
                            className="text-white"
                            aria-hidden="true"
                          />
                        </div>

                        <div className="text-white text-xs font-semibold font-display">
                          {s.label}
                        </div>

                        <div className="text-slate-700 text-xs">
                          {s.desc}
                        </div>
                      </div>
                    );
                  })}
                </div>


                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => navigate('cabinet')}
                    className="px-6 py-3 bg-white text-[#004D29] rounded-xl font-bold hover:bg-blue-50 transition-colors text-sm cursor-pointer"
                  >
                    Demander un devis
                  </button>
                  <button
                    onClick={() => navigate('cabinet')}
                    className="px-6 py-3 border border-white/25 text-white rounded-xl font-semibold hover:bg-white/10 transition-colors text-sm cursor-pointer"
                  >
                    Découvrir nos services
                  </button>
                </div>
              </div>

              {/* Right — stats column */}
              <div className="hidden lg:flex flex-col justify-center p-10 lg:p-14 border-l border-white/10">
                <p className="text-blue-400 text-xl font-semibold tracking-widest uppercase mb-8">Pourquoi nous choisir</p>
                <div className="space-y-6">
                  {[
                    { num: '10+', label: 'Années d\'expertise', sub: 'Inclusion du handicap en Côte d\'Ivoire' },
                    { num: '50+', label: 'Entreprises accompagnées', sub: 'PME, grandes entreprises, institutions' },
                    { num: '100%', label: 'Impact direct', sub: 'Vos honoraires financent nos actions terrain' },
                  ].map(s => (
                    <div key={s.label} className="flex items-start gap-4">
                      <div className="text-3xl font-bold text-blue-400 font-display w-16 flex-shrink-0">{s.num}</div>
                      <div>
                        <div className="font-bold text-white text-sm font-display">{s.label}</div>
                        <div className="text-slate-700 text-xs mt-0.5">{s.sub}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
         PARTENARIATS 
      ══════════════════════════════════════════ */}
   <PartnersMarquee
  partners={partners}
  onExplore={() => navigate('partner')}
/>


      {/* ══════════════════════════════════════════
          PROJETS RÉCENTS
      ══════════════════════════════════════════ */}
      <section className="py-20 bg-slate-50" aria-label="Nos projets récents">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-end justify-between mb-10">
            <div>
              <SectionLabel label="Projets & Programmes" />
              <h2 className="text-3xl font-bold text-slate-900 font-display">Nos projets récents</h2>
            </div>
            <button onClick={() => navigate('projects')} className="hidden sm:flex items-center gap-1 text-blue-600 text-sm font-semibold hover:underline cursor-pointer">
              Voir tous les projets
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {homeProjects.slice(0, 4).map(p => {
              const projectStatus =
                p.statut === 'EN_COURS' ? 'En cours' : 'Terminé';

              return (
                <button
                  key={p.id}
                  onClick={() => navigate('project-detail', p.slug)}
                  className="group text-left rounded-xl overflow-hidden border border-slate-200 bg-white hover:shadow-lg transition-all hover:-translate-y-0.5 cursor-pointer"
                >
                  <div className="relative h-44 bg-slate-100 overflow-hidden">
                    <img
                      src={p.imageUrl || '/placeholder-project.jpg'}
                      alt={p.titre}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />

                    <div className="absolute top-3 left-3">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${statusColor(projectStatus)}`}
                      >
                        {projectStatus}
                      </span>
                    </div>
                  </div>

                  <div className="p-5">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xs text-blue-600 font-medium">
                        {p.domaine?.titre ?? 'Non renseigné'}
                      </span>

                      <span className="text-slate-300">·</span>

                      <span className="text-xs text-slate-500">
                        {p.region?.libelle ?? p.zone ?? 'Non renseigné'}
                      </span>
                    </div>

                    <h3 className="font-bold text-slate-900 text-sm font-display line-clamp-2 mb-2">
                      {p.titre}
                    </h3>

                    <p className="text-slate-500 text-xs leading-relaxed line-clamp-2 mb-4">
                      {p.resume ?? ''}
                    </p>

                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-400">
                        {p.beneficiaires ?? 'Non renseigné'} bénéficiaires
                      </span>

                      <span className="text-blue-600 text-xs font-semibold group-hover:underline">
                        Voir le projet →
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          DÉLÉGATIONS
      ══════════════════════════════════════════ */}

      <section className="py-12 bg-[#006B35] text-white" aria-label="Nos délégations régionales">
        <div className="max-w-7xl mx-auto px-6">
          <div  >
            <div>
              <SectionLabel label="Délégations régionales" />

              <h2 className="text-2xl md:text-3xl font-bold font-display mb-3">
                Un réseau de proximité sur le territoire national
              </h2>

              <p className="text-blue-100 mb-4 leading-relaxed text-sm">
                La CAPH-CI dispose de {home.delegations} délégations statutaires qui assurent la présence et l'action de l'organisation au plus près des personnes handicapées, sur l'ensemble du territoire.
              </p>

              <div className="flex items-end gap-3 mb-5">
                <span className="text-5xl font-extrabold text-[#FFD600] font-display">
                  {home.delegations}
                </span>
                <span className="text-blue-100 font-semibold pb-2 text-sm">
                  délégations régionales et communales
                </span>
              </div>

              <button
                onClick={() => navigate('delegations')}
                className="px-5 py-2.5 bg-white text-[#006B35] rounded-lg font-semibold hover:bg-blue-50 transition-colors text-sm cursor-pointer"
              >
                Voir toutes les délégations
              </button>
            </div>
          </div>
        </div>
      </section>


      {/* ══════════════════════════════════════════
          ACTUALITÉS
      ══════════════════════════════════════════ */}
      <section className="py-20 bg-white" aria-label="Actualités et événements">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-end justify-between mb-10">
            <div>
              <SectionLabel label="Actualités" />
              <h2 className="text-3xl font-bold text-slate-900 font-display">Actualités </h2>
            </div>
            <button onClick={() => navigate('news')} className="hidden sm:flex items-center gap-1 text-blue-600 text-sm font-semibold hover:underline cursor-pointer">
              Toutes les actualités
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {homeNews.slice(0, 4).map(n => (
              <button
                key={n.id}
                onClick={() => navigate('news-detail', n.slug)}
                className="group text-left rounded-xl overflow-hidden border border-slate-200 hover:shadow-md transition-all hover:-translate-y-0.5 cursor-pointer"
              >
                <div className="h-44 bg-slate-100 overflow-hidden">
                  <img
                    src={n.imageUrl || '/placeholder-news.jpg'}
                    alt={n.texteAlternatif || n.titre}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>

                <div className="p-5">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-600 text-xs font-semibold">
                      {n.categorie?.libelle ?? 'Actualités'}
                    </span>

                    <span className="text-xs text-slate-400">
                      {new Date(n.datePublication).toLocaleDateString('fr-FR')}
                    </span>
                  </div>

                  <h3 className="font-bold text-slate-900 text-sm font-display line-clamp-2 mb-2">
                    {n.titre}
                  </h3>

                  <p className="text-slate-500 text-xs line-clamp-2 mb-3">
                    {n.resume ?? ''}
                  </p>

                  <span className="text-blue-600 text-xs font-semibold group-hover:underline">
                    Lire l'article →
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          OPPORTUNITÉS
      ══════════════════════════════════════════ */}
      <section className="py-20 bg-slate-50" aria-label="Opportunités">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-end justify-between mb-10">
            <div>
              <SectionLabel label="Opportunités" />
              <h2 className="text-2xl font-bold text-slate-900 font-display">Emplois, Formations &amp; Financements</h2>
            </div>
            <button onClick={() => navigate('opportunities')} className="hidden sm:flex items-center gap-1 text-blue-600 text-sm font-semibold hover:underline cursor-pointer">
              Voir toutes
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {homeOpportunities.slice(0, 4).map(o => (
              <button
                key={o.id}
                onClick={() => navigate('opportunity-detail', o.slug)}
                className="group text-left p-5 rounded-xl bg-white border border-slate-200 hover:border-blue-300 hover:shadow-md transition-all cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-semibold">
                    {o.type?.libelle ?? 'Opportunité'}
                  </span>
                </div>

                <h3 className="font-bold text-slate-900 text-sm font-display line-clamp-2 mb-2">
                  {o.titre}
                </h3>

                <p className="text-slate-500 text-xs mb-3 font-medium">
                  {o.organisme}
                </p>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 text-xs text-slate-400">
                    <span aria-hidden="true">📍</span>
                    <span>{o.region?.libelle ?? 'Non précisée'}</span>
                  </div>

                  <span className="text-xs text-red-500 font-medium">
                    {o.dateLimite
                      ? `→ ${new Date(o.dateLimite).toLocaleDateString('fr-FR')}`
                      : 'Sans date limite'}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          CTA FINAL
      ══════════════════════════════════════════ */}
      <section className="py-10 bg-[#1A1A1A] text-white" aria-label="Rejoindre la CAPH-CI">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <div className="inline-flex items-center gap-2 bg-blue-600/15 border border-blue-500/25 rounded-full px-4 py-1.5 mb-8">
            <span className="text-blue-400 text-xs font-semibold tracking-wide">ENSEMBLE POUR L'INCLUSION</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold font-display mb-3 leading-tight">
            Rejoignez le mouvement pour<br />
            <span className="text-blue-400">l'inclusion et l'accessibilité</span>
          </h2>
          <p className="text-slate-400 text-lg mb-10 max-w-2xl mx-auto leading-relaxed">
            Que vous soyez une organisation de personnes handicapées, une entreprise, un citoyen ou un partenaire international — votre engagement compte. Ensemble, construisons une Côte d'Ivoire accessible à toutes et à tous.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={() => navigate('adhesion')}
              className="flex items-center gap-2 px-4 py-2 bg-[#006B35] text-white rounded-lg font-bold hover:bg-[#004D29] transition-colors cursor-pointer"
            >
              <Plus size={18} strokeWidth={2.5} />
              Adhérer à la CAPH-CI
            </button>

            <button
              onClick={() => navigate('partner')}
              className="flex items-center gap-2 px-4 py-2 border border-white/25 text-white rounded-xl font-semibold hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Handshake size={18} strokeWidth={1.8} />
              Devenir partenaire
            </button>

            <button
              onClick={() => navigate('donate')}
              className="flex items-center gap-2 px-4 py-2 bg-white text-slate-900 rounded-xl font-bold hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <Heart size={18} strokeWidth={2} className="text-red-500"
                fill="currentColor" />
              Faire un don
            </button>
          </div>

        </div>
      </section>
    </>
  );
}

export default function HomePage(
  props: Omit<
  Parameters<typeof HomePageContent>[0],
  'domains' | 'projects' | 'newsItems' | 'opportunities' | 'home' | 'partners'
>
) {
  const q_home = useHome();

  const q_domains = useDomains();
  const q_projects = useProjects();
  const q_newsItems = useNews();
  const q_opportunities = useOpportunities();
  const q_partners = usePartners();
  

  return (
    <QueryState
      queries={[
        q_home,
        q_domains,
        q_projects,
        q_newsItems,
        q_opportunities,
        q_partners
      ]}
    >
      {() => (
       <HomePageContent
  {...props}
  home={q_home.data!}
  domains={q_domains.data!}
  projects={q_projects.data!}
  newsItems={q_newsItems.data!}
  opportunities={q_opportunities.data!}
  partners={q_partners.data!}
/>
      )}
    </QueryState>
  );
}
