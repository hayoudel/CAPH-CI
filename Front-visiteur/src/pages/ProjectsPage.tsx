import { useState } from 'react';
import PageHero from '../components/PageHero';
import { useNavigation } from '../context/NavigationContext';
import QueryState from '../components/QueryState';
import {
  useDomains,
  useNews,
  useProjects,
  useProject,
  useReferences,
  usePartners,
} from '../hooks/queries';

import type {
  Domain,
  NewsItem,
  Project,
  ApiProject,
  ApiProjectDetail,
  ApiReferences,
  ApiPartner
} from '../types';
import { Play } from 'lucide-react';

const statusColor = (s: string) => {
  switch (s) {
    case 'EN_COURS':
      return 'bg-green-100 text-green-700';
    case 'EN_SUSPENDU':
      return 'bg-red-100 text-red-700';
    case 'EN_PREPARATION':
      return 'bg-amber-100 text-amber-700';
    case 'TERMINE':
      return 'bg-slate-100 text-slate-600';
    default:
      return 'bg-slate-100 text-slate-600';
  }
};

const mapApiProject = (project: ApiProject): Project => ({
  id: project.slug,
  title: project.titre,
  domain: project.domaine?.titre ?? '',
  region: project.region?.libelle ?? '',
  zone: project.zone ?? '',
  status: project.statut,
  year: project.dateDebut
    ? new Date(project.dateDebut).getFullYear()
    : new Date().getFullYear(),
  target: project.publicCible?.libelle ?? '',
  duration: `${project.dateDebut?.slice(0, 10) ?? 'Non renseignée'
    } – ${project.dateFin?.slice(0, 10) ?? 'Non renseignée'
    }`,
  partners: project.partenaires?.map(p => p.partenaire.nom) ?? [],
  description: project.resume ?? '',
  objectives: [],
  activities: [],
  results: [],
  image: project.imageUrl ?? '',
  beneficiaries: 0,
  beneficiariesText: project.beneficiaires ?? '',
  relatedNewsIds: [],
  media: [],
  docs: [],
});
type Props = { detail?: boolean };

type PaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

type ProjectsContentProps = Props & {
  projects: Project[];
  domains: Domain[];
  newsItems: NewsItem[];

  search: string;
  onSearchChange: (value: string) => void;

  pagination: PaginationMeta;
  onPageChange: (page: number) => void;

  references: ApiReferences;
  partnersList: ApiPartner[];

  filters: {
    domaineId: string;
    regionId: string;
    annee: string;
    publicCibleId: string;
    partenaireId: string;
    statut: string;
  };

  onFilterChange: (
    name: string,
    value: string
  ) => void;
};

type SearchableSelectProps = {
  label: string;
  value: string;
  options: { id: string | number; label: string }[];
  empty: string;
  onChange: (value: string) => void;
};

function SearchableSelect({
  label,
  value,
  options,
  empty,
  onChange,
}: SearchableSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const selectedOption = options.find(
    option => String(option.id) === value
  );

  const filteredOptions = options.filter(option =>
    option.label.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="relative min-w-0">
      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
        {label}
      </label>

      <button
        type="button"
        onClick={() => {
          setIsOpen(previous => !previous);
          setSearchTerm('');
        }}
        className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-left hover:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
        aria-expanded={isOpen}
      >
        <span className="truncate">
          {selectedOption?.label ?? empty}
        </span>

        <svg
          className={`w-4 h-4 flex-shrink-0 text-slate-500 transition-transform ${isOpen ? 'rotate-180' : ''
            }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            d="m6 9 6 6 6-6"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {isOpen && (
        <>
          <button
            type="button"
            aria-label="Fermer le filtre"
            className="fixed inset-0 z-10 cursor-default"
            onClick={() => setIsOpen(false)}
          />

          <div className="absolute top-full left-0 right-0 mt-2 z-20 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
            <div className="p-2 border-b border-slate-100">
              <input
                type="search"
                autoFocus
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder={`Rechercher ${label.toLowerCase()}...`}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="max-h-52 overflow-y-auto p-1">
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setIsOpen(false);
                  setSearchTerm('');
                }}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-blue-50 ${!value ? 'bg-blue-50 text-blue-700 font-semibold' : 'text-slate-600'
                  }`}
              >
                {empty}
              </button>

              {filteredOptions.map(option => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    onChange(String(option.id));
                    setIsOpen(false);
                    setSearchTerm('');
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-blue-50 ${value === String(option.id)
                    ? 'bg-blue-50 text-blue-700 font-semibold'
                    : 'text-slate-700'
                    }`}
                >
                  {option.label}
                </button>
              ))}

              {filteredOptions.length === 0 && (
                <p className="px-3 py-4 text-center text-xs text-slate-400">
                  Aucun résultat trouvé.
                </p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function ProjectVisual({ domain }: { domain: string }) {
  const isAccessibility = domain.toLowerCase().includes('accessibilité');
  const isHealth = domain.toLowerCase().includes('santé');

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#f8f0e5] flex items-center justify-center">      <div className="absolute w-56 h-56 rounded-full bg-[#f3dfc7] -top-24 -right-8" />
      <div className="absolute w-64 h-64 rounded-full bg-[#e5efe8] -bottom-40 -left-8" />

      <svg
        className="absolute inset-0 w-full h-full"
        viewBox="0 0 400 200"
        fill="none"
        preserveAspectRatio="none"
      >
        <path
          d="M-20 145 C80 60 130 190 240 120 S350 70 420 110"
          stroke="#d6ad7c"
          strokeWidth="2"
          strokeDasharray="6 8"
        />
      </svg>

      <div className="relative z-10 w-24 h-24 rounded-[28px] border border-[#d8b58d] bg-[#fffaf0] flex items-center justify-center">
        <svg
          viewBox="0 0 24 24"
          className="w-12 h-12"
          fill="none"
          stroke="#914000"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {isAccessibility ? (
            <>
              <circle cx="12" cy="4" r="1.5" />
              <path d="M4 8l8 2 8-2M12 10v5m0 0l-4 6m4-6l4 6" />
            </>
          ) : isHealth ? (
            <path d="M20.8 8.5c0 5.5-8.8 12-8.8 12s-8.8-6.5-8.8-12A4.5 4.5 0 0 1 12 6a4.5 4.5 0 0 1 8.8 2.5ZM3.5 12h5l2-4 3.5 8 2-4h4.5" />
          ) : (
            <>
              <rect x="3" y="7" width="18" height="14" rx="1" />
              <path d="M8 7V4h8v3M3 12h18M10 12v2h4v-2" />
            </>
          )}
        </svg>
      </div>
    </div>
  );
}


function ProjectsPageContent({
  detail,
  projects,
  domains,
  newsItems,
  search,
  onSearchChange,
  pagination,
  onPageChange,
  references,
  partnersList,
  filters,
  onFilterChange,
}: ProjectsContentProps) {

  const { navigate, selectedId } = useNavigation();


  const [lightboxId, setLightboxId] = useState<string | null>(null);
  const [mediaTab, setMediaTab] = useState<'photos' | 'videos'>('photos');

  const project = projects.find(p => p.id === selectedId);

  if (detail && project) {
    const photos = project.media?.filter(m => m.type === 'photo') ?? [
      { id: `${project.id}-cover`, type: 'photo' as const, title: project.title, src: project.image },
    ];
    const videos = project.media?.filter(m => m.type === 'video') ?? [];
    const allMedia = [...photos, ...videos];
    const lightboxItem = allMedia.find(m => m.id === lightboxId);

    const relatedNews = newsItems.filter(item => project.relatedNewsIds.includes(item.id));

    return (
      <>
        <PageHero
          title={project.title}
          subtitle={`${project.domain} · ${project.region}`}
          breadcrumbs={[{ label: 'Projets', page: 'projects' }, { label: project.title }]}
        />

        {/* Lightbox */}
        {lightboxId && lightboxItem && (
          <div
            className="fixed inset-0 bg-black/85 z-50 flex items-center justify-center p-4"
            onClick={() => setLightboxId(null)}
            role="dialog"
            aria-modal="true"
            aria-label={lightboxItem.title}
          >
            <div className="max-w-4xl w-full" onClick={e => e.stopPropagation()}>

              <div className="relative rounded-xl overflow-hidden bg-black">
                {lightboxItem.type === 'video' ? (
                  <video
                    key={lightboxItem.id}
                    controls
                    playsInline
                    preload="metadata"
                    className="w-full max-h-[72vh] object-contain"
                    onError={(e) => {
                      console.error(
                        "Erreur de lecture vidéo :",
                        lightboxItem.src,
                        e.currentTarget.error
                      );
                    }}
                  >
                    <source src={lightboxItem.src} type="video/mp4" />
                    Votre navigateur ne prend pas en charge la lecture vidéo.
                  </video>
                ) : (
                  <img
                    src={lightboxItem.src}
                    alt={lightboxItem.title}
                    className="w-full max-h-[72vh] object-contain"
                  />
                )}

                {lightboxItem.type === 'video' && lightboxItem.subtitles && (
                  <div className="absolute top-3 right-3 pointer-events-none">
                    <span className="px-2 py-1 rounded bg-blue-600 text-white text-xs font-bold">
                      CC
                    </span>
                  </div>
                )}

                {lightboxItem.duration && lightboxItem.type === 'video' && (
                  <div className="absolute bottom-16 left-3 pointer-events-none">
                    <span className="px-2 py-1 rounded bg-black/60 text-white text-xs">
                      {lightboxItem.duration}
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-white font-bold font-display">{lightboxItem.title}</h3>
                  {lightboxItem.type === 'video' && lightboxItem.subtitles && (
                    <p className="text-white/60 text-xs mt-1">✓ Sous-titres disponibles</p>
                  )}
                </div>
                <button
                  onClick={() => setLightboxId(null)}
                  className="flex-shrink-0 p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
                  aria-label="Fermer"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        )}

        <section className="py-16 bg-white">
          <div className="w-full max-w-[1600px] mx-auto px-6 lg:px-8">
            <div className="grid lg:grid-cols-3 gap-10">
              <div className="lg:col-span-2 space-y-10">
                {/* Hero image */}
                <div className="rounded-2xl overflow-hidden">
                  <img src={project.image} alt={project.title} className="w-full h-72 object-cover" />
                </div>

                {/* Tags */}
                <div className="flex flex-wrap gap-2">
                  <span className={`px-3 py-1.5 rounded-full text-xs font-semibold ${statusColor(project.status)}`}>{project.status}</span>
                  <span className="px-3 py-1.5 rounded-full text-xs bg-blue-100 text-blue-700 font-medium">{project.domain}</span>
                  <span className="px-3 py-1.5 rounded-full text-xs bg-slate-100 text-slate-600">{project.region}</span>
                  <span className="px-3 py-1.5 rounded-full text-xs bg-slate-100 text-slate-600">{project.year}</span>
                </div>

                {/* Project overview */}
                <section aria-labelledby="presentation-title">
                  <p className="text-xs font-bold uppercase tracking-wider text-blue-600 mb-2">Présentation</p>
                  <h2 id="presentation-title" className="text-2xl font-bold text-slate-900 font-display mb-4">Le projet en bref</h2>
                  <p className="text-slate-600 leading-relaxed">{project.description}</p>
                </section>

                <div className="grid md:grid-cols-2 gap-5">
                  <section className="rounded-xl border border-slate-200 p-6" aria-labelledby="objectives-title">
                    <h2 id="objectives-title" className="text-lg font-bold text-slate-900 font-display mb-4">Objectifs</h2>
                    <ul className="space-y-3">
                      {project.objectives.map(item => (
                        <li key={item} className="flex gap-3 text-slate-600 text-sm leading-relaxed">
                          <span className="mt-1.5 h-2 w-2 rounded-full bg-blue-600 flex-shrink-0" aria-hidden="true" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </section>
                  <section className="rounded-xl bg-blue-50 border border-blue-200 p-6" aria-labelledby="beneficiaries-title">
                    <h2 id="beneficiaries-title" className="text-lg font-bold text-slate-900 font-display mb-4">Bénéficiaires</h2>
                    <p className="text-4xl font-extrabold text-blue-700 font-display">{project.beneficiaries.toLocaleString('fr-FR')}</p>
                    <p className="text-sm font-medium text-slate-700 mt-1">personnes ciblées</p>
                    <p className="text-sm text-slate-600 mt-4">{project.target}</p>
                  </section>
                </div>

                <div className="grid md:grid-cols-2 gap-5">
                  <section className="rounded-xl border border-slate-200 p-6" aria-labelledby="activities-title">
                    <h2 id="activities-title" className="text-lg font-bold text-slate-900 font-display mb-4">Activités principales</h2>
                    <ol className="space-y-3">
                      {project.activities.map((item, index) => (
                        <li key={item} className="flex items-start gap-3 text-sm text-slate-600">
                          <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center flex-shrink-0" aria-hidden="true">{index + 1}</span>
                          <span className="pt-0.5">{item}</span>
                        </li>
                      ))}
                    </ol>
                  </section>
                  <section className="rounded-xl border border-slate-200 p-6" aria-labelledby="results-title">
                    <h2 id="results-title" className="text-lg font-bold text-slate-900 font-display mb-4">Résultats</h2>
                    <ul className="space-y-3">
                      {project.results.map(item => (
                        <li key={item} className="flex gap-3 text-sm text-slate-600">
                          <svg className="w-5 h-5 text-blue-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </section>
                </div>

                {/* Media gallery */}
                <section aria-labelledby="media-title">
                  <div className="flex items-center justify-between mb-5">
                    <h2 id="media-title" className="text-xl font-bold text-slate-900 font-display">Photos et vidéos</h2>
                    <div className="flex rounded-lg border border-slate-200 overflow-hidden text-sm">
                      <button
                        onClick={() => setMediaTab('photos')}
                        className={`px-4 py-1.5 font-medium transition-colors ${mediaTab === 'photos' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
                      >
                        Photos ({photos.length})
                      </button>
                      <button
                        onClick={() => setMediaTab('videos')}
                        className={`px-4 py-1.5 font-medium transition-colors ${mediaTab === 'videos' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
                      >
                        Vidéos ({videos.length})
                      </button>
                    </div>
                  </div>

                  {mediaTab === 'photos' && photos.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {photos.map(photo => (
                        <button
                          key={photo.id}
                          onClick={() => setLightboxId(photo.id)}
                          className="group relative rounded-xl overflow-hidden aspect-video bg-slate-100 focus-visible:ring-2 focus-visible:ring-blue-500"
                          aria-label={`Agrandir la photo : ${photo.title}`}
                        >
                          <img src={photo.src} alt={photo.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" aria-hidden="true">
                            <div className="absolute bottom-0 left-0 right-0 p-3">
                              <p className="text-white text-xs font-medium line-clamp-2">{photo.title}</p>
                            </div>
                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                              <div className="w-10 h-10 rounded-full bg-white/80 flex items-center justify-center">
                                <svg className="w-5 h-5 text-slate-900" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
                                </svg>
                              </div>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {mediaTab === 'videos' && videos.length > 0 && (
                    <div className="grid sm:grid-cols-2 gap-4">
                      {videos.map(video => (
                        <button
                          key={video.id}
                          onClick={() => {

                            setLightboxId(video.id);
                          }}
                          className="group text-left rounded-xl overflow-hidden border border-slate-200 hover:shadow-md hover:-translate-y-0.5 transition-all focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer"
                          aria-label={`Lire la vidéo : ${video.title}`}
                        >
                          <div className="relative aspect-video bg-slate-100 overflow-hidden">
                            <video
                              src={video.src}
                              preload="metadata"
                              className="w-full h-full object-cover"
                              muted
                            />
                            <div className="absolute inset-0 bg-black/25 flex items-center justify-center" aria-hidden="true">
                              <div className="w-14 h-14 rounded-full bg-white/90 group-hover:bg-white flex items-center justify-center transition-colors shadow-lg">
                                <Play size={20} className="text-blue-600 fill-blue-600" />
                              </div>
                            </div>
                            {video.subtitles && (
                              <div className="absolute bottom-2 right-2">
                                <span className="px-1.5 py-0.5 rounded bg-blue-600 text-white text-xs font-bold">CC</span>
                              </div>
                            )}
                            {video.duration && (
                              <div className="absolute bottom-2 left-2">
                                <span className="px-2 py-0.5 rounded bg-black/60 text-white text-xs">{video.duration}</span>
                              </div>
                            )}
                          </div>
                          <div className="p-4">
                            <h3 className="font-bold text-slate-900 font-display text-sm line-clamp-2">{video.title}</h3>
                            {video.subtitles && <p className="text-slate-400 text-xs mt-1">✓ Sous-titres disponibles</p>}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                  {mediaTab === 'videos' && videos.length === 0 && (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                      <p className="text-sm font-medium text-slate-700">Aucune vidéo publiée pour le moment</p>
                      <p className="text-xs text-slate-500 mt-1">Les reportages et témoignages liés au projet seront ajoutés ici.</p>
                    </div>
                  )}
                </section>

                {/* Documents */}
                <section aria-labelledby="documents-title">
                  <h2 id="documents-title" className="text-xl font-bold text-slate-900 font-display mb-5">Documents du projet</h2>
                  <div className="space-y-3">
                    {project.docs?.map(doc => (
                      <div key={doc.id} className="flex items-start gap-4 p-4 rounded-xl border border-slate-200 hover:border-blue-200 transition-colors bg-white">
                        <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-red-50 border border-red-100 flex items-center justify-center" aria-hidden="true">
                          <svg className="w-5 h-5 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
                          </svg>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <h3 className="font-semibold text-slate-900 text-sm font-display">{doc.title}</h3>
                              <div className="flex items-center gap-3 mt-0.5">
                                <span className="text-xs text-blue-600 font-medium">{doc.type}</span>
                                <span className="text-xs text-slate-400">{doc.date}</span>
                                {doc.size && <span className="text-xs text-slate-400">{doc.size}</span>}
                              </div>
                            </div>
                            <div className="flex gap-2 flex-shrink-0">
                              <button className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 text-xs font-medium hover:bg-slate-50 transition-colors">
                                Consulter
                              </button>
                              {doc.downloadable && (
                                <button className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 transition-colors flex items-center gap-1.5">
                                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                  </svg>
                                  Télécharger
                                </button>
                              )}
                            </div>
                          </div>
                          <p className="text-slate-500 text-xs mt-1.5 leading-relaxed">{doc.description}</p>
                        </div>
                      </div>
                    ))}
                    {!project.docs?.length && (
                      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                        <p className="text-sm font-medium text-slate-700">Aucun document public disponible</p>
                        <p className="text-xs text-slate-500 mt-1">Les rapports, fiches et publications seront mis en ligne prochainement.</p>
                      </div>
                    )}
                  </div>
                </section>

                <section aria-labelledby="news-title">
                  <div className="flex items-end justify-between gap-4 mb-5">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-blue-600 mb-1">À suivre</p>
                      <h2 id="news-title" className="text-xl font-bold text-slate-900 font-display">Actualités associées</h2>
                    </div>
                    <button onClick={() => navigate('news')} className="text-sm font-semibold text-blue-700 hover:underline">Toutes les actualités</button>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    {relatedNews.map(item => (
                      <button key={item.id} onClick={() => navigate('news-detail', item.id)} className="group text-left overflow-hidden rounded-xl border border-slate-200 hover:border-blue-300 hover:shadow-md transition-all">
                        <img src={item.image} alt="" className="w-full h-32 object-cover" />
                        <div className="p-4">
                          <div className="text-xs font-medium text-blue-600 mb-1">{item.category} · {item.date}</div>
                          <h3 className="text-sm font-bold text-slate-900 font-display line-clamp-2">{item.title}</h3>
                          <span className="inline-block text-xs font-semibold text-blue-700 mt-3 group-hover:underline">Lire l’actualité →</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              </div>

              {/* Sidebar */}
              <div className="space-y-5">
                <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
                  <h3 className="font-bold text-slate-900 font-display">Informations</h3>
                  {[
                    { label: 'Domaine', value: project.domain },
                    { label: 'Région', value: project.region },
                    { label: 'Zone d’intervention', value: project.zone },
                    { label: 'Statut', value: project.status },
                    { label: 'Année', value: String(project.year) },
                    { label: 'Durée', value: project.duration },
                    { label: 'Public cible', value: project.target },
                    { label: 'Partenaires', value: project.partners.join(', ') },
                    { label: 'Bénéficiaires', value: project.beneficiaries.toLocaleString('fr-FR') + ' personnes' },
                  ].map(i => (
                    <div key={i.label} className="flex justify-between gap-3">
                      <span className="text-slate-500 text-xs">{i.label}</span>
                      <span className="text-slate-900 text-xs font-medium text-right">{i.value}</span>
                    </div>
                  ))}
                </div>
                <div className="p-5 rounded-xl border border-slate-200 space-y-3">
                  <h3 className="font-bold text-slate-900 font-display">Actions</h3>
                  <button onClick={() => navigate('donate', 'projet')} className="w-full py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors">Soutenir ce projet</button>
                  <button onClick={() => navigate('partner')} className="w-full py-2.5 border border-blue-600 text-blue-600 rounded-lg text-sm font-medium hover:bg-blue-50 transition-colors">Devenir partenaire</button>
                  <button onClick={() => navigate('contact')} className="w-full py-2.5 border border-slate-200 text-slate-600 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors">Nous contacter</button>
                </div>

                {allMedia.length > 0 && (
                  <div className="p-4 rounded-xl border border-slate-200">
                    <h3 className="font-bold text-slate-900 font-display text-sm mb-3">Aperçu médias</h3>
                    <div className="grid grid-cols-3 gap-1.5">
                      {allMedia.slice(0, 3).map(m => (
                        <button
                          key={m.id}
                          onClick={() => { setMediaTab(m.type === 'video' ? 'videos' : 'photos'); setLightboxId(m.id); }}
                          className="relative rounded-lg overflow-hidden aspect-square bg-slate-100"
                          aria-label={m.title}
                        >
                          <img src={m.src} alt={m.title} className="w-full h-full object-cover hover:scale-110 transition-transform duration-300" />
                          {m.type === 'video' && (
                            <div className="absolute inset-0 bg-black/30 flex items-center justify-center" aria-hidden="true">
                              <Play size={20} className="text-blue-600 fill-blue-600" />
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-slate-400 mt-2 text-center">{allMedia.length} fichier{allMedia.length > 1 ? 's' : ''} · Voir ci-dessous</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </>
    );
  }
  const filtered = projects;

  const hasFilters =
    Boolean(filters.domaineId) ||
    Boolean(filters.regionId) ||
    Boolean(filters.annee) ||
    Boolean(filters.publicCibleId) ||
    Boolean(filters.partenaireId) ||
    Boolean(filters.statut) ||
    Boolean(search);

  const resetFilters = () => {
    onFilterChange('domaineId', '');
    onFilterChange('regionId', '');
    onFilterChange('annee', '');
    onFilterChange('publicCibleId', '');
    onFilterChange('partenaireId', '');
    onFilterChange('statut', '');
    onSearchChange('');
  };



  return (
    <>
      <PageHero
        title="Projets & Programmes"
        subtitle="Découvrez l'ensemble de nos projets et programmes en faveur de l'inclusion des personnes handicapées en Côte d'Ivoire."
        breadcrumbs={[{ label: 'Projets' }]}
      />

      <section className="py-10 bg-[#f3f5f4]">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-6">

            {/* FILTRES */}
            <aside>
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <div className="mb-6">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#914000] mb-2">
                    Recherche multicritère
                  </p>
                  <h2 className="text-2xl font-bold text-slate-900">
                    Trouver un projet
                  </h2>
                </div>

                <div className="space-y-4">
                  <div>
                    <label htmlFor="search-projects" className="block text-sm font-semibold text-slate-800 mb-2">
                      Mot-clé
                    </label>
                    <input
                      id="search-projects"
                      type="search"
                      placeholder="Titre, zone, partenaire..."
                      value={search}
                      onChange={e => onSearchChange(e.target.value)}
                      className="w-full px-3 py-3 rounded-lg border border-slate-300 text-sm bg-white focus:border-[#914000] focus:ring-2 focus:ring-orange-100 outline-none"
                    />
                  </div>

                  {[
                    {
                      label: 'Domaine',
                      name: 'domaineId',
                      value: filters.domaineId,
                      options: references.DOMAINE_INTERVENTION.map(item => ({
                        id: item.id,
                        label: item.titre,
                      })),
                      empty: 'Tous les domaines',
                    },
                    {
                      label: 'Région',
                      name: 'regionId',
                      value: filters.regionId,
                      options: references.REGION.map(item => ({
                        id: item.id,
                        label: item.libelle,
                      })),
                      empty: 'Toutes les régions',
                    },
                    {
                      label: 'Année',
                      name: 'annee',
                      value: filters.annee,
                      options: Array.from(
                        new Set(projects.map(p => p.year).filter(Boolean))
                      )
                        .sort((a, b) => b - a)
                        .map(year => ({ id: year, label: String(year) })),
                      empty: 'Toutes les années',
                    },
                    {
                      label: 'Public cible',
                      name: 'publicCibleId',
                      value: filters.publicCibleId,
                      options: references.PUBLIC_CIBLE.map(item => ({
                        id: item.id,
                        label: item.libelle,
                      })),
                      empty: 'Tous les publics',
                    },
                    {
                      label: 'Partenaire',
                      name: 'partenaireId',
                      value: filters.partenaireId,
                      options: partnersList.map(item => ({
                        id: item.id,
                        label: item.nom,
                      })),
                      empty: 'Tous les partenaires',
                    },
                    {
                      label: 'Statut',
                      name: 'statut',
                      value: filters.statut,
                      options: [
                        { id: 'EN_COURS', label: 'En cours' },
                        { id: 'EN_SUSPENDU', label: 'Suspendu' },
                        { id: 'EN_PREPARATION', label: 'En préparation' },
                        { id: 'TERMINE', label: 'Terminé' },
                      ],
                      empty: 'Tous les statuts',
                    },
                  ].map(filter => (
                    <SearchableSelect
                      key={filter.name}
                      label={filter.label}
                      value={filter.value}
                      options={filter.options}
                      empty={filter.empty}
                      onChange={value => onFilterChange(filter.name, value)}
                    />
                  ))}

                  {hasFilters && (
                    <button
                      onClick={resetFilters}
                      className="text-sm font-semibold text-[#914000] hover:underline"
                    >
                      Réinitialiser les filtres
                    </button>
                  )}
                </div>
              </div>
            </aside>

            {/* PROJETS */}
            <div className="min-w-0">

              <div className="flex items-center justify-between gap-3 mb-5">
                <p className="text-sm text-slate-700">
                  <strong className="text-slate-900">{pagination.total}</strong>
                  {' '}sur {pagination.total} projet{pagination.total > 1 ? 's' : ''}
                </p>
              </div>

              {filtered.length === 0 ? (
                <div className="bg-white rounded-2xl p-12 text-center">
                  <p className="font-semibold text-slate-700">
                    Aucun projet ne correspond à votre recherche.
                  </p>
                  <button
                    onClick={resetFilters}
                    className="mt-4 text-sm font-semibold text-[#914000] hover:underline"
                  >
                    Effacer les filtres
                  </button>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">

                  {filtered.map(p => (
                    <button
                      key={p.id}
                      onClick={() => navigate('project-detail', p.id)}
                      className="group text-left bg-white rounded-2xl overflow-hidden border border-slate-200 hover:shadow-lg hover:-translate-y-1 transition-all duration-300"
                    >

                      {/* Image du projet ou illustration par défaut */}
                      <div className="relative w-full h-48 overflow-hidden bg-[#f8f0e5]">
                        {p.image ? (
                          <img
                            src={p.image}
                            alt={p.title}
                            className="absolute inset-0 w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                              e.currentTarget.nextElementSibling?.classList.remove('hidden');
                            }}
                          />
                        ) : null}
                        {!p.image && (
                          <div className="absolute inset-0 w-full h-full">
                            <ProjectVisual domain={p.domain} />
                          </div>
                        )}

                        <div className="absolute top-3 left-3 z-10">
                          <span className={`px-3 py-1.5 rounded-full text-xs font-bold ${statusColor(p.status)}`}>
                            {p.status === 'EN_COURS' ? 'En cours'
                              : p.status === 'EN_PREPARATION' ? 'En préparation'
                                : p.status === 'EN_SUSPENDU' ? 'Suspendu'
                                  : p.status === 'TERMINE' ? 'Terminé'
                                    : p.status}
                          </span>
                        </div>
                      </div>


                      {/* Contenu */}
                      <div className="p-5">
                        <div className="flex flex-wrap items-center gap-2 mb-3">
                          <span className="text-sm font-bold text-[#914000]">
                            {p.domain}
                          </span>
                          {p.region && (
                            <>
                              <span className="text-slate-300">·</span>
                              <span className="text-sm text-slate-600">
                                {p.region}
                              </span>
                            </>
                          )}
                        </div>

                        <h3 className="text-xl font-bold text-slate-900 leading-snug mb-3 group-hover:text-[#914000] transition-colors">
                          {p.title}
                        </h3>

                        <p className="text-sm text-slate-600 leading-relaxed min-h-10">
                          {p.description || 'Découvrez les détails de ce projet.'}
                        </p>

                        <div className="border-t border-slate-200 mt-6 pt-4">
                          <p className="text-base font-bold text-emerald-900">
                            {p.beneficiariesText || 'Non renseignés'}
                          </p>
                          <p className="text-xs text-slate-500 mt-1">
                            Bénéficiaires
                          </p>

                          <div className="mt-4 flex items-center justify-between">
                            <span className="text-sm font-bold text-[#914000] group-hover:underline">
                              Voir le projet →
                            </span>
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}

                </div>
              )}

              {/* PAGINATION */}
              {pagination.totalPages > 1 && (
                <div className="flex items-center justify-center gap-4 mt-10">
                  <button
                    onClick={() => onPageChange(pagination.page - 1)}
                    disabled={pagination.page <= 1}
                    className="px-4 py-2 rounded-lg border border-slate-300 text-sm disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white"
                  >
                    Précédent
                  </button>

                  <span className="text-sm text-slate-600">
                    Page {pagination.page} sur {pagination.totalPages}
                  </span>

                  <button
                    onClick={() => onPageChange(pagination.page + 1)}
                    disabled={pagination.page >= pagination.totalPages}
                    className="px-4 py-2 rounded-lg border border-slate-300 text-sm disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white"
                  >
                    Suivant
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

    </>
  );
}

type ProjectDetailContentProps = {
  project: ApiProjectDetail;
};

function ProjectDetailContent({
  project,
}: ProjectDetailContentProps) {
  const { navigate } = useNavigation();

  const objectives = project.objectifs?.split('\n').filter(Boolean) ?? [];
  const activities = project.activites?.split('\n').filter(Boolean) ?? [];
  const results = project.resultats?.split('\n').filter(Boolean) ?? [];

  const formatDate = (date: string | null) => {
    if (!date) return 'Non renseignée';

    return new Date(date).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const formatBudget = (budget: number) =>
    new Intl.NumberFormat('fr-FR').format(budget);

  const statusLabels: Record<string, string> = {
    EN_COURS: 'En cours',
    EN_SUSPENDU: 'Suspendu',
    EN_PREPARATION: 'En préparation',
    TERMINE: 'Terminé',
  };

  const statusStyles: Record<string, string> = {
    EN_COURS: 'bg-green-100 text-green-800',
    EN_SUSPENDU: 'bg-red-100 text-red-800',
    EN_PREPARATION: 'bg-amber-100 text-amber-800',
    TERMINE: 'bg-slate-100 text-slate-700',
  };

  return (
    <>
      <PageHero
        title={project.titre}
        subtitle="Découvrez les détails de ce projet."
        breadcrumbs={[
          { label: 'Projets', page: 'projects' },
          { label: project.titre },
        ]}
      />

      <section className="bg-[#f3f5f4] py-10">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-7">

            {/* COLONNE PRINCIPALE */}
            <div className="lg:col-span-2 space-y-6">

              {/* Présentation */}
              <div className="bg-white rounded-2xl overflow-hidden border border-slate-200">

                {/* Image ou illustration de remplacement */}
                {project.imageUrl ? (
                  <img
                    src={project.imageUrl}
                    alt={project.titre}
                    className="w-full h-[320px] md:h-[420px] object-cover"
                  />
                ) : (
                  <div className="h-[320px] md:h-[420px] bg-[#f8f0e5] relative overflow-hidden flex items-center justify-center">
                    <div className="absolute w-72 h-72 rounded-full bg-[#f3dfc7] -top-20 -right-10" />
                    <div className="absolute w-80 h-80 rounded-full bg-[#e5efe8] -bottom-40 -left-10" />

                    <div className="relative z-10 w-44 h-44 rounded-[35%] border-2 border-[#d8b58d] bg-[#fffaf0] flex items-center justify-center">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#914000"
                        strokeWidth="1.7"
                        className="w-20 h-20"
                      >
                        <rect x="3" y="7" width="18" height="14" rx="1" />
                        <path d="M8 7V4h8v3M3 12h18M10 12v2h4v-2" />
                      </svg>
                    </div>
                  </div>
                )}

                <div className="p-6 md:p-8 space-y-5">

                  <div className="flex items-center gap-3 flex-wrap">
                    <span className={`px-3 py-1.5 rounded-full text-xs font-semibold ${statusStyles[project.statut] ?? 'bg-slate-100 text-slate-700'
                      }`}>
                      {statusLabels[project.statut] ?? project.statut}
                    </span>

                    <span className="text-sm text-slate-600">
                      {project.domaine?.titre ?? 'Projet'}
                    </span>
                  </div>

                  <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-3">
                      Présentation du projet
                    </h2>

                    <p className="text-slate-600 leading-relaxed">
                      {project.presentation || project.resume || 'Aucune présentation disponible.'}
                    </p>
                  </div>

                  {project.beneficiaires && (
                    <div className="bg-[#fff4e8] rounded-xl p-5">
                      <p className="text-sm text-[#81400d]">
                        <strong>Bénéficiaires :</strong> {project.beneficiaires}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Objectifs et activités */}
              <div className="grid md:grid-cols-2 gap-5">
                {objectives.length > 0 && (
                  <div className="bg-white border border-slate-200 rounded-2xl p-6">
                    <h2 className="text-xl font-bold text-green-900 mb-5">
                      Objectifs
                    </h2>

                    <ul className="space-y-4">
                      {objectives.map((item, index) => (
                        <li key={index} className="flex gap-3 text-sm text-slate-700 leading-relaxed">
                          <span className="text-[#914000]">•</span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {activities.length > 0 && (
                  <div className="bg-white border border-slate-200 rounded-2xl p-6">
                    <h2 className="text-xl font-bold text-green-900 mb-5">
                      Activités
                    </h2>

                    <ul className="space-y-4">
                      {activities.map((item, index) => (
                        <li key={index} className="flex gap-3 text-sm text-slate-700 leading-relaxed">
                          <span className="text-[#914000]">•</span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Résultats */}
              {results.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-2xl p-6">
                  <h2 className="text-xl font-bold text-green-900 mb-4">
                    Résultats
                  </h2>

                  <ul className="space-y-3">
                    {results.map((item, index) => (
                      <li key={index} className="text-slate-700 text-sm leading-relaxed">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Histoires d'impact */}
              {project.histoiresImpact?.length > 0 && (
                <div>
                  <h2 className="text-2xl font-bold text-slate-900 mb-4">
                    Histoires d’impact
                  </h2>

                  <div className="space-y-4">
                    {project.histoiresImpact.map((story, index) => (
                      <div
                        key={index}
                        className="bg-[#e9f6ee] rounded-2xl p-6 md:p-7 text-green-900"
                      >
                        <div className="flex items-center gap-3 mb-5">
                          <div className="w-12 h-12 rounded-full bg-green-900 text-white flex items-center justify-center text-2xl font-bold">
                            “
                          </div>

                          <h3 className="font-bold text-lg">
                            {story.titre}
                          </h3>
                        </div>

                        <p className="leading-relaxed mb-5">
                          {story.recit}
                        </p>

                        <p className="text-sm">
                          <strong>{story.nomTemoin}</strong>
                          {story.fonctionTemoin && ` · ${story.fonctionTemoin}`}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Actualités */}
              {project.actualites?.length > 0 && (
                <div>
                  <h2 className="text-2xl font-bold text-slate-900 mb-5">
                    Actualités associées
                  </h2>

                  <div className="space-y-4">
                    {project.actualites.map(item => (
                      <button
                        key={item.id}
                        onClick={() => navigate('news-detail', item.slug)}
                        className="w-full text-left bg-white border border-slate-200 rounded-2xl p-5 hover:border-orange-300 transition-colors"
                      >
                        <p className="text-sm text-slate-500 mb-3">
                          {item.categorie?.libelle ?? 'Actualité'}
                          {' · '}
                          {formatDate(item.datePublication)}
                        </p>

                        <h3 className="font-bold text-[#914000] mb-2">
                          {item.titre} →
                        </h3>

                        <p className="text-sm text-slate-600">
                          {item.resume}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Médias et documents */}
{(project.medias?.length > 0 || project.documents?.length > 0) && (
  <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-6">
    <h2 className="text-xl font-bold text-slate-900 mb-3">
      Médias et documents
    </h2>

    <p className="text-sm text-slate-600">
      Des médias ou documents sont disponibles pour ce projet.
      Leur affichage sera ajouté après vérification de leur structure.
    </p>
  </div>
)}
            </div>

            {/* COLONNE DROITE : INFORMATIONS */}
            <aside>
              <div className="bg-white border border-slate-200 rounded-2xl p-6 lg:sticky lg:top-24">

                <h2 className="text-xl font-bold text-slate-900 mb-5">
                  Informations clés
                </h2>

                {/* Budget */}
                <div className="space-y-4 text-sm">

                  {project.budget != null && (
                    <div className="bg-[#fff4e8] rounded-xl p-5">
                      <p className="text-sm font-bold text-[#81400d] mb-2">
                        Budget
                      </p>
                      <p className="text-2xl font-extrabold text-[#81400d]">
                        {formatBudget(project.budget)}
                      </p>
                    </div>
                  )}

                  {project.zone && (
                    <div>
                      <p className="font-bold text-slate-900">Zone</p>
                      <p className="text-slate-600">{project.zone}</p>
                    </div>
                  )}

                  {project.region?.libelle && (
                    <div>
                      <p className="font-bold text-slate-900">Région</p>
                      <p className="text-slate-600">{project.region.libelle}</p>
                    </div>
                  )}

                  {project.publicCible?.libelle && (
                    <div>
                      <p className="font-bold text-slate-900">Public cible</p>
                      <p className="text-slate-600">{project.publicCible.libelle}</p>
                    </div>
                  )}

                  {project.dateDebut && (
                    <div>
                      <p className="font-bold text-slate-900">Début</p>
                      <p className="text-slate-600">{formatDate(project.dateDebut)}</p>
                    </div>
                  )}

                  {project.dateFin && (
                    <div>
                      <p className="font-bold text-slate-900">Fin</p>
                      <p className="text-slate-600">{formatDate(project.dateFin)}</p>
                    </div>
                  )}

                </div>

                <div className="border-t border-slate-200 my-6" />

                {project.partenaires.length > 0 && (
                  <>
                    <div className="border-t border-slate-200 my-6" />

                    <h3 className="font-bold text-slate-900 mb-4">
                      Partenaires
                    </h3>

                    <div className="space-y-4">
                      {project.partenaires.map((item, index) => (
                        <div key={index}>
                          <p className="font-semibold text-sm text-slate-900">
                            {item.partenaire.nom}
                          </p>
                          {item.role && (
                            <p className="text-sm text-slate-600">
                              {item.role}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}

                <button
                  onClick={() => navigate('projects')}
                  className="mt-8 text-sm font-bold text-[#914000] hover:underline"
                >
                  ← Retour aux projets
                </button>
              </div>
            </aside>

          </div>
        </div>
      </section>
    </>
  );
}
export default function ProjectsPage(
  props: Omit<
    Parameters<typeof ProjectsPageContent>[0],
    | 'projects'
    | 'domains'
    | 'newsItems'
    | 'search'
    | 'onSearchChange'
    | 'pagination'
    | 'onPageChange'
    | 'references'
    | 'partnersList'
    | 'filters'
    | 'onFilterChange'
  >
) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  const [filters, setFilters] = useState({
    domaineId: '',
    regionId: '',
    annee: '',
    publicCibleId: '',
    partenaireId: '',
    statut: '',
  });

  const { selectedId } = useNavigation();

  const q_projectDetail = useProject(
    props.detail ? selectedId ?? undefined : undefined
  );

  const q_projects = useProjects({
    page,
    pageSize: 9,
    q: search,
    domaineId: filters.domaineId
      ? Number(filters.domaineId)
      : undefined,
    regionId: filters.regionId
      ? Number(filters.regionId)
      : undefined,
    annee: filters.annee
      ? Number(filters.annee)
      : undefined,
    publicCibleId: filters.publicCibleId
      ? Number(filters.publicCibleId)
      : undefined,
    partenaireId: filters.partenaireId
      ? Number(filters.partenaireId)
      : undefined,
    statut: filters.statut
      ? filters.statut as
      | 'EN_COURS'
      | 'EN_SUSPENDU'
      | 'EN_PREPARATION'
      | 'TERMINE'
      : undefined,
  });

  const q_domains = useDomains();
  const q_newsItems = useNews();
  const q_references = useReferences();
  const q_partners = usePartners();

  const handleFilterChange = (name: string, value: string) => {
    setFilters(previous => ({
      ...previous,
      [name]: value,
    }));
    setPage(1);
  };

  if (props.detail && selectedId) {
    return (
      <QueryState queries={[q_projectDetail]}>
        {() => (
          <ProjectDetailContent
            project={q_projectDetail.data!}
          />
        )}
      </QueryState>
    );
  }

  return (
    <QueryState
      queries={[
        q_projects,
        q_domains,
        q_newsItems,
        q_references,
        q_partners,
      ]}
    >
      {() => (
        <ProjectsPageContent
          {...props}
          detail={false}
          projects={q_projects.data!.items.map(mapApiProject)}
          domains={q_domains.data!}
          newsItems={q_newsItems.data!}
          references={q_references.data!}
          partnersList={q_partners.data!}
          filters={filters}
          onFilterChange={handleFilterChange}
          search={search}
          onSearchChange={value => {
            setSearch(value);
            setPage(1);
          }}
          pagination={q_projects.data!.meta}
          onPageChange={setPage}
        />
      )}
    </QueryState>
  );
}