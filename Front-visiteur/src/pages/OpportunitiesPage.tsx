
import PageHero from '../components/PageHero';
import { useNavigation } from '../context/NavigationContext';
import QueryState from '../components/QueryState';
import { useState, useEffect } from 'react';
import { useOpportunities, useReferences, useOpportunity } from '../hooks/queries';
import type {
  Opportunity, ApiReferenceItem

} from '../types/index';



const categoryColors: Record<string, string> = {
  'Emploi': 'bg-green-100 text-green-700',
  'Stage': 'bg-blue-100 text-blue-700',
  'Formation': 'bg-orange-100 text-orange-800',
  'Bourse': 'bg-amber-100 text-amber-700',
  'Appel à projets': 'bg-orange-100 text-orange-700',
  'Financement': 'bg-emerald-100 text-emerald-700',
  'Partenariat': 'bg-slate-100 text-slate-700',
};

type Props = {
  detail?: boolean;
  opportunities: Opportunity[];
  categories: ApiReferenceItem[];
  regions: ApiReferenceItem[];
  search: string;
  onSearchChange: (value: string) => void;
  catFilter: string;
  onCatFilterChange: (value: string) => void;
  regionFilter: string;
  onRegionFilterChange: (value: string) => void;
  echeance: 'ouvertes' | 'bientot' | 'toutes';
  onEcheanceChange: (value: 'ouvertes' | 'bientot' | 'toutes') => void;
  onReset: () => void;
  page: number;
  total: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  detailOpportunity?: Opportunity | null;
};

function OpportunitiesPageContent({
  detail,
  detailOpportunity,
  opportunities,
  categories,
  regions,
  search,
  onSearchChange,
  catFilter,
  onCatFilterChange,
  regionFilter,
  onRegionFilterChange,
  echeance,
  onEcheanceChange,
  onReset,
  page,
  total,
  totalPages,
  onPageChange,
}: Props) {
  const { navigate, selectedId } = useNavigation();

  const [showFinancingForm, setShowFinancingForm] = useState(false);
  const [financingSubmitted, setFinancingSubmitted] = useState(false);
  const [financingForm, setFinancingForm] = useState({
    nom: '',
    organisation: '',
    fonction: '',
    email: '',
    telephone: '',
    typeSoutien: '',
    montant: '',
    message: '',
  });

 const opp = detailOpportunity ?? opportunities.find(o => o.slug === selectedId);
  const handleFinancingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFinancingSubmitted(true);
  };



  if (detail && opp) {
    const isFinancing = opp.category === 'Financement';

    return (
      <>
        <PageHero
          title={opp.title}
          subtitle={`${opp.organization} · ${opp.category}`}
          breadcrumbs={[{ label: 'Opportunités', page: 'opportunities' }, { label: opp.category }]}
          compact
        />

        {/* Manifestation d'intérêt modal */}
        {showFinancingForm && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Manifestation d'intérêt">
            <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 font-display">Manifestation d'intérêt</h2>
                  <p className="text-xs text-slate-500 mt-0.5">{opp.title}</p>
                </div>
                <button onClick={() => { setShowFinancingForm(false); setFinancingSubmitted(false); }} className="p-2 rounded-lg hover:bg-slate-100 text-slate-400 flex-shrink-0" aria-label="Fermer">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              {financingSubmitted ? (
                <div className="p-8 text-center">
                  <div className="text-6xl mb-4" aria-hidden="true">✅</div>
                  <h3 className="text-xl font-bold text-slate-900 font-display mb-3">Manifestation reçue !</h3>
                  <p className="text-slate-600 text-sm mb-2">Votre manifestation d'intérêt pour <strong>{opp.title}</strong> a bien été enregistrée.</p>
                  <p className="text-slate-500 text-sm mb-6">L'équipe CAPH-CI analysera votre dossier et vous contactera dans les <strong>5 jours ouvrables</strong>. Un accusé de réception vous sera envoyé par email.</p>
                  <div className="flex gap-3 justify-center">
                    <button onClick={() => { setShowFinancingForm(false); setFinancingSubmitted(false); }} className="px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700">Fermer</button>
                    <button onClick={() => navigate('opportunities')} className="px-5 py-2.5 border border-slate-200 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50">Retour aux opportunités</button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleFinancingSubmit} className="p-6 space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="fi-nom" className="block text-sm font-medium text-slate-700 mb-1">Nom & Prénom *</label>
                      <input id="fi-nom" type="text" required placeholder="Votre nom complet" value={financingForm.nom}
                        onChange={e => setFinancingForm(p => ({ ...p, nom: e.target.value }))}
                        className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
                    </div>
                    <div>
                      <label htmlFor="fi-org" className="block text-sm font-medium text-slate-700 mb-1">Organisation *</label>
                      <input id="fi-org" type="text" required placeholder="Nom de votre organisation" value={financingForm.organisation}
                        onChange={e => setFinancingForm(p => ({ ...p, organisation: e.target.value }))}
                        className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="fi-fonction" className="block text-sm font-medium text-slate-700 mb-1">Fonction / Poste *</label>
                    <input id="fi-fonction" type="text" required placeholder="Ex : Directrice exécutive, Coordinateur de projet..." value={financingForm.fonction}
                      onChange={e => setFinancingForm(p => ({ ...p, fonction: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="fi-email" className="block text-sm font-medium text-slate-700 mb-1">Email *</label>
                      <input id="fi-email" type="email" required placeholder="votre@email.com" value={financingForm.email}
                        onChange={e => setFinancingForm(p => ({ ...p, email: e.target.value }))}
                        className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
                    </div>
                    <div>
                      <label htmlFor="fi-tel" className="block text-sm font-medium text-slate-700 mb-1">Téléphone</label>
                      <input id="fi-tel" type="tel" placeholder="+225 07 00 00 00 00" value={financingForm.telephone}
                        onChange={e => setFinancingForm(p => ({ ...p, telephone: e.target.value }))}
                        className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="fi-type" className="block text-sm font-medium text-slate-700 mb-1">Type de soutien souhaité *</label>
                    <select id="fi-type" required value={financingForm.typeSoutien}
                      onChange={e => setFinancingForm(p => ({ ...p, typeSoutien: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-blue-500 outline-none bg-white">
                      <option value="">Choisir...</option>
                      {['Financement de projet', 'Subvention associative', 'Microfinancement', 'Investissement à impact', 'Partenariat financier', 'Autre'].map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="fi-montant" className="block text-sm font-medium text-slate-700 mb-1">Montant souhaité (FCFA) — optionnel</label>
                    <input id="fi-montant" type="text" placeholder="Ex : 5 000 000" value={financingForm.montant}
                      onChange={e => setFinancingForm(p => ({ ...p, montant: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none" />
                    <p className="text-slate-400 text-xs mt-1">Fourchettes disponibles : 2 à 25 millions FCFA</p>
                  </div>
                  <div>
                    <label htmlFor="fi-message" className="block text-sm font-medium text-slate-700 mb-1">Description de votre projet / besoin *</label>
                    <textarea id="fi-message" required rows={5} placeholder="Décrivez votre organisation, votre projet et en quoi ce financement vous aiderait..."
                      value={financingForm.message} onChange={e => setFinancingForm(p => ({ ...p, message: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none resize-none" />
                  </div>
                  <button type="submit" className="w-full py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors">
                    Soumettre ma manifestation d'intérêt
                  </button>
                  <p className="text-center text-xs text-slate-400">Vos données sont traitées conformément à notre politique de confidentialité.</p>
                </form>
              )}
            </div>
          </div>
        )}

  
<section className="py-12 bg-[#F5F7F6] min-h-[500px]">
  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">

      {/* Grande carte de description */}
      <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 lg:p-8">

       
{/* En-tête de l'opportunité */}
<div className="mb-6">

  {/* Catégorie */}
  <div className="flex items-center gap-2 mb-5">
    <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold ${
      categoryColors[opp.category] ?? 'bg-slate-100 text-slate-700'
    }`}>
      {opp.category === 'Emploi' ? 'Emplois' : opp.category}
    </span>

  </div>

  {/* Titre principal */}
  <h1 className="text-xl sm:text-xl font-semibold text-slate-800 leading-tight mb-3">
    {opp.title}
  </h1>

  {/* Organisme et secteur */}
  <p className="text-sm text-slate-500">
    {opp.organization} <span className="mx-1">·</span> {opp.sector}
  </p>

</div>

{/* Présentation */}
<div className="border-t border-slate-100 pt-6">

  <h2 className="text-lg font-semibold text-[#006B35] mb-3">
    À propos de cette opportunité
  </h2>

  <p className="text-sm sm:text-base text-slate-600 leading-7 whitespace-pre-line">
    {opp.summary || 'Aucune description disponible.'}
  </p>

</div>


        <div className="border-t border-slate-100 pt-7 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6">

          <div>
           <h3 className="font-semibold text-slate-900 text-sm mb-2">Organisme</h3>
            <p className="text-slate-700 text-sm">{opp.organization}</p>
          </div>

          <div>
           <h3 className="font-semibold text-slate-900 text-sm mb-2">Secteur</h3>
            <p className="text-slate-700 text-sm">{opp.sector}</p>
          </div>

          <div>
           <h3 className="font-semibold text-slate-900 text-sm mb-2">Région</h3>
            <p className="text-slate-700 text-sm">{opp.region}</p>
          </div>

          <div>
           <h3 className="font-semibold text-slate-900 text-sm mb-2">Date limite</h3>
            <p className="text-slate-700 text-sm">{opp.deadline}</p>
          </div>

        </div>
      </div>

      {/* Colonne latérale */}
      <div className="space-y-5">

        <div className="p-6 rounded-2xl bg-[#FFF4E8] border border-[#EAD9C5]">
          <h3 className="text-lg font-semibold text-[#713B0C] mb-2">
            Date limite de candidature
          </h3>
          <p className="text-base font-semibold text-[#713B0C]">
            {opp.deadline}
          </p>
        </div>

        {isFinancing ? (
          <div className="p-6 rounded-2xl bg-white border border-slate-200">
            <h3 className="text-lg font-semibold text-[#006B35] mb-3">
              Financer ce projet
            </h3>
            <p className="text-slate-600 text-sm leading-relaxed mb-5">
              Vous souhaitez soutenir ce projet ? Soumettez votre manifestation
              d'intérêt auprès de la CAPH-CI.
            </p>
            <button
              type="button"
              onClick={() => setShowFinancingForm(true)}
              className="w-full py-3 px-4 bg-[#006B35] text-white rounded-xl font-semibold hover:bg-[#004D29] transition-colors"
            >
              Manifester mon intérêt
            </button>
          </div>
        ) : (
          <div className="p-6 rounded-2xl bg-white border border-slate-200">
            <h3 className="text-lg font-semibold text-[#006B35] mb-3">
              Candidature et contact
            </h3>

            <p className="text-slate-600 text-sm leading-relaxed mb-5">
              Retrouvez ci-dessous les informations pour postuler ou contacter
              l'organisme responsable de cette opportunité.
            </p>

            {opp.lienCandidature && (
              <p className="text-sm text-slate-700 mb-4 break-words">
                <strong>Lien de candidature :</strong>{' '}
                <a
                  href={opp.lienCandidature}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#006B35] underline hover:text-[#004D29]"
                >
                  Accéder au formulaire
                </a>
              </p>
            )}

            {opp.contactEmail && (
              <p className="text-sm text-slate-700 break-words">
                <strong>E-mail :</strong>{' '}
                <a
                  href={`mailto:${opp.contactEmail}`}
                  className="text-[#006B35] underline hover:text-[#004D29]"
                >
                  {opp.contactEmail}
                </a>
              </p>
            )}

            {!opp.lienCandidature && !opp.contactEmail && (
              <p className="text-sm text-slate-500">
                Aucune information de candidature disponible.
              </p>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => navigate('opportunities')}
          className="text-[#8B430D] font-bold hover:text-[#006B35] transition-colors"
        >
          ← Retour aux opportunités
        </button>

      </div>
    </div>
  </div>
</section>

      </>
    );
  }

  const filtered = opportunities;

  return (
    <>
      <PageHero
        title="Opportunités"
        subtitle="Emplois, stages, formations, bourses, appels à projets et financements pour et par les personnes handicapées."
        breadcrumbs={[{ label: 'Opportunités' }]}
      />

      {/* Filters */}
      <div className="py-6 bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex flex-wrap gap-3">

            {/* Recherche */}
            <div className="relative flex-1 min-w-52">
              <input
                type="search"
                placeholder="Rechercher une opportunité..."
                value={search}
                onChange={e => onSearchChange(e.target.value)}
                className="w-full px-4 py-2.5 pr-10 rounded-lg border border-slate-300 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none bg-white"
              />


            </div>

            {/* Catégories */}
            <select
              value={catFilter}
              onChange={e => onCatFilterChange(e.target.value)}
              className="px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="">Toutes les catégories</option>

              {categories.map(category => (
                <option key={category.id} value={String(category.id)}>
                  {category.libelle}
                </option>
              ))}
            </select>

            {/* Régions */}
            <select
              value={regionFilter}
              onChange={e => onRegionFilterChange(e.target.value)}
              className="px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="">Toutes les régions</option>
              {regions.map(region => (
                <option key={region.id} value={String(region.id)}>
                  {region.libelle}
                </option>
              ))}
            </select>

            {/* Échéances */}
            <select
              value={echeance}
              onChange={e =>
                onEcheanceChange(
                  e.target.value as 'toutes' | 'bientot' | 'ouvertes'
                )
              }
              className="px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="toutes">Toutes les échéances</option>
              <option value="ouvertes">Opportunités ouvertes</option>
              <option value="bientot">Échéance dans 7 jours</option>

            </select>

            {/* Réinitialisation */}
            {(search || catFilter || regionFilter || echeance !== 'toutes') && (
              <button
                type="button"
                onClick={onReset}
                className="px-3 py-2.5 text-sm text-slate-500 hover:text-slate-700 border border-slate-200 rounded-lg hover:bg-white transition-colors"
              >
                Réinitialiser
              </button>
            )}

          </div>
        </div>
      </div>

      {/* Category quick filters */}
      <div className="hidden md:block py-4 bg-white border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex gap-2 overflow-x-auto">

            <button
              onClick={() => onCatFilterChange('')}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${!catFilter
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
            >
              Toutes
            </button>

            {categories.map(category => (
              <button
                key={category.id}
                onClick={() => onCatFilterChange(String(category.id))}
                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${catFilter === String(category.id)
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
              >
                {category.libelle}
              </button>
            ))}

          </div>
        </div>
      </div>

      <section className="py-12 bg-white">
        <div className="max-w-7xl mx-auto px-4">
          <p className="text-slate-500 text-sm mb-6">
            {total} opportunité{total > 1 ? 's' : ''} disponible{total > 1 ? 's' : ''}
          </p>          {filtered.length === 0 ? (
            <div className="text-center py-16 text-slate-400">
              <div className="text-5xl mb-4">💡</div>
              <p>Aucune opportunité ne correspond à votre recherche.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filtered.map(o => (
                <button
                  key={o.id}
                  onClick={() => navigate('opportunity-detail', o.slug)}
                  className="group w-full text-left p-5 rounded-xl border border-slate-500 hover:border-blue-300 hover:shadow-md transition-all bg-white cursor-pointer"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${categoryColors[o.category] ?? 'bg-slate-100 text-slate-700'}`}>{o.category}</span>
                        <span className="text-xs text-slate-400">{o.sector}</span>
                        <span className="text-slate-300">·</span>
                        <span className="text-xs text-slate-400 flex items-center gap-1">
                          <span aria-hidden="true">📍</span>{o.region}
                        </span>
                        {o.category === 'Financement' && (
                          <span className="px-2 py-0.5 rounded text-xs bg-emerald-600 text-white font-medium">Financement disponible</span>
                        )}
                      </div>
                      <h3 className="font-bold text-slate-900 font-display mb-1 line-clamp-1">{o.title}</h3>
                      <div className="text-slate-500 text-sm font-medium mb-2">{o.organization}</div>
                      <p className="text-slate-500 text-sm line-clamp-2">{o.summary}</p>
                    </div>
                    <div className="flex flex-col items-end gap-2 flex-shrink-0">
                      <div className="text-right">
                        <div className="text-xs text-slate-400">Date limite</div>
                        <div className="font-semibold text-slate-900 text-sm">{o.deadline}</div>
                      </div>
                      <span className="text-blue-600 text-xs font-semibold group-hover:underline whitespace-nowrap">Voir l'opportunité →</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-10">

              <p className="text-sm text-slate-500">
                Page {page} sur {totalPages} — {total} opportunités
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page === 1}
                  onClick={() => onPageChange(page - 1)}
                  className="px-3 py-2 rounded-lg border border-slate-200 text-sm disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50"
                >
                  Précédent
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map(number => (
                  <button
                    key={number}
                    type="button"
                    onClick={() => onPageChange(number)}
                    className={`w-9 h-9 rounded-lg text-sm font-medium ${page === number
                        ? 'bg-blue-600 text-white'
                        : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                  >
                    {number}
                  </button>
                ))}

                <button
                  type="button"
                  disabled={page === totalPages}
                  onClick={() => onPageChange(page + 1)}
                  className="px-3 py-2 rounded-lg border border-slate-200 text-sm disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50"
                >
                  Suivant
                </button>
              </div>
            </div>
          )}
        </div>



      </section>
    </>
  );
}

export default function OpportunitiesPage(
  props: Omit<
    Parameters<typeof OpportunitiesPageContent>[0],
    | 'opportunities'
    | 'categories'
    | 'regions'
    | 'search'
    | 'onSearchChange'
    | 'catFilter'
    | 'onCatFilterChange'
    | 'regionFilter'
    | 'onRegionFilterChange'
    | 'echeance'
    | 'onEcheanceChange'
    | 'onReset'
    | 'page'
    | 'total'
    | 'totalPages'
    | 'onPageChange'
    | 'detailOpportunity'
  >
) {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [catFilter, setCatFilter] = useState('');
  const [regionFilter, setRegionFilter] = useState('');
  const [echeance, setEcheance] = useState<
    'ouvertes' | 'bientot' | 'toutes'
  >('toutes');
  const { selectedId } = useNavigation();
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const q_opportunity = useOpportunity(
    props.detail ? selectedId ?? '' : ''
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  const resetFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setCatFilter('');
    setRegionFilter('');
    setEcheance('toutes');
    setPage(1);
  };

  const handleCategoryChange = (value: string) => {
    setCatFilter(value);
    setPage(1);
  };

  const handleRegionChange = (value: string) => {
    setRegionFilter(value);
    setPage(1);
  };

  const handleEcheanceChange = (
    value: 'ouvertes' | 'bientot' | 'toutes'
  ) => {
    setEcheance(value);
    setPage(1);
  };

  const q_opportunities = useOpportunities({
    page,
    pageSize,
    q: debouncedSearch || undefined,
    typeId: catFilter ? Number(catFilter) : undefined,
    regionId: regionFilter ? Number(regionFilter) : undefined,
    echeance,
  });

  const q_references = useReferences();

  const totalPages = q_opportunities.data?.totalPages ?? 1;
  const total = q_opportunities.data?.total ?? 0;


  return (
    <QueryState
      queries={
        props.detail
          ? [q_opportunity]
          : [q_opportunities, q_references]
      }
    >
      {() =>
        props.detail ? (
          <OpportunitiesPageContent
            {...props}
            opportunities={[]}
            detailOpportunity={q_opportunity.data}
            categories={[]}
            regions={[]}
            search=""
            onSearchChange={() => { }}
            catFilter=""
            onCatFilterChange={() => { }}
            regionFilter=""
            onRegionFilterChange={() => { }}
            echeance="ouvertes"
            onEcheanceChange={() => { }}
            onReset={() => { }}
            page={1}
            total={0}
            totalPages={1}
            onPageChange={() => { }}
          />
        ) : (
          <OpportunitiesPageContent
            {...props}
            opportunities={q_opportunities.data!.items}
            categories={q_references.data!.TYPE_OPPORTUNITE}
            regions={q_references.data!.REGION}
            search={search}
            onSearchChange={setSearch}
            catFilter={catFilter}
            onCatFilterChange={handleCategoryChange}
            regionFilter={regionFilter}
            onRegionFilterChange={handleRegionChange}
            echeance={echeance}
            onEcheanceChange={handleEcheanceChange}
            onReset={resetFilters}
            page={page}
            total={total}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        )
      }
    </QueryState>
  );
}
