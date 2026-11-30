import { partners } from "../mocks/data/partners"

type PartnersMarqueeProps = {
  onExplore?: () => void
  compact?: boolean
}
function PartnerLogo({
  initials,
  name,
}: {
  initials: string
  name: string
}) {
  return (
    <div
      className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50 text-lg font-extrabold text-blue-700 font-display"
      aria-hidden="true"
    >
      {initials}
      <span className="sr-only">{name}</span>
    </div>
  )
}

export default function PartnersMarquee({
  onExplore,
  compact = false,
}: PartnersMarqueeProps) {
  const repeatedPartners = [...partners, ...partners]

  return (
    <section
      className={`overflow-hidden border-y border-slate-200 bg-white ${
        compact ? "py-7" : "py-12"
      }`}
      aria-labelledby="partner-marquee-title"
    >
      <div className="mx-auto mb-7 flex max-w-7xl items-end justify-between gap-6 px-6">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
            Agir ensemble
          </p>
          <h2
            id="partner-marquee-title"
            className="text-2xl font-bold text-slate-900 font-display"
          >
            Nos partenaires
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-500">
            Les logos officiels seront publiés après validation par la CAPH-CI.
          </p>
        </div>
        {onExplore && (
          <button
            onClick={onExplore}
            className="hidden min-h-11 flex-shrink-0 items-center gap-2 rounded-lg border border-blue-600 px-5 py-2.5 text-sm font-bold text-blue-600 transition-colors hover:bg-blue-50 sm:flex"
          >
            Découvrir les partenariats
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                d="m9 18 6-6-6-6"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}
      </div>

      <div
        className="partner-marquee relative overflow-hidden"
        aria-label="Défilement des partenaires"
      >
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-white to-transparent sm:w-32" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-white to-transparent sm:w-32" />
        <div className="partner-marquee-track gap-4 px-2">
          {repeatedPartners.map((partner, index) => (
            <div
              key={`${partner.id}-${index}`}
              className="flex w-72 flex-shrink-0 items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              aria-hidden={index >= partners.length ? true : undefined}
            >
              <PartnerLogo initials={partner.initials} name={partner.name} />
              <div className="min-w-0">
                <p className="font-bold text-slate-900 font-display">
                  {partner.name}
                </p>
                <p className="mt-1 text-xs font-semibold text-blue-600">
                  {partner.category}
                </p>
                <span className="mt-2 inline-flex rounded-full bg-slate-100 px-2 py-1 text-[0.65rem] font-bold uppercase tracking-wide text-slate-500">
                  Logo à intégrer
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {onExplore && (
        <div className="mt-6 px-6 sm:hidden">
          <button
            onClick={onExplore}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-blue-600 px-5 py-2.5 text-sm font-bold text-blue-600"
          >
            Découvrir les partenariats
          </button>
        </div>
      )}
    </section>
  )
}
