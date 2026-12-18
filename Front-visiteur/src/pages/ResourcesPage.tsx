import { useState } from 'react';
import PageHero from '../components/PageHero';
import { useNavigation } from '../context/NavigationContext';
import QueryState from '../components/QueryState';
import { useResources, useReferences } from '../hooks/queries';
import type { Resource, ApiReferenceItem } from '../types';



type Props = { detail?: boolean };

function ResourcesPageContent({
  detail,
  resources,
  categories,
  page,
  annee,
  totalPages,
  total,
  onPageChange,
  search,
  onSearchChange,
  categorieId,
  onCategoryChange,
  onYearChange,
  years,
}: Props & {
  resources: Resource[];
  categories: ApiReferenceItem[];
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (page: number) => void;
  search: string;
  onSearchChange: (value: string) => void;
  categorieId?: number;
  onCategoryChange: (id: number | undefined) => void;
  annee?: number;
  onYearChange: (year: number | undefined) => void;
  years: number[];
}) {
  const { navigate, selectedId } = useNavigation();
const [yearSearch, setYearSearch] = useState('');
const [yearDropdownOpen, setYearDropdownOpen] = useState(false);

const filteredYears = years.filter(year =>
  year.toString().includes(yearSearch)
);
const [previewResource, setPreviewResource] = useState<Resource | null>(null);
const previewUrl = previewResource
  ? `http://localhost:4000/api/public/documents/${previewResource.id}/preview`
  : '';
  
  const resource = resources.find(r => r.id === selectedId);

  if (detail && resource) {
    return (
      <>
        <PageHero
          title={resource.title}
          subtitle={`${resource.category} · ${resource.author}`}
          breadcrumbs={[{ label: 'Ressources', page: 'resources' }, { label: resource.category }]}
          compact
        />
        <section className="py-12 bg-white">
          <div className="max-w-4xl mx-auto px-4">
            <div className="grid lg:grid-cols-3 gap-10">
              <div className="lg:col-span-2">
                <div className="flex flex-wrap gap-2 mb-6">
                  <span className="px-3 py-1.5 rounded-full bg-blue-100 text-blue-700 text-sm font-semibold">{resource.category}</span>
                  <span className="px-3 py-1.5 rounded-full bg-slate-100 text-slate-600 text-sm">{resource.type}</span>
                </div>
                <p className="text-lg text-slate-700 leading-relaxed mb-6">{resource.description}</p>
                <div className="grid sm:grid-cols-3 gap-4 mb-8">
                  {[
                    { label: 'Auteur', value: resource.author },
                    { label: 'Date', value: resource.date },
                    { label: 'Format', value: resource.type },
                    ...(resource.pages ? [{ label: 'Pages', value: `${resource.pages} pages` }] : []),
                    ...(resource.size ? [{ label: 'Taille', value: resource.size }] : []),
                  ].map(i => (
                    <div key={i.label} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                      <div className="text-xs text-slate-500">{i.label}</div>
                      <div className="font-semibold text-slate-900 text-sm">{i.value}</div>
                    </div>
                  ))}
                </div>
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 flex items-center gap-4">
                  <span className="text-3xl" aria-hidden="true">📄</span>
                  <div className="flex-1">
                    <div className="font-bold text-slate-900 font-display">{resource.title}</div>
                    <div className="text-slate-500 text-sm">{resource.type} {resource.size ? `· ${resource.size}` : ''}</div>
                  </div>
                  <button className="px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors flex-shrink-0">
                    Télécharger
                  </button>
                </div>
              </div>
              <div className="space-y-4">
                <div className="p-5 rounded-xl border border-slate-200">
                  <h3 className="font-bold text-slate-900 font-display mb-3">Documents similaires</h3>
                  <div className="space-y-3">
                    {resources.filter(r => r.category === resource.category && r.id !== resource.id).slice(0, 3).map(r => (
                      <button key={r.id} onClick={() => setPreviewResource(r)} className="w-full text-left flex gap-2 hover:text-blue-600 transition-colors">
                        <span className="text-xs text-slate-600 hover:text-blue-600 line-clamp-2">{r.title}</span>
                      </button>
                    ))}
                    {resources.filter(r => r.category === resource.category && r.id !== resource.id).length === 0 && (
                      <p className="text-slate-400 text-xs">Aucun document similaire.</p>
                    )}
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
        title="Ressources"
        subtitle="Bibliothèque numérique de la CAPH-CI : publications, rapports, guides, textes juridiques et outils pratiques."
        breadcrumbs={[{ label: 'Ressources' }]}
      />

      <section className="py-10 bg-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Sidebar */}
        <aside className="lg:w-56 flex-shrink-0">
  <div className="sticky top-24">
    <h2 className="font-bold text-slate-900 font-display mb-4 text-sm">
      Catégories
    </h2>

    <div className="space-y-1">
      <button
        onClick={() => {
          onCategoryChange(undefined);
          onPageChange(1);
        }}
        className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors ${
          categorieId === undefined
            ? 'bg-blue-600 text-white font-semibold'
            : 'text-slate-600 hover:bg-slate-100'
        }`}
      >
        Toutes les ressources
      </button>

      {categories.map(category => (
        <button
          key={category.id}
          onClick={() => {
            onCategoryChange(category.id);
            onPageChange(1);
          }}
          className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors ${
            categorieId === category.id
              ? 'bg-blue-600 text-white font-semibold'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          {category.libelle}
        </button>
      ))}
    </div>
  </div>
</aside>
            {/* Main content */}
            <div className="flex-1 min-w-0">
   <div className="mb-6 flex flex-col sm:flex-row gap-3 items-start">
  {/* Recherche */}
  <div className="flex-1">
    <input
      type="search"
      placeholder="Rechercher une ressource..."
      value={search}
      onChange={e => {
        onSearchChange(e.target.value);
        onPageChange(1);
      }}
      className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-blue-500 outline-none"
    />
  </div>

{/* Filtre année avec recherche */}
<div className="relative sm:w-52">
  <button
    type="button"
    onClick={() => setYearDropdownOpen(!yearDropdownOpen)}
    className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
  >
    <span>
      {annee ?? 'Toutes les années'}
    </span>
    <span>⌄</span>
  </button>

  {yearDropdownOpen && (
    <div className="absolute z-30 mt-2 w-full bg-white border border-slate-200 rounded-lg shadow-lg p-2">
      <input
        type="search"
        placeholder="Rechercher une année..."
        value={yearSearch}
        onChange={e => setYearSearch(e.target.value)}
        className="w-full px-3 py-2 mb-2 text-sm border border-slate-300 rounded-md outline-none focus:border-blue-500"
      />

      <div className="max-h-48 overflow-y-auto">
        <button
          type="button"
          onClick={() => {
            onYearChange(undefined);
            onPageChange(1);
            setYearDropdownOpen(false);
            setYearSearch('');
          }}
          className="w-full text-left px-3 py-2 text-sm hover:bg-slate-100 rounded-md"
        >
          Toutes les années
        </button>

        {filteredYears.map(year => (
          <button
            key={year}
            type="button"
            onClick={() => {
              onYearChange(year);
              onPageChange(1);
              setYearDropdownOpen(false);
              setYearSearch('');
            }}
            className={`w-full text-left px-3 py-2 text-sm rounded-md hover:bg-slate-100 ${
              annee === year ? 'bg-blue-50 text-blue-600 font-semibold' : ''
            }`}
          >
            {year}
          </button>
        ))}

        {filteredYears.length === 0 && (
          <p className="px-3 py-2 text-sm text-slate-400">
            Aucune année trouvée.
          </p>
        )}
      </div>
    </div>
  )}
</div>
{(search.trim() !== '' || categorieId !== undefined || annee !== undefined) && (
  <button
    type="button"
    onClick={() => {
      onSearchChange('');
      onCategoryChange(undefined);
      onYearChange(undefined);
      onPageChange(1);
      setYearSearch('');
      setYearDropdownOpen(false);
    }}
    className="px-4 py-2.5 rounded-lg border border-red-200 text-red-600 text-sm font-medium hover:bg-red-50 transition-colors whitespace-nowrap"
  >
    Réinitialiser
  </button>
)}
</div>
             <p className="text-slate-500 text-sm mb-6">
  {total} ressource{total > 1 ? 's' : ''}
</p>

              {resources.length === 0 ? (
                <div className="text-center py-16 text-slate-400">
                  <div className="text-5xl mb-4">📚</div>
                  <p>Aucune ressource ne correspond à votre recherche.</p>
                </div>
              ) : (
                <div className="space-y-4">
                 {resources.map(r => (
                    <button
                      key={r.id}
                     onClick={() => setPreviewResource(r)}
                      className="group w-full text-left p-5 rounded-xl border border-slate-200 hover:border-blue-300 hover:shadow-md transition-all"
                    >
                      <div className="flex gap-4">
                  
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700 text-xs font-medium">{r.category}</span>
                            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs">{r.type}</span>
                            <span className="text-slate-400 text-xs">{r.date}</span>
                          </div>
                          <h3 className="font-bold text-slate-900 font-display text-sm mb-1">{r.title}</h3>
                          <p className="text-slate-500 text-xs leading-relaxed line-clamp-1">{r.description}</p>
                          <div className="flex items-center gap-3 mt-2">
                            <span className="text-slate-400 text-xs">{r.author}</span>
                            {r.pages && <span className="text-slate-400 text-xs">{r.pages} p.</span>}
                            {r.size && <span className="text-slate-400 text-xs">{r.size}</span>}
                          </div>
                        </div>
                        <div className="flex-shrink-0 flex flex-col items-end justify-between">
                          <span className="text-blue-600 text-xs font-semibold group-hover:underline">Voir →</span>
                          <div className="mt-2 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 text-xs font-medium hover:bg-blue-100 hover:text-blue-600 transition-colors">
                            Télécharger
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          {/* Pagination */}
{totalPages > 1 && (
  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-8 pt-6 border-t border-slate-200">

    <p className="text-sm text-slate-500">
      Page {page} sur {totalPages}
    </p>

    <div className="flex items-center gap-2">
      <button
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        ← Précédent
      </button>

      <span className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold">
        {page}
      </span>

      <button
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        Suivant →
      </button>
    </div>
  </div>
)}
        </div>
      </section>
           {previewResource && (
  <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
    <div className="bg-white w-full max-w-5xl h-[90vh] rounded-xl shadow-2xl flex flex-col overflow-hidden">

      {/* En-tête */}
      <div className="flex items-center justify-between p-4 border-b">
        <div className="min-w-0">
          <h2 className="font-bold text-slate-900 truncate">
            {previewResource.title}
          </h2>
          <p className="text-xs text-slate-500">
            {previewResource.type} · {previewResource.size}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
           href={`http://localhost:4000/api/public/documents/${previewResource.id}/download`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-2 bg-blue-600 text-white rounded-lg text-sm"
          >
            Télécharger
          </a>

          <button
            onClick={() => setPreviewResource(null)}
            className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Aperçu */}
      <div className="flex-1 bg-slate-100">
        {previewResource.type === 'PDF' ? (
       <iframe
  key={previewResource.id}
  src={previewUrl}
  title={previewResource.title}
  className="w-full h-full border-0"
  style={{ minHeight: '500px' }}
/>
        ) : (
          <div className="h-full flex flex-col items-center justify-center p-6 text-center">
            <div className="text-5xl mb-4">📄</div>
            <p className="font-semibold text-slate-700 mb-2">
              Aperçu non disponible pour ce format.
            </p>
            <a
             href={`http://localhost:4000/api/public/documents/${previewResource.id}/download`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg"
            >
              Télécharger le document
            </a>
          </div>
        )}
      </div>

    </div>
  </div>
)}
 </>
  );
}
export default function ResourcesPage(
  props: Omit<
    Parameters<typeof ResourcesPageContent>[0],
    | 'resources'
    | 'categories'
    | 'page'
    | 'totalPages'
    | 'total'
    | 'onPageChange'
    | 'search'
    | 'onSearchChange'
    | 'categorieId'
    | 'onCategoryChange'
    | 'annee'
| 'onYearChange'
| 'years'
  >
) {
 const [page, setPage] = useState(1);
const [search, setSearch] = useState('');
const [categorieId, setCategorieId] = useState<number | undefined>();
const [annee, setAnnee] = useState<number | undefined>();

const q_resources = useResources(
  page,
  search || undefined,
  categorieId,
  annee
);

const q_references = useReferences();
  return (
    <QueryState queries={[q_resources, q_references]}>
      {() => {
        const response = q_resources.data!;

        const resources: Resource[] = response.items.map(doc => ({
          id: String(doc.id),
          title: doc.titre,
          category: doc.categorie?.libelle ?? 'Autres',
          type: doc.mimeType.split('/').pop()?.toUpperCase() ?? 'Document',
          date: doc.annee?.toString() ?? '',
          author: 'Non renseigné',
          description: doc.description ?? '',
          size: `${(doc.taille / 1024).toFixed(1)} Ko`,
    
        }))
        const years = [
  ...new Set(
    response.items
      .map(doc => doc.annee)
      .filter((year): year is number => year !== null)
  ),
].sort((a, b) => b - a);

        return (
         <ResourcesPageContent
  {...props}
  resources={resources}
  categories={q_references.data!.CATEGORIE_DOCUMENT}
  page={response.meta.page}
  totalPages={response.meta.totalPages}
  total={response.meta.total}
  onPageChange={setPage}
  search={search}
  onSearchChange={setSearch}
  categorieId={categorieId}
  onCategoryChange={setCategorieId}
  annee={annee}
  onYearChange={setAnnee}
  years={years}
/>
        );
      }}
    </QueryState>
  );
}