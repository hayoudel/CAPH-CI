import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import PageHero from '../components/PageHero';
import { api } from '../api';
import { quoteSchema } from '../schemas/forms';
import { useZodForm } from '../components/forms/useZodForm';
import { a11y, ApiErrorAlert, ErrorSummary, FieldError } from '../components/forms/FormKit';
import { useNavigation } from '../context/NavigationContext';
import { useConsulting, useResources } from '../hooks/queries';
import type {
  ApiConsultingExpertise,
} from '../types';

import {
  Accessibility,
  Briefcase,
  MonitorSmartphone,
  Award,
  Network,
  Brain,
  Languages,
  Settings,
  type LucideIcon,
  Download,
} from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
  briefcase: Briefcase,
  accessibility: Accessibility,
  'monitor-smartphone': MonitorSmartphone,
  award: Award,
  network: Network,
  brain: Brain,
  languages: Languages,
};

const DEFAULT_ICON = Settings;

const getServiceIcon = (iconName?: string | null): LucideIcon => {
  const key = iconName?.trim().toLowerCase() ?? '';

  return ICONS[key] ?? DEFAULT_ICON;
};

type Props = { showDevis?: boolean };

export default function CabinetPage({ showDevis }: Props) {
const {
  data,
  isLoading,
  isError,
} = useConsulting();

const expertises = data?.expertises ?? [];
const formations = data?.formations ?? [];
const catalogue = data?.catalogue ?? null;
const [showCatalogue, setShowCatalogue] = useState(false);

const {
  data: catalogueDocuments,
  isLoading: catalogueLoading,
  isError: catalogueError,
} = useResources(1, undefined, 89);

const documents = catalogueDocuments?.items ?? [];
  const { navigate } = useNavigation();
  const [showForm, setShowForm] = useState(showDevis ?? false);
  const [submitted, setSubmitted] = useState(false);

const { register, handleSubmit, reset, formState: { errors, submitCount } } =
  useZodForm(quoteSchema, {
    organisation: '',
    nomContact: '',
    fonction: '',
    telephone: '',
    email: '',
    expertiseId: 0,
    besoin: '',
    delaiSouhaite: '',
  });
  const mutation = useMutation({ mutationFn: api.submitQuoteRequest, onSuccess: () => setSubmitted(true) });
const onSubmit = handleSubmit(
  (values: Parameters<typeof api.submitQuoteRequest>[0]) => {
    mutation.mutate(values);
  }
);
const [selectedTraining, setSelectedTraining] = useState<number | null>(null);

const training = formations.find(t => t.id === selectedTraining);


  return (
    <>
 
<PageHero
  title="Cabinet CAPH-CI Conseil"
  subtitle="Expertise au service de l'inclusion — Conseil, Formation, Audit et Certification pour les entreprises et institutions."
  breadcrumbs={[{ label: 'Cabinet de Conseil' }]}
  actions={[
    {
      label: 'Demander un devis',
      onClick: () => setShowForm(true) ,
      variant: 'primary',
    },
    {
      label: 'Voir le catalogue',
     onClick: () => setShowCatalogue(true),
      variant: 'secondary',
    },
  ]}
/>

      {/* Services */}
<section className="py-16 bg-white">
  <div className="max-w-7xl mx-auto px-4">
    <h2 className="text-2xl font-bold text-slate-900 font-display mb-2">
      Nos domaines d'expertise
    </h2>

    <p className="text-slate-500 mb-8">
      Le Cabinet CAPH-CI Conseil propose plusieurs domaines d'expertise
      complémentaires pour accompagner votre organisation vers l'inclusion.
    </p>

    {isLoading ? (
      <p className="text-slate-500">Chargement des expertises...</p>
    ) : isError ? (
      <p className="text-red-600">
        Impossible de charger les domaines d'expertise.
      </p>
    ) : (
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
{expertises.map((service: ApiConsultingExpertise) => {
  const Icon = getServiceIcon(service.icone);

  return (
    <div
      key={service.id}
      className="p-5 rounded-xl border border-slate-200 hover:border-blue-200 hover:shadow-sm transition-all"
    >
      <div className="mb-3 text-blue-600" aria-hidden="true">
        <Icon size={28} strokeWidth={1.8} />
      </div>

      <h3 className="font-bold text-slate-900 font-display text-sm mb-2">
        {service.titre}
      </h3>

      <p className="text-slate-500 text-xs leading-relaxed">
        {service.description || 'Découvrez notre expertise dans ce domaine.'}
      </p>
    </div>
  );
})}
      </div>
    )}
  </div>
</section>
{/* Popup détail formation */}
{selectedTraining !== null && training && (
  <div
    className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
    role="dialog"
    aria-modal="true"
    aria-labelledby="training-modal-title"
    onClick={() => setSelectedTraining(null)}
  >
    <div
      className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl"
      onClick={e => e.stopPropagation()}
    >
      {/* En-tête */}
      <div className="flex items-center justify-between p-6 border-b border-slate-200">
        <div>
          {training.expertise && (
            <p className="text-sm text-emerald-700 font-semibold">
              {training.expertise.titre}
            </p>
          )}
          <h2
            id="training-modal-title"
            className="text-xl font-bold text-slate-900 mt-1"
          >
            {training.titre}
          </h2>
        </div>

        <button
          onClick={() => setSelectedTraining(null)}
          className="p-2 rounded-lg hover:bg-slate-100 text-slate-500"
          aria-label="Fermer"
        >
          ✕
        </button>
      </div>

      {/* Contenu */}
      <div className="p-6 space-y-6">
        <div className="flex flex-wrap gap-2">
          <span className="px-3 py-1.5 rounded-full text-sm bg-blue-100 text-blue-700">
            {training.publicVise ?? 'Tout public'}
          </span>

          <span className="px-3 py-1.5 rounded-full text-sm bg-orange-100 text-orange-800">
            Durée : {training.duree}
          </span>

          <span className="px-3 py-1.5 rounded-full text-sm bg-slate-100 text-slate-600">
            {training.modalite}
          </span>
        </div>

        <div>
          <h3 className="font-bold text-slate-900 mb-2">
            Description de la formation
          </h3>
          <p className="text-slate-600 leading-relaxed">
            {training.description ||
              'Les détails de cette formation seront bientôt disponibles.'}
          </p>
        </div>

        <div className="bg-slate-50 rounded-xl p-5 space-y-4">
          <h3 className="font-bold text-slate-900">
            Informations pratiques
          </h3>

          {[
            { label: 'Durée', value: training.duree },
            { label: 'Format', value: training.modalite },
            { label: 'Public cible', value: training.publicVise ?? 'Non précisé' },
            {
              label: 'Tarif',
              value: training.prix !== null
                ? `${training.prix} FCFA`
                : 'Sur devis',
            },
            { label: 'Expertise', value: training.expertise?.titre ?? 'Non précisée' },
          ].map(item => (
            <div key={item.label} className="flex justify-between gap-4 text-sm">
              <span className="text-slate-500">{item.label}</span>
              <span className="font-semibold text-slate-900 text-right">
                {item.value}
              </span>
            </div>
          ))}
        </div>

   <div className="flex flex-wrap gap-3">
  {training.inscriptionOuverte ? (
    <button
      onClick={() => {
        setSelectedTraining(null);
        setShowForm(true);
      }}
      className="flex-1 py-3 px-4 bg-emerald-800 text-white rounded-xl font-semibold hover:bg-emerald-900"
    >
      Demander un devis
    </button>
  ) : (
    <div className="flex-1 py-3 px-4 bg-orange-50 text-orange-800 rounded-xl text-center font-semibold text-sm border border-orange-200">
      Inscriptions fermées
    </div>
  )}

  <button
    onClick={() => setSelectedTraining(null)}
    className="py-3 px-5 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50"
  >
    Fermer
  </button>
</div>
      </div>
    </div>
  </div>
)}

      {/* Formations */}
      <section id="formations" className="py-16 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-end justify-between mb-8 flex-wrap gap-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 font-display">Formations disponibles</h2>
              <p className="text-slate-500 text-sm mt-1">Toutes nos formations sont disponibles en présentiel et en distanciel</p>
            </div>
            <a
              href="/catalogue-formations-2026.pdf"
              download
              className="flex items-center gap-2 px-4 py-2 rounded-lg border border-blue-600 text-blue-600 text-sm font-medium hover:bg-blue-50 transition-colors"
              onClick={e => e.preventDefault()}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Télécharger le catalogue
            </a>
          </div>
          <div className="space-y-3">
          {formations.length === 0 ? (
  <p className="text-slate-500 text-sm">
    Aucune formation disponible pour le moment.
  </p>
) : 
(
  <div className="space-y-3">
    {formations.map(t => (
      <div
        key={t.id}
        className="flex flex-col sm:flex-row sm:items-center gap-5 p-5 rounded-xl bg-white border border-slate-200 hover:border-emerald-200 transition-colors"
      >
        <div className="text-2xl flex-shrink-0" aria-hidden="true">
          🎓
        </div>

        <div className="flex-1 min-w-0">
          {t.expertise && (
            <p className="text-xs text-emerald-700 font-semibold mb-1">
              {t.expertise.titre}
            </p>
          )}

          <h3 className="font-bold text-slate-900">
            {t.titre}
          </h3>

          <div className="flex flex-wrap gap-3 mt-2 text-xs text-slate-500">
            <span>◷ {t.duree}</span>
            <span>♧ {t.publicVise ?? 'Tout public'}</span>
            <span>▣ {t.modalite}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedTraining(t.id)}
            className="px-4 py-2 rounded-lg text-emerald-800 text-xs font-semibold border border-slate-200 hover:bg-slate-50"
          >
            Voir la fiche
          </button>

          {t.inscriptionOuverte ? (
            <button
              onClick={() => setShowForm(true)}
              className="px-4 py-2 rounded-lg bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900"
            >
              Demander un devis
            </button>
          ) : (
            <span className="px-4 py-2 rounded-lg bg-orange-50 text-orange-800 text-xs font-semibold">
              Inscriptions fermées
            </span>
          )}
        </div>
      </div>
    ))}
  </div>
)}
          </div>
        </div>
      </section>



      {/* Catalogue download section */}
      <section className="py-14 bg-slate-900 text-white">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="text-5xl mb-4" aria-hidden="true">📄</div>
          <h2 className="text-2xl font-bold font-display mb-3">Catalogue de formations 2026</h2>
          <p className="text-slate-300 mb-8 max-w-xl mx-auto">
            Découvrez l'intégralité de nos formations, tarifs, modalités et témoignages clients dans notre catalogue annuel.
            Téléchargement gratuit — 20 pages.
          </p>
          <div className="flex gap-4 justify-center flex-wrap">
          <button
  type="button"
  onClick={() => setShowCatalogue(true)}
  className="inline-flex items-center gap-2.5 px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-500 transition-colors"
>
  Voir le catalogue
</button>
            <button onClick={() => setShowForm(true)} className="inline-flex items-center gap-2 px-6 py-3 border border-white/20 text-white rounded-lg font-medium hover:bg-white/10 transition-colors">
              Demander un devis personnalisé
            </button>
          </div>
        </div>
      </section>

      {/* Contact section */}
      <section className="py-16 bg-white">
        <div className="max-w-4xl mx-auto px-4">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-bold text-slate-900 font-display mb-3">Contactez le Cabinet</h2>
            <p className="text-slate-500">Notre équipe répond dans les 48 heures ouvrables.</p>
          </div>
          <div className="grid sm:grid-cols-3 gap-6 mb-10">
            {[
              {
                icon: '📧',
                label: 'Email',
                value: 'caphci2011@gmail.com',
                href: 'mailto:caphci2011@gmail.com',
              },
              {
                icon: '📞',
                label: 'Téléphone',
                value: '07 08 24 95 30',
                href: 'tel:+2250708249530',
              },
              {
                icon: '📍',
                label: 'Adresse',
                value: 'Cocody Riviera 3, Abidjan',
                href: undefined,
              },
            ].map(c => (
              <div key={c.label} className="text-center p-6 rounded-xl border border-slate-200">
                <div className="text-3xl mb-3" aria-hidden="true">{c.icon}</div>
                <div className="text-xs text-slate-400 mb-1">{c.label}</div>
                {c.href ? (
                  <a href={c.href} className="font-semibold text-blue-600 hover:underline text-sm">{c.value}</a>
                ) : (
                  <div className="font-semibold text-slate-900 text-sm">{c.value}</div>
                )}
              </div>
            ))}
          </div>
          <div className="text-center">
            <button onClick={() => setShowForm(true)} className="px-8 py-3.5 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-colors">
              Nous écrire — Demande de devis
            </button>
          </div>
        </div>
      </section>

      {/* Devis modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Demande de devis">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900 font-display">Demander un devis</h2>
              <button onClick={() => { setShowForm(false); setSubmitted(false); reset(); mutation.reset(); }} className="p-2 rounded-lg hover:bg-slate-100 text-slate-400" aria-label="Fermer">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            {submitted ? (
              <div className="p-8 text-center">
                <div className="text-5xl mb-4" aria-hidden="true">✅</div>
                <h3 className="text-xl font-bold text-slate-900 font-display mb-2">Demande reçue !</h3>
                <p className="text-slate-600 text-sm mb-4">Notre équipe reviendra vers vous dans les 48 heures ouvrables.</p>
                <button onClick={() => { setShowForm(false); setSubmitted(false); reset(); mutation.reset(); }} className="px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700">Fermer</button>
              </div>
            ) : (
         
<form onSubmit={onSubmit} noValidate className="p-6 space-y-4">
  <ErrorSummary
    errors={errors}
    show={submitCount > 0}
    submitCount={submitCount}
  />

  {/* Organisation */}
  <div>
    <label htmlFor="organisation" className="block text-sm font-medium text-slate-700 mb-1">
      Organisation *
    </label>
    <input
      {...register('organisation')}
      {...a11y(errors, 'organisation', 'organisation')}
      id="organisation"
      type="text"
      placeholder="Nom de votre organisation"
      className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm"
    />
    <FieldError errors={errors} name="organisation" id="organisation" />
  </div>

  {/* Nom du contact */}
  <div>
    <label htmlFor="nomContact" className="block text-sm font-medium text-slate-700 mb-1">
      Nom et prénom *
    </label>
    <input
      {...register('nomContact')}
      {...a11y(errors, 'nomContact', 'nomContact')}
      id="nomContact"
      type="text"
      placeholder="Votre nom complet"
      className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm"
    />
    <FieldError errors={errors} name="nomContact" id="nomContact" />
  </div>

  {/* Fonction */}
  <div>
    <label htmlFor="fonction" className="block text-sm font-medium text-slate-700 mb-1">
      Fonction *
    </label>
    <input
      {...register('fonction')}
      {...a11y(errors, 'fonction', 'fonction')}
      id="fonction"
      type="text"
      placeholder="Ex. Directeur, Responsable RH..."
      className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm"
    />
    <FieldError errors={errors} name="fonction" id="fonction" />
  </div>

  {/* Téléphone */}
  <div>
    <label htmlFor="telephone" className="block text-sm font-medium text-slate-700 mb-1">
      Téléphone *
    </label>
    <input
      {...register('telephone')}
      {...a11y(errors, 'telephone', 'telephone')}
      id="telephone"
      type="tel"
      placeholder="Ex. 0700000000"
      className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm"
    />
    <FieldError errors={errors} name="telephone" id="telephone" />
  </div>

  {/* Email */}
  <div>
    <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1">
      Email *
    </label>
    <input
      {...register('email')}
      {...a11y(errors, 'email', 'email')}
      id="email"
      type="email"
      placeholder="votre@email.com"
      className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm"
    />
    <FieldError errors={errors} name="email" id="email" />
  </div>

  {/* Expertise */}
  <div>
    <label htmlFor="expertiseId" className="block text-sm font-medium text-slate-700 mb-1">
      Domaine d'expertise *
    </label>
    <select
      {...register('expertiseId', { valueAsNumber: true })}
      {...a11y(errors, 'expertiseId', 'expertiseId')}
      id="expertiseId"
      className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
    >
      <option value="">Choisir un domaine</option>
      {expertises.map(service => (
        <option key={service.id} value={service.id}>
          {service.titre}
        </option>
      ))}
    </select>
    <FieldError errors={errors} name="expertiseId" id="expertiseId" />
  </div>

  {/* Besoin */}
  <div>
    <label htmlFor="besoin" className="block text-sm font-medium text-slate-700 mb-1">
      Description du besoin *
    </label>
    <textarea
      {...register('besoin')}
      {...a11y(errors, 'besoin', 'besoin')}
      id="besoin"
      rows={4}
      placeholder="Décrivez votre projet ou vos besoins..."
      className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm resize-none"
    />
    <FieldError errors={errors} name="besoin" id="besoin" />
  </div>

  {/* Délai souhaité */}
  <div>
    <label htmlFor="delaiSouhaite" className="block text-sm font-medium text-slate-700 mb-1">
      Délai souhaité *
    </label>
    <select
      {...register('delaiSouhaite')}
      {...a11y(errors, 'delaiSouhaite', 'delaiSouhaite')}
      id="delaiSouhaite"
      className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
    >
      <option value="">Choisir un délai</option>
      <option value="Urgent">Urgent</option>
      <option value="Dans le mois">Dans le mois</option>
      <option value="Dans les 3 mois">Dans les 3 mois</option>
      <option value="Plus tard">Plus tard</option>
    </select>
    <FieldError errors={errors} name="delaiSouhaite" id="delaiSouhaite" />
  </div>

  <ApiErrorAlert message={mutation.error?.message} />

  <button
    type="submit"
    disabled={mutation.isPending}
    aria-busy={mutation.isPending}
    className="w-full py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-60 disabled:cursor-wait"
  >
    {mutation.isPending ? 'Envoi en cours…' : 'Envoyer ma demande'}
  </button>
</form>

            )}
          </div>
        </div>
      )}

{/* Popup du catalogue */}
{showCatalogue && (
  <div
    className="fixed inset-0 z-[100] bg-slate-950/60 flex items-center justify-center p-4"
    onClick={() => setShowCatalogue(false)}
  >
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="catalogue-title"
      className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden"
      onClick={(e) => e.stopPropagation()}
    >
      {/* En-tête */}
      <div className="flex items-center justify-between p-6 border-b border-slate-200">
        <div>
          <h2
            id="catalogue-title"
            className="text-xl font-bold text-slate-900"
          >
            Catalogues et brochures
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Consultez et téléchargez nos documents.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCatalogue(false)}
          className="text-slate-500 hover:text-slate-900 text-2xl"
          aria-label="Fermer"
        >
          &times;
        </button>
      </div>

      {/* Liste des documents */}
      <div className="p-6 max-h-[65vh] overflow-y-auto">
        {catalogueLoading ? (
          <p className="text-center py-8 text-slate-500">
            Chargement des documents...
          </p>
        ) : catalogueError ? (
          <p className="text-center py-8 text-red-600">
            Impossible de charger les documents.
          </p>
        ) : documents.length === 0 ? (
          <p className="text-center py-8 text-slate-500">
            Aucun catalogue ou brochure disponible.
          </p>
        ) : (
          <div className="space-y-3">
            {documents.map((document) => (
              <div
                key={document.id}
                className="flex items-center justify-between gap-4 p-4 border border-slate-200 rounded-xl"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-2xl">
                    {document.mimeType === 'application/pdf'
                      ? '📕'
                      : '📄'}
                  </span>

                  <div className="min-w-0">
                    <h3 className="font-semibold text-slate-800">
                      {document.titre}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      {document.annee ?? 'Année non renseignée'}
                    </p>
                  </div>
                </div>

          <button
  type="button"
  onClick={() => api.downloadResource(document.id)}
  className="shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors"
>
  <Download size={16} />
  Télécharger
</button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pied du popup */}
      <div className="p-4 border-t border-slate-200 flex justify-end">
        <button
          type="button"
          onClick={() => setShowCatalogue(false)}
          className="px-5 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
        >
          Fermer
        </button>
      </div>
    </div>
  </div>
)}

    </>
  );
}
