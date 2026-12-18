import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { pagePath } from '../routes/paths';
import PageHero from '../components/PageHero';
import QueryState from '../components/QueryState';
import { useAgenda, useAgendaEvent } from '../hooks/queries';
import type { AgendaEvent } from '../types';

const typeColors: Record<string, string> = {
  'Réunion institutionnelle': 'bg-blue-100 text-blue-700',
  'Journée nationale': 'bg-green-100 text-green-700',
  'Formation': 'bg-orange-100 text-orange-800',
  'Assemblée générale': 'bg-amber-100 text-amber-700',
  'Forum': 'bg-orange-100 text-orange-700',
  'Journée internationale': 'bg-green-100 text-green-700',
};

const typeBarColor: Record<string, string> = {
  'Réunion institutionnelle': 'bg-blue-500',
  'Journée nationale': 'bg-green-500',
  'Formation': 'bg-orange-500',
  'Assemblée générale': 'bg-amber-500',
  'Forum': 'bg-orange-500',
  'Journée internationale': 'bg-green-500',
};
const isSameDay = (date: string, year: number, month: number, day: number) => {
  const eventDate = new Date(date);

  return (
    eventDate.getFullYear() === year &&
    eventDate.getMonth() === month &&
    eventDate.getDate() === day
  );
};

function AgendaPageContent({
  agendaEvents,
  eventDetail,
}: {
  agendaEvents: AgendaEvent[];
  eventDetail?: AgendaEvent;
}) {
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [typeFilter, setTypeFilter] = useState('');
    const [isImageOpen, setIsImageOpen] = useState(false);
  const { eventId } = useParams();
  const routerNavigate = useNavigate();
  const selectedEventId = eventId ?? null;
  const setSelectedEventId = (id: string | null) => routerNavigate(id ? pagePath('agenda-detail', id) : pagePath('agenda'));
  const [currentMonth, setCurrentMonth] = useState(() => {
    const firstEvent = agendaEvents[0];
  

    return firstEvent
      ? new Date(`${firstEvent.dateDebut.slice(0, 10)}T12:00:00`)
      : new Date();
  });
  const types = Array.from(new Set(agendaEvents.map(e => e.type)));
  const filtered = typeFilter ? agendaEvents.filter(e => e.type === typeFilter) : agendaEvents;
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  const firstDay = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const calendarDays = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const getDayEvents = (day: number) => {
    const dateKey = [
      year,
      String(month + 1).padStart(2, '0'),
      String(day).padStart(2, '0'),
    ].join('-');

    return filtered.filter(
      event => event.dateDebut.slice(0, 10) === dateKey
    );
  };
  const selectedEvent =
    eventDetail ?? agendaEvents.find(e => e.slug === selectedEventId);

  // Event detail view
  if (selectedEventId && selectedEvent) {
    return (
      <>
        <PageHero
          title={selectedEvent.title}
          subtitle={`${selectedEvent.type} · ${selectedEvent.location}`}
          breadcrumbs={[
            { label: 'Actualités', page: 'news' },
            { label: 'Agenda', page: 'agenda' },
            { label: selectedEvent.title },
          ]}
          compact
        />
        
<section className="py-12 bg-slate-50">
  <div className="max-w-7xl mx-auto px-4">

    {/* Retour à l'agenda */}
    <button
      onClick={() => setSelectedEventId(null)}
      className="flex items-center gap-2 text-blue-600 text-sm font-medium hover:underline mb-8"
    >
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
      </svg>
      Retour à l'agenda
    </button>

    <div className="grid lg:grid-cols-12 gap-8">

      {/* Partie gauche : présentation */}
      <div className="lg:col-span-8">
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">

          {/* Image */}
<div className="h-64 sm:h-72 lg:h-80 overflow-hidden bg-black">
  {selectedEvent.image ? (
    <button
      type="button"
      onClick={() => setIsImageOpen(true)}
      className="w-full h-full cursor-zoom-in"
      aria-label="Agrandir l'image de l'événement"
    >
      <img
        src={selectedEvent.image}
        alt={selectedEvent.title}
        className="w-full h-full object-contain"
      />
    </button>
  ) : (
    <div className="w-full h-full flex items-center justify-center text-slate-400">
      Aucune image disponible
    </div>
  )}
</div>

          {/* Description */}
          <div className="p-6 sm:p-9">
            <h2 className="text-2xl font-bold text-emerald-900 font-display mb-4">
              À propos de l'événement
            </h2>

            <p className="text-slate-600 leading-relaxed whitespace-pre-line">
              {selectedEvent.description || 'Aucune description disponible pour cet événement.'}
            </p>
          </div>
        </div>
      </div>

      {/* Partie droite : informations */}
      <div className="lg:col-span-4 space-y-5">

        {/* Informations pratiques */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="text-xl font-bold text-emerald-900 font-display mb-5">
            Informations pratiques
          </h2>

          {/* Date */}
          <div className="flex items-center gap-4 mb-6">
            <div className="w-18 min-w-[72px] h-20 rounded-xl bg-orange-50 flex flex-col items-center justify-center text-amber-800">
              <span className="text-3xl font-extrabold">
                {new Date(selectedEvent.dateDebut).getUTCDate()}
              </span>
              <span className="text-xs font-bold uppercase">
                {new Date(selectedEvent.dateDebut).toLocaleDateString('fr-FR', {
                  month: 'short',
                  timeZone: 'UTC',
                }).replace('.', '')}
              </span>
            </div>

            <div>
              <p className="font-bold text-slate-900 text-sm mb-1">
                Date
              </p>
              <p className="text-slate-600 text-sm">
                {new Date(selectedEvent.dateDebut).toLocaleDateString('fr-FR', {
                  weekday: 'long',
                  day: '2-digit',
                  month: 'long',
                  year: 'numeric',
                  timeZone: 'UTC',
                })}
              </p>
            </div>
          </div>

          {/* Horaire */}
          <div className="mb-5">
            <p className="font-bold text-slate-900 text-sm mb-2">
              Horaire
            </p>
            <p className="text-slate-600 text-sm">
              {selectedEvent.journeeEntiere ? 'Toute la journée' : selectedEvent.time}
            </p>
          </div>

          {/* Lieu */}
          <div>
            <p className="font-bold text-slate-900 text-sm mb-2">
              Lieu
            </p>
            <p className="text-slate-600 text-sm">
              {selectedEvent.location}
            </p>
          </div>
        </div>

        {/* Inscriptions 
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="text-xl font-bold text-emerald-900 font-display mb-4">
            Inscriptions
          </h2>

          <div className="mb-4">
            {selectedEvent.inscriptionOuverte ? (
              <span className="inline-block px-4 py-2 rounded-full bg-green-50 text-green-700 text-xs font-bold">
                Inscriptions ouvertes
              </span>
            ) : (
              <span className="inline-block px-4 py-2 rounded-full bg-orange-50 text-amber-800 text-xs font-bold">
                Inscriptions fermées
              </span>
            )}
          </div>

          <p className="text-slate-600 text-sm">
            {selectedEvent.inscriptionsCount} inscription
            {selectedEvent.inscriptionsCount > 1 ? 's' : ''}
          </p>

          {selectedEvent.placesMax !== null && (
            <p className="text-slate-500 text-xs mt-2">
              {Math.max(0, selectedEvent.placesMax - selectedEvent.inscriptionsCount)} place(s) restante(s) sur {selectedEvent.placesMax}
            </p>
          )}
        </div>*/}

      </div>
    </div>
  </div>
  {isImageOpen && selectedEvent.image && (
  <div
    className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4"
    onClick={() => setIsImageOpen(false)}
    role="dialog"
    aria-modal="true"
    aria-label="Image de l'événement"
  >
    {/* Bouton fermer */}
    <button
      type="button"
      onClick={() => setIsImageOpen(false)}
      className="absolute top-5 right-5 z-10 p-3 rounded-full bg-white/15 text-white hover:bg-white/30 transition-colors"
      aria-label="Fermer l'image"
    >
      <svg
        className="w-7 h-7"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M6 18L18 6M6 6l12 12"
        />
      </svg>
    </button>

    {/* Image agrandie */}
    <img
      src={selectedEvent.image}
      alt={selectedEvent.title}
      onClick={e => e.stopPropagation()}
      className="max-w-full max-h-[90vh] object-contain rounded-lg"
    />
  </div>
)}
</section>

      </>
    );
  }

  return (
    <>
      <PageHero
        title="Agenda"
        subtitle="Retrouvez tous les événements, réunions, formations et journées nationales de la CAPH-CI."
        breadcrumbs={[{ label: 'Actualités', page: 'news' }, { label: 'Agenda' }]}
        compact
      />

      {/* View toggle + filters */}
      <div className="py-4 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 flex items-center gap-4 flex-wrap">
          <div className="flex rounded-lg border border-slate-200 overflow-hidden">
            <button onClick={() => setView('list')} className={`px-4 py-2 text-sm font-medium transition-colors ${view === 'list' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}>
              <span aria-hidden="true" className="mr-1.5">☰</span>Liste
            </button>
            <button onClick={() => setView('calendar')} className={`px-4 py-2 text-sm font-medium transition-colors ${view === 'calendar' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}>
              <span aria-hidden="true" className="mr-1.5">📅</span>Calendrier
            </button>
          </div>
          <div className="hidden sm:flex gap-2 overflow-x-auto">
            <button onClick={() => setTypeFilter('')} className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${!typeFilter ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>Tous</button>
            {types.map(t => (
              <button key={t} onClick={() => setTypeFilter(t)} className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${typeFilter === t ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{t}</button>
            ))}
          </div>
        </div>
      </div>

      <section className="py-12 bg-white">
        <div className="max-w-4xl mx-auto px-4">
          {view === 'list' && (
            <div className="space-y-5">
              {filtered.map(event => (
                <button
                  key={event.id}
                  onClick={() => setSelectedEventId(event.slug)}
                  className="group w-full text-left rounded-xl border border-slate-200 hover:border-blue-300 hover:shadow-md transition-all overflow-hidden"
                >
                  <div className="flex gap-0">
                    {/* Image */}
                    <div className="relative flex-shrink-0 w-32 sm:w-48 bg-slate-100 overflow-hidden">
                      {event.image ? (
                        <img
                          src={event.image}
                          alt={event.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                          Aucune image
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent to-white/5" aria-hidden="true" />
                    </div>

                    <div className="flex-1 p-5 min-w-0">
                      {/* Date pill */}
                      <div className="flex flex-wrap items-center gap-3 mb-3">
                        <div className="flex items-center gap-1.5">
                          <div className="w-1.5 h-1.5 rounded-full bg-blue-600 flex-shrink-0" aria-hidden="true" />
                          <span className="text-xs font-semibold text-blue-600">{event.date}</span>
                        </div>
                        {event.time && (
                          <span className="text-xs text-slate-400 flex items-center gap-1">
                            <span aria-hidden="true">🕐</span>{event.time}
                          </span>
                        )}
                        <span className="text-xs text-slate-400 flex items-center gap-1">
                          <span aria-hidden="true">📍</span>{event.location}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${typeColors[event.type] ?? 'bg-slate-100 text-slate-600'}`}>{event.type}</span>
                      </div>
                      <h3 className="font-bold text-slate-900 font-display mb-1.5 line-clamp-2">{event.title}</h3>
                      <p className="text-slate-500 text-sm line-clamp-2">{event.description}</p>
                      <div className="mt-3 flex items-center gap-1 text-blue-600 text-xs font-medium group-hover:underline">
                        Voir les détails
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {view === 'calendar' && (
            <div>
              {/* Navigation du calendrier */}
              <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2 mb-6">
                <button
                  onClick={() =>
                    setCurrentMonth(new Date(year, month - 1, 1))
                  }
                  className="rounded-lg border border-slate-200 px-2 py-2 sm:px-4 text-xs sm:text-sm hover:bg-slate-50 whitespace-nowrap"
                >
                  ← Précédent
                </button>

                <h2 className="text-center text-base sm:text-xl font-bold text-slate-900 font-display capitalize">
                  {currentMonth.toLocaleDateString('fr-FR', {
                    month: 'long',
                    year: 'numeric',
                  })}
                </h2>

                <button
                  onClick={() =>
                    setCurrentMonth(new Date(year, month + 1, 1))
                  }
                  className="rounded-lg border border-slate-200 px-2 py-2 sm:px-4 text-xs sm:text-sm hover:bg-slate-50 whitespace-nowrap"
                >
                  Suivant →
                </button>
              </div>

              {/* Grille du calendrier */}
              <div className="rounded-xl border border-slate-200 overflow-hidden mb-8">
                <div className="grid grid-cols-7 bg-slate-50 border-b border-slate-200">
                  {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map(day => (
                    <div
                      key={day}
                      className="py-3 text-center text-xs font-semibold text-slate-500"
                    >
                      {day}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7">
                  {calendarDays.map((day, index) => {
                    if (day === null) {
                      return (
                        <div
                          key={`empty-${index}`}
                          className="min-h-24 border-r border-b border-slate-100 bg-slate-50/50"
                        />
                      );
                    }

                    const dayEvents = getDayEvents(day);

                    return (
                      <div
                        key={day}
                        className={`min-h-24 border-r border-b border-slate-100 p-1 sm:p-2 ${dayEvents.length > 0 ? 'bg-blue-50/50' : ''
                          }`}
                      >
                        <div
                          className={`mb-1 text-xs font-semibold ${dayEvents.length > 0
                            ? 'text-blue-700'
                            : 'text-slate-500'
                            }`}
                        >
                          {day}
                        </div>

                        <div className="space-y-1">
                          {dayEvents.map(event => (
                            <button
                              key={event.id}
                              onClick={() => setSelectedEventId(event.slug)}
                              title={event.title}
                              className={`block w-full rounded px-1 py-1 text-left text-[10px] sm:text-xs leading-tight hover:opacity-80 ${typeColors[event.type] ??
                                'bg-slate-100 text-slate-700'
                                }`}
                            >
                              <span className="line-clamp-2">
                                {event.title}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Liste des événements */}
              <div className="space-y-3">
                <h3 className="font-bold text-slate-900 font-display mb-4">
                  Tous les événements
                </h3>

                {filtered.map(event => (
                  <button
                    key={event.id}
                    onClick={() => setSelectedEventId(event.slug)}
                    className="group w-full flex gap-4 p-4 rounded-xl border border-slate-200 hover:border-blue-300 hover:shadow-sm transition-all text-left"
                  >
                    <div
                      className={`w-1 rounded-full flex-shrink-0 ${typeBarColor[event.type] ?? 'bg-slate-400'
                        }`}
                    />

                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-slate-900 text-sm font-display group-hover:text-blue-600">
                        {event.title}
                      </div>

                      <div className="text-slate-500 text-xs mt-0.5">
                        {event.date} · {event.time} · {event.location}
                      </div>
                    </div>

                    <span
                      className={`self-start px-2.5 py-1 rounded-full text-xs font-medium ${typeColors[event.type] ?? 'bg-slate-100 text-slate-600'
                        }`}
                    >
                      {event.type}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {filtered.length === 0 && (
            <div className="text-center py-16 text-slate-400">
              <div className="text-5xl mb-4">📅</div>
              <p>Aucun événement dans cette catégorie.</p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

export default function AgendaPage() {
  const { eventId } = useParams();

  const q_agendaEvents = useAgenda();
  const q_agendaEvent = useAgendaEvent(eventId);

  return (
    <QueryState
      queries={[
        q_agendaEvents,
        ...(eventId ? [q_agendaEvent] : []),
      ]}
    >
      {() => (
        <AgendaPageContent
          agendaEvents={q_agendaEvents.data!}
          eventDetail={eventId ? q_agendaEvent.data : undefined}
        />
      )}
    </QueryState>
  );
}
