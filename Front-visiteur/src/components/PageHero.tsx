
import { useNavigation } from '../context/NavigationContext';

type Crumb = {
  label: string;
  page?: string;
};

type HeroAction = {
  label: string;
  onClick: () => void;
  variant?: 'primary' | 'secondary';
};

type Props = {
  title: string;
  subtitle?: string;
  breadcrumbs?: Crumb[];
  compact?: boolean;
  children?: React.ReactNode;
  actions?: HeroAction[];
};

export default function PageHero({
  title,
  subtitle,
  breadcrumbs,
  compact,
  children,
  actions,
}: Props) {
  const { navigate, goBack } = useNavigation();

  return (
    <section
      className={`bg-blue-800 text-white ${
        compact ? 'py-2' : 'py-3'
      } sticky top-[var(--header-h,96px)] z-40 shadow-md`}
    >
      <div className="max-w-7xl mx-auto px-4">

        {/* Breadcrumb */}
        {breadcrumbs && (
          <nav aria-label="Fil d'Ariane" className="mb-2">
            <ol className="flex items-center gap-2 text-sm text-slate-700 flex-wrap">
              <li>
                <button
                  onClick={() => navigate('home')}
                  className="hover:text-blue-100 transition-colors cursor-pointer"
                >
                  Accueil
                </button>
              </li>

              {breadcrumbs.map((crumb, i) => (
                <li key={i} className="flex items-center gap-2">
                  <span aria-hidden="true">/</span>

                  {crumb.page ? (
                    <button
                      onClick={() => navigate(crumb.page as any)}
                      className="hover:text-blue-100 transition-colors cursor-pointer"
                    >
                      {crumb.label}
                    </button>
                  ) : (
                    <span className="text-white" aria-current="page">
                      {crumb.label}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}

        <div className="flex items-start gap-4">
          <button
            onClick={goBack}
            type="button"
            className="mt-1 !w-6 !h-6 !min-w-0 !min-h-0 !p-0 rounded-md bg-white/10 hover:bg-white/20 transition-colors text-white flex-shrink-0 flex items-center justify-center"
            aria-label="Retour"
          >
            <svg
              className="w-3 h-3"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
              />
            </svg>
          </button>

         
<div className="flex-1">
  <h1 className="text-2xl sm:text-3xl lg:text-lg font-bold font-display">
    {title}
  </h1>

  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 mt-2">
    {subtitle && (
      <p className="text-slate-100 lg:text-xs text-base max-w-2xl">
        {subtitle}
      </p>
    )}

    {actions && actions.length > 0 && (
      <div className="flex flex-wrap items-center gap-3 lg:flex-shrink-0">
        {actions.map((action, index) => (
          <button
            key={index}
            type="button"
            onClick={action.onClick}
         className={
  action.variant === 'secondary'
    ? 'inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-orange-400 text-white font-semibold text-sm hover:bg-white/10 hover:border-orange-300 transition-all cursor-pointer'
    : 'inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-orange-500 border-2 border-orange-300 text-whitefont-semibold text-sm cursor-pointer'
}
          >
            {action.label}

            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 12h14m-7-7l7 7-7 7"
              />
            </svg>
          </button>
        ))}
      </div>
    )}
  </div>

  {children}
</div>

        </div>
      </div>
    </section>
  );
}
