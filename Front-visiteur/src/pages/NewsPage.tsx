
import { useMemo, useState } from 'react';
import PageHero from '../components/PageHero';
import { useNavigation } from '../context/NavigationContext';
import QueryState from '../components/QueryState';
import { useNews, useNewsItem } from '../hooks/queries';
import type { NewsItem } from '../types';

type Props = { detail?: boolean };

function formatNewsDate(date: string) {
  if (!date) return '';

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return date;

  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsedDate);
}

function NewsImage({
  image,
  title,
  className,
}: {
  image: string;
  title: string;
  className: string;
}) {
  if (image) {
    return (
      <img
        src={image}
        alt={title}
        loading="lazy"
        className={className}
        onError={event => {
          event.currentTarget.style.display = 'none';
        }}
      />
    );
  }

  return (
    <div
      className={`${className} flex items-center justify-center bg-gradient-to-br from-[#004D29] to-[#008B3D]`}
      aria-hidden="true"
    >
      <svg
        className="h-12 w-12 text-white/80"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.5}
          d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h7l2 2h5a2 2 0 012 2v10zM7 11h10M7 15h7"
        />
      </svg>
    </div>
  );
}

function NewsPageContent({
  detail,
  newsItems,
  article,
}: Props & {
  newsItems: NewsItem[];
  article?: NewsItem;
}) {
  const { navigate } = useNavigation();
  const [activeCategory, setActiveCategory] = useState('Toutes');
  const [search, setSearch] = useState('');

  // Catégories récupérées directement depuis les actualités de l'API.
  const categories = useMemo(
    () => [
      'Toutes',
      ...Array.from(new Set(newsItems.map(item => item.category).filter(Boolean))),
    ],
    [newsItems],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('fr');

    return newsItems.filter(item => {
      const matchesCategory =
        activeCategory === 'Toutes' || item.category === activeCategory;

      const matchesSearch =
        !query ||
        `${item.title} ${item.summary} ${item.category}`
          .toLocaleLowerCase('fr')
          .includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, newsItems, search]);

  // En attendant un champ "misEnAvant" dans le type,
  // le premier article sert d'article principal.
  const featured = filtered.find(item => item.misEnAvant) ?? filtered[0];

  const gridItems =
    activeCategory === 'Toutes' && !search && featured
      ? filtered.filter(item => item.id !== featured.id)
      : filtered;

  if (detail && article) {
    const related = newsItems
      .filter(item => item.id !== article.id)
      .slice(0, 3);

    return (
      <>
        <PageHero
          title={article.title}
          breadcrumbs={[
            { label: 'Actualités', page: 'news' },
            { label: article.category },
          ]}
          compact
        />

        <article className="bg-white py-12">
          <div className="mx-auto max-w-4xl px-4">
            <div className="mb-6 flex flex-wrap items-center gap-3 text-sm">
              <span className="rounded-full bg-[#F56600]/10 px-3 py-1.5 font-semibold text-[#C34F00]">
                {article.category}
              </span>

              <time className="text-slate-500">
                {formatNewsDate(article.date)}
              </time>

              {article.organisation && (
                <span className="font-semibold text-[#006B35]">
                  Publié par {article.organisation.sigle ||
                    article.organisation.denomination}
                </span>
              )}
            </div>

            <div className="mb-10 h-72 overflow-hidden rounded-2xl bg-slate-100 sm:h-[28rem]">
              <NewsImage
                image={article.image}
                title={article.title}
                className="h-full w-full object-cover"
              />
            </div>

            <p className="mb-8 border-l-4 border-[#F56600] pl-5 text-lg font-medium leading-relaxed text-slate-700">
              {article.summary}
            </p>

            {article.content ? (
              <div
                className="prose max-w-none text-base leading-8 text-slate-700"
                dangerouslySetInnerHTML={{ __html: article.content }}
              />
            ) : (
              <p className="text-slate-400">
                Aucun contenu disponible pour cet article.
              </p>
            )}

            <div className="mt-12 border-t border-slate-200 pt-7">
              <button
                onClick={() => navigate('news')}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#006B35] hover:underline"
              >
                <span aria-hidden="true">←</span>
                Toutes les actualités
              </button>
            </div>
          </div>
        </article>

        {related.length > 0 && (
          <section className="bg-[#F5F7F6] py-12">
            <div className="mx-auto max-w-4xl px-4">
              <h2 className="mb-6 text-2xl font-bold text-[#1A1A1A]">
                À lire également
              </h2>

              <div className="grid gap-4 sm:grid-cols-3">
                {related.map(item => (
                  <button
                    key={item.id}
                    onClick={() => navigate('news-detail', item.slug)}
                    className="group overflow-hidden rounded-xl border border-slate-200 bg-white text-left transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <NewsImage
                      image={item.image}
                      title={item.title}
                      className="h-32 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />

                    <div className="p-4">
                      <p className="mb-1 text-xs font-semibold text-[#008B3D]">
                        {item.category}
                      </p>

                      <h3 className="line-clamp-2 text-sm font-bold text-slate-900">
                        {item.title}
                      </h3>

                      <time className="mt-2 block text-xs text-slate-400">
                        {formatNewsDate(item.date)}
                      </time>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}
      </>
    );
  }

  return (
    <>
      <PageHero
        title="Actualités & événements"
        subtitle="Suivez les communiqués, initiatives et actions publiés par la CAPH-CI et son réseau."
        breadcrumbs={[{ label: 'Actualités' }]}
      />

      {/* Recherche et catégories */}
      <section
        className="border-b border-slate-200 bg-[#F5F7F6] py-7"
        aria-label="Filtrer les actualités"
      >
        <div className="mx-auto max-w-7xl px-4">
          <label htmlFor="news-search" className="sr-only">
            Rechercher une actualité
          </label>

          <div className="relative max-w-2xl">
            <svg
              className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="m21 21-4.35-4.35m2.1-5.4a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z"
              />
            </svg>

            <input
              id="news-search"
              type="search"
              placeholder="Rechercher une actualité..."
              value={search}
              onChange={event => setSearch(event.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-12 pr-4 text-sm outline-none transition focus:border-[#008B3D] focus:ring-2 focus:ring-[#008B3D]/20"
            />
          </div>
          <div
            className="mt-5 hidden sm:flex gap-2 overflow-x-auto pb-1"
            role="tablist"
            aria-label="Catégories d'actualités"
          >
            {categories.map(category => (
              <button
                key={category}
                role="tab"
                aria-selected={activeCategory === category}
                onClick={() => setActiveCategory(category)}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition-colors ${activeCategory === category
                  ? 'bg-[#006B35] text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-[#008B3D] hover:text-[#006B35]'
                  }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Liste des actualités */}
      <section className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4">
          {/* Article principal */}
          {featured && activeCategory === 'Toutes' && !search && (
            <button
              onClick={() => navigate('news-detail', featured.slug)}
              className="group mb-10 w-full overflow-hidden rounded-2xl border border-slate-200 bg-[#F5F7F6] text-left transition-all hover:shadow-lg"
            >
              <div className="grid lg:grid-cols-[1.15fr_1fr]">
                <div className="h-64 overflow-hidden bg-slate-100 lg:h-[25rem]">
                  <NewsImage
                    image={featured.image}
                    title={featured.title}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </div>

                <div className="flex flex-col justify-center p-7 sm:p-10">
                  <div className="mb-4 flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#F56600] px-3 py-1 text-xs font-bold text-white">
                      À la une
                    </span>

                    <span className="text-xs font-semibold text-[#006B35]">
                      {featured.category}
                    </span>
                  </div>

                  <h2 className="mb-4 text-2xl font-bold leading-tight text-[#1A1A1A] sm:text-3xl">
                    {featured.title}
                  </h2>

                  <p className="mb-6 line-clamp-3 text-sm leading-7 text-slate-600">
                    {featured.summary}
                  </p>

                  <div className="flex items-center justify-between gap-4">
                    <time className="text-xs text-slate-500">
                      {formatNewsDate(featured.date)}
                    </time>

                    <span className="text-sm font-bold text-[#006B35] group-hover:underline">
                      Lire l’actualité →
                    </span>
                  </div>
                </div>
              </div>
            </button>
          )}

          {/* Cartes des actualités */}
          {gridItems.length > 0 && (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {gridItems.map(item => (
                <button
                  key={item.id}
                  onClick={() => navigate('news-detail', item.slug)}
                  className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left transition-all hover:-translate-y-1 hover:border-[#008B3D]/40 hover:shadow-lg"
                >
                  <div className="h-48 overflow-hidden bg-slate-100">
                    <NewsImage
                      image={item.image}
                      title={item.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <span className="text-xs font-bold text-[#C34F00]">
                        {item.category}
                      </span>

                      <time className="shrink-0 text-xs text-slate-400">
                        {formatNewsDate(item.date)}
                      </time>
                    </div>

                    <h2 className="mb-2 line-clamp-2 text-base font-bold leading-snug text-[#1A1A1A]">
                      {item.title}
                    </h2>

                    <p className="mb-5 line-clamp-3 text-sm leading-6 text-slate-600">
                      {item.summary}
                    </p>

                    <span className="mt-auto text-sm font-bold text-[#006B35] group-hover:underline">
                      Lire la suite →
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Aucun résultat */}
          {filtered.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-[#F5F7F6] px-6 py-16 text-center">
              <div className="text-4xl" aria-hidden="true">
                📰
              </div>

              <h2 className="mt-4 font-bold text-slate-900">
                Aucune actualité trouvée
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Modifiez votre recherche ou choisissez une autre catégorie.
              </p>

              <button
                onClick={() => {
                  setSearch('');
                  setActiveCategory('Toutes');
                }}
                className="mt-5 text-sm font-semibold text-[#006B35] hover:underline"
              >
                Réinitialiser les filtres
              </button>
            </div>
          )}
        </div>
      </section>
    </>
  );
}


export default function NewsPage(props: Props) {
  const { selectedId } = useNavigation();

  const q_newsItems = useNews();

  // selectedId contient directement le slug de l'actualité.
  const q_newsItem = useNewsItem(
    props.detail ? selectedId ?? undefined : undefined,
  );

  return (
    <QueryState
      queries={[
        q_newsItems,
        ...(props.detail ? [q_newsItem] : []),
      ]}
    >
      {() => (
        <NewsPageContent
          {...props}
          newsItems={q_newsItems.data!}
          article={props.detail ? q_newsItem.data : undefined}
        />
      )}
    </QueryState>
  );
}

