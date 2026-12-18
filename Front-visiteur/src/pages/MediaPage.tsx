
import { useEffect, useRef, useState } from 'react';
import PageHero from '../components/PageHero';
import QueryState from '../components/QueryState';
import { useMedia, useAlbums, useAlbum } from '../hooks/queries';
import type { MediaItem, ApiMedia, ApiAlbum } from '../types';

type Tab = 'photos' | 'videos';

const mapApiMedia = (item: ApiMedia): MediaItem => ({
  id: String(item.id),
  type: item.type === 'PHOTO' ? 'photo' : 'video',
  title: item.titre,
  legend: item.legende,
  category: item.type === 'PHOTO' ? 'Photo' : 'Vidéo',
  date: '',
  src: item.url,
  subtitles: Boolean(item.sousTitresUrl),
  duration: item.duree ? String(item.duree) : undefined,
});

function MediaPageContent({
  mediaItems,
  page,
  total,
  totalPages,
  onPageChange,
  albums,
  selectedAlbumSlug,
  onAlbumSelect,
  albumLoading,
}: {
  mediaItems: MediaItem[];
  page: number;
  total: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  albums: ApiAlbum[];
  selectedAlbumSlug: string | null;
  onAlbumSelect: (slug: string | null) => void;
  albumLoading: boolean;
}) {
  const [tab, setTab] = useState<Tab>('photos');
  const [selected, setSelected] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const photos = mediaItems.filter((item) => item.type === 'photo');
  const videos = mediaItems.filter((item) => item.type === 'video');

  const current = tab === 'photos' ? photos : videos;
// Recherche et filtre des albums
const [albumSearch, setAlbumSearch] = useState('');
const [albumDropdownOpen, setAlbumDropdownOpen] = useState(false);

const filteredAlbums = albums.filter((album) =>
  album.titre.toLowerCase().includes(albumSearch.toLowerCase())
);

const selectedAlbum = albums.find(
  (album) => album.slug === selectedAlbumSlug
);
  const filtered = current.filter((item) =>
    item.title.toLowerCase().includes(search.toLowerCase())
  );

  const selectedIndex = filtered.findIndex(
    (item) => item.id === selected
  );

  const selectedItem = filtered.find(
    (item) => item.id === selected
  );

  const showPrevious = () => {
    if (filtered.length < 2 || selectedIndex < 0) return;

    const previousIndex =
      (selectedIndex - 1 + filtered.length) % filtered.length;

    setSelected(filtered[previousIndex].id);
  };

  const showNext = () => {
    if (filtered.length < 2 || selectedIndex < 0) return;

    const nextIndex = (selectedIndex + 1) % filtered.length;

    setSelected(filtered[nextIndex].id);
  };

  // Gestion du focus et du clavier dans la visionneuse.
  const closeRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!selected) {
      triggerRef.current?.focus();
      triggerRef.current = null;
      return;
    }

    if (!triggerRef.current) {
      triggerRef.current = document.activeElement as HTMLElement | null;
    }

    closeRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelected(null);
      } else if (event.key === 'ArrowRight') {
        showNext();
      } else if (event.key === 'ArrowLeft') {
        showPrevious();
      } else if (event.key === 'Tab') {
        event.preventDefault();
        closeRef.current?.focus();
      }
    };

    window.addEventListener('keydown', onKey);

    return () => window.removeEventListener('keydown', onKey);
  }, [selected, filtered]);

  const handleTabChange = (newTab: Tab) => {
    setTab(newTab);
    setSelected(null);
    setSearch('');
  };

  const resetFilters = () => {
    setSearch('');
    onAlbumSelect(null);
  };

  return (
    <>
      {/* Hero conservé sans modification */}
      <PageHero
        title="Médiathèque"
        subtitle="Photos, vidéos, reportages, témoignages et campagnes de la CAPH-CI et de ses délégations."
        breadcrumbs={[{ label: 'Médiathèque' }]}
      />

      {/* Navigation Photos / Vidéos */}
      <div className="sticky top-16 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4">
          <div className="flex gap-0" role="tablist">
            {[
              { key: 'photos' as Tab, label: `Photos (${photos.length})` },
              { key: 'videos' as Tab, label: `Vidéos (${videos.length})` },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={tab === item.key}
                onClick={() => handleTabChange(item.key)}
                className={`border-b-2 px-7 py-4 text-sm font-semibold transition-colors ${
                  tab === item.key
                    ? 'border-orange-500 text-orange-700'
                    : 'border-transparent text-slate-600 hover:text-orange-600'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Visionneuse */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setSelected(null)}
          role="dialog"
          aria-modal="true"
          aria-label={selectedItem.title}
        >
          <div
            className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="relative flex max-h-[65vh] items-center justify-center bg-black">
              {selectedItem.type === 'video' ? (
                <video
                  key={selectedItem.id}
                  controls
                  playsInline
                  preload="metadata"
                  className="max-h-[65vh] w-full object-contain"
                  onError={(event) => {
                    console.error(
                      'Erreur de lecture vidéo :',
                      selectedItem.src,
                      event.currentTarget.error
                    );
                  }}
                >
                  <source src={selectedItem.src} />
                  Votre navigateur ne prend pas en charge la lecture vidéo.
                </video>
              ) : (
                <img
                  src={selectedItem.src}
                  alt={selectedItem.title}
                  className="max-h-[65vh] w-full object-contain"
                />
              )}

              {filtered.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={showPrevious}
                    aria-label="Média précédent"
                    className="absolute left-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-xl text-slate-800 shadow transition hover:bg-orange-500 hover:text-white"
                  >
                    &#10094;
                  </button>

                  <button
                    type="button"
                    onClick={showNext}
                    aria-label="Média suivant"
                    className="absolute right-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-xl text-slate-800 shadow transition hover:bg-orange-500 hover:text-white"
                  >
                    &#10095;
                  </button>
                </>
              )}

              {selectedItem.type === 'video' && selectedItem.subtitles && (
                <span className="absolute bottom-3 right-3 rounded bg-orange-500 px-2 py-1 text-xs font-bold text-white">
                  CC
                </span>
              )}
            </div>

            <div className="flex items-start justify-between gap-4 p-5">
              <div>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
                    {selectedItem.category}
                  </span>

                  {selectedItem.date && (
                    <span className="text-xs text-slate-400">
                      {selectedItem.date}
                    </span>
                  )}

                  {selectedItem.duration && (
                    <span className="text-xs text-slate-400">
                      {selectedItem.duration}
                    </span>
                  )}
                </div>

                <h3 className="font-display text-lg font-bold text-slate-900">
                  {selectedItem.legend || selectedItem.title}
                </h3>

                {selectedItem.legend && (
                  <p className="mt-1 text-sm text-slate-500">
                    {selectedItem.title}
                  </p>
                )}
              </div>

              <button
                ref={closeRef}
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-800"
                aria-label="Fermer"
              >
                <svg
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Galerie */}
      <section className="min-h-[500px] bg-white py-10 md:py-12">
        <div className="mx-auto max-w-7xl px-4">

          {/* Recherche et sélection d'album */}
          <div className="mb-9 flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <label htmlFor="media-search" className="sr-only">
                Rechercher un média
              </label>

              <svg
                className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>

              <input
                id="media-search"
                type="search"
                placeholder="Rechercher un titre..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-12 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
              />
            </div>

         
<div className="relative w-full md:w-60">
  <label htmlFor="album-search" className="sr-only">
    Rechercher un album
  </label>

  <div className="relative">
    <input
      id="album-search"
      type="text"
      value={
        albumDropdownOpen
          ? albumSearch
          : selectedAlbum?.titre || ''
      }
      placeholder="Rechercher un album..."
      onFocus={() => {
        setAlbumSearch('');
        setAlbumDropdownOpen(true);
      }}
      onChange={(event) => {
        setAlbumSearch(event.target.value);
        setAlbumDropdownOpen(true);
        if (selectedAlbumSlug) onAlbumSelect(null);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          setAlbumDropdownOpen(false);
          setAlbumSearch('');
        }
      }}
      className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-4 pr-10 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
    />

    <svg
      className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M19 9l-7 7-7-7"
      />
    </svg>
  </div>

  {albumDropdownOpen && (
    <>
      <button
        type="button"
        aria-label="Fermer la liste des albums"
        className="fixed inset-0 z-30 cursor-default"
        onClick={() => {
          setAlbumDropdownOpen(false);
          setAlbumSearch('');
        }}
      />

      <div className="absolute left-0 right-0 top-full z-40 mt-2 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white py-2 shadow-xl">
        <button
          type="button"
          onClick={() => {
            onAlbumSelect(null);
            setAlbumSearch('');
            setAlbumDropdownOpen(false);
          }}
          className={`flex w-full items-center justify-between px-4 py-3 text-left text-sm transition hover:bg-orange-50 ${
            !selectedAlbumSlug
              ? 'font-semibold text-orange-700'
              : 'text-slate-700'
          }`}
        >
          Tous les albums
        </button>

        {filteredAlbums.map((album) => (
          <button
            key={album.id}
            type="button"
            onClick={() => {
              onAlbumSelect(album.slug);
              setAlbumSearch('');
              setAlbumDropdownOpen(false);
            }}
            className={`flex w-full items-center justify-between px-4 py-3 text-left text-sm transition hover:bg-orange-50 ${
              selectedAlbumSlug === album.slug
                ? 'font-semibold text-orange-700'
                : 'text-slate-700'
            }`}
          >
            <span>{album.titre}</span>
            <span className="text-xs text-slate-400">
              {album._count?.medias ?? 0}
            </span>
          </button>
        ))}

        {filteredAlbums.length === 0 && (
          <p className="px-4 py-4 text-sm text-slate-400">
            Aucun album trouvé.
          </p>
        )}
      </div>
    </>
  )}
</div>

          </div>

          {/* Informations et réinitialisation */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-500" aria-live="polite">
              {filtered.length} résultat{filtered.length > 1 ? 's' : ''}
              {selectedAlbumSlug && (
                <span className="ml-1 text-orange-700">
                  dans cet album
                </span>
              )}
            </p>

            {(search || selectedAlbumSlug) && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-sm font-medium text-orange-700 transition hover:text-orange-900"
              >
                Réinitialiser les filtres
              </button>
            )}
          </div>

          {/* Chargement de l'album */}
          {albumLoading ? (
            <div className="flex min-h-64 items-center justify-center">
              <div className="text-center">
                <div className="mx-auto mb-3 h-9 w-9 animate-spin rounded-full border-4 border-orange-100 border-t-orange-500" />
                <p className="text-sm text-slate-500">
                  Chargement des médias de l'album...
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Galerie photos */}
              {tab === 'photos' && (
                <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                  {filtered.map((photo) => (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => setSelected(photo.id)}
                      className="group min-w-0 text-left"
                      aria-label={`Voir la photo : ${photo.title}`}
                    >
                      <div className="relative aspect-video overflow-hidden rounded-xl bg-slate-100">
                        <img
                          src={photo.src}
                          alt={photo.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />

                        <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/20">
                          <span className="flex h-10 w-10 scale-90 items-center justify-center rounded-full bg-white text-slate-800 opacity-0 shadow-lg transition-all group-hover:scale-100 group-hover:opacity-100">
                            <svg
                              className="h-5 w-5"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                              aria-hidden="true"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M4 8V4h4m8 0h4v4m0 8v4h-4m-8 0H4v-4"
                              />
                            </svg>
                          </span>
                        </div>
                      </div>

                      <div className="pt-3">
                        <h3 className="line-clamp-2 text-sm font-bold leading-5 text-slate-900 transition-colors group-hover:text-orange-700">
                          {photo.title}
                        </h3>

                        <p className="mt-1 text-sm text-slate-500">
                          {photo.category}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Galerie vidéos */}
              {tab === 'videos' && (
                <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                  {filtered.map((video) => (
                    <button
                      key={video.id}
                      type="button"
                      onClick={() => setSelected(video.id)}
                      className="group min-w-0 text-left"
                      aria-label={`Voir la vidéo : ${video.title}`}
                    >
                      <div className="relative aspect-video overflow-hidden rounded-xl bg-black">
                        <video
                          src={video.src}
                          preload="metadata"
                          muted
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />

                        <div className="absolute inset-0 flex items-center justify-center bg-black/20 transition-colors group-hover:bg-black/35">
                          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/95 text-xl text-orange-600 shadow-lg transition-transform group-hover:scale-110">
                            ▶
                          </span>
                        </div>

                        {video.duration && (
                          <span className="absolute bottom-3 right-3 rounded bg-black/75 px-2 py-1 text-xs font-medium text-white">
                            {video.duration}
                          </span>
                        )}
                      </div>

                      <div className="pt-3">
                        <h3 className="line-clamp-2 text-sm font-bold leading-5 text-slate-900 transition-colors group-hover:text-orange-700">
                          {video.title}
                        </h3>

                        <p className="mt-1 text-sm text-slate-500">
                          {video.category}
                        </p>

                        {video.subtitles && (
                          <p className="mt-1 text-xs text-slate-400">
                            Sous-titres disponibles
                          </p>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Aucun résultat */}
              {filtered.length === 0 && (
                <div className="py-20 text-center">
                  <div className="mb-4 text-5xl">
                    {tab === 'photos' ? '🖼️' : '🎥'}
                  </div>

                  <h3 className="font-display text-lg font-bold text-slate-800">
                    Aucun média trouvé
                  </h3>

                  <p className="mt-2 text-sm text-slate-500">
                    Aucun contenu ne correspond à votre recherche.
                  </p>

                  {(search || selectedAlbumSlug) && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="mt-5 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
                    >
                      Voir tous les médias
                    </button>
                  )}
                </div>
              )}
            </>
          )}

          {/* Pagination : uniquement pour la galerie générale */}
          {!selectedAlbumSlug && totalPages > 1 && (
            <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-6 sm:flex-row">
              <p className="text-sm text-slate-500">
                Page {page} sur {totalPages} — {total} médias
              </p>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={page === 1}
                  onClick={() => {
                    setSelected(null);
                    onPageChange(page - 1);
                  }}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:border-orange-500 hover:text-orange-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Précédent
                </button>

                {Array.from(
                  { length: totalPages },
                  (_, index) => index + 1
                ).map((number) => (
                  <button
                    key={number}
                    type="button"
                    onClick={() => {
                      setSelected(null);
                      onPageChange(number);
                    }}
                    aria-current={page === number ? 'page' : undefined}
                    className={`h-9 w-9 rounded-lg text-sm font-semibold transition ${
                      page === number
                        ? 'bg-orange-500 text-white'
                        : 'border border-slate-200 text-slate-600 hover:border-orange-500 hover:text-orange-700'
                    }`}
                  >
                    {number}
                  </button>
                ))}

                <button
                  type="button"
                  disabled={page === totalPages}
                  onClick={() => {
                    setSelected(null);
                    onPageChange(page + 1);
                  }}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:border-orange-500 hover:text-orange-700 disabled:cursor-not-allowed disabled:opacity-40"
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

export default function MediaPage() {
  const [page, setPage] = useState(1);
  const [selectedAlbumSlug, setSelectedAlbumSlug] = useState<string | null>(
    null
  );

  const q_mediaItems = useMedia(page);
  const q_albums = useAlbums();
  const q_album = useAlbum(selectedAlbumSlug ?? '');

  const handleAlbumSelect = (slug: string | null) => {
    setSelectedAlbumSlug(slug);
    setPage(1);
  };

  return (
    <QueryState queries={[q_mediaItems, q_albums]}>
      {() => {
        const albumData =
          selectedAlbumSlug && q_album.data?.slug === selectedAlbumSlug
            ? q_album.data
            : null;

        const mediaItems = selectedAlbumSlug
          ? (albumData?.medias ?? []).map(mapApiMedia)
          : q_mediaItems.data!.items;

        const total = selectedAlbumSlug
          ? mediaItems.length
          : q_mediaItems.data!.total;

        const totalPages = selectedAlbumSlug
          ? 1
          : q_mediaItems.data!.totalPages;

        return (
          <>
            <MediaPageContent
              mediaItems={mediaItems}
              page={page}
              total={total}
              totalPages={totalPages}
              onPageChange={setPage}
              albums={q_albums.data!}
              selectedAlbumSlug={selectedAlbumSlug}
              onAlbumSelect={handleAlbumSelect}
              albumLoading={Boolean(
                selectedAlbumSlug && (q_album.isLoading || q_album.isFetching)
              )}
            />

            {selectedAlbumSlug && q_album.isError && (
              <div className="mx-auto max-w-7xl px-4 py-8 text-center text-sm text-red-600">
                Impossible de charger les médias de cet album. Veuillez réessayer.
              </div>
            )}
          </>
        );
      }}
    </QueryState>
  );
}
