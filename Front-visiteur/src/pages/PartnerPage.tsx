import { useState } from "react"
import PageHero from "../components/PageHero"
import PartnersMarquee from "../components/PartnersMarquee"
import { useNavigation } from "../context/NavigationContext"
import { usePartners } from "../hooks/queries"
import type { ApiPartner } from "../types"
import PartnershipTracker from "../components/PartnershipTracker"
import { api } from "../api"
const partnerTypes = [
  {
    code: "EN",
    title: "Entreprises",
    description:
      "Intégrez le handicap dans votre politique RSE, développez l’emploi inclusif et soutenez des actions à impact.",
  },
  {
    code: "AC",
    title: "Administrations & Collectivités",
    description:
      "Collaborez avec la CAPH-CI pour rendre les politiques, services et territoires accessibles à toutes et à tous.",
  },
  {
    code: "OF",
    title: "ONG & Fondations",
    description:
      "Mutualisez vos ressources, vos réseaux et vos expertises en faveur des personnes handicapées.",
  },
  {
    code: "OI",
    title: "Organisations internationales",
    description:
      "Construisez des programmes durables et mesurables à l’échelle nationale avec la CAPH-CI.",
  },
]
const getPartnerDescription = (partner: ApiPartner) => {
  const type = partner.type?.libelle?.toLowerCase();
  const pays = partner.pays?.trim();

  if (type && pays) {
    return `Partenaire de type ${type}, cette organisation est basée à ${pays}.`;
  }

  if (pays) {
    return `Cette organisation est basée à ${pays}.`;
  }

  return "Un partenaire engagé aux côtés de CAPH-CI.";
};

type Props = { confirmed?: boolean }

export default function PartnerPage({ confirmed }: Props) {
  const { navigate } = useNavigation()
  const q_partners = usePartners()
  const partners = q_partners.data ?? []
  const [step, setStep] = useState<"form" | "confirm">(
    confirmed ? "confirm" : "form",
  )
  const [form, setForm] = useState({
    organisation: "",
    responsable: "",
    fonction: "",
    telephone: "",
    email: "",
    domainePartenariat: "",
    typeCollaboration: "",
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState("")

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    setIsSubmitting(true)
    setSubmitError("")

    try {
      const payload = {
        organisation: form.organisation.trim(),
        responsable: form.responsable.trim(),
        fonction: form.fonction.trim(),
        telephone: form.telephone.trim(),
        email: form.email.trim(),
        domainePartenariat: form.domainePartenariat,
        typeCollaboration: form.typeCollaboration,
        message: form.message.trim(),
      }

      await api.partnershipRequests(payload)

      setStep("confirm")
      window.scrollTo({ top: 0, behavior: "smooth" })
    } catch (error) {
      console.error("Erreur lors de l'envoi de la demande :", error)
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Une erreur est survenue lors de l'envoi de votre demande."
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  if (step === "confirm") {
    return (
      <>
        <PageHero
          title="Demande reçue !"
          breadcrumbs={[
            { label: "Partenariats", page: "partner" },
            { label: "Confirmation" },
          ]}
          compact
        />
        <section className="bg-white py-16">
          <div className="mx-auto max-w-xl px-4 text-center">
            <div
              className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-blue-50 text-blue-600"
              aria-hidden="true"
            >
              <svg
                className="h-10 w-10"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
              >
                <path
                  d="M5 12.5 9.5 17 19 7.5"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <h2 className="mb-4 text-2xl font-bold text-slate-900 font-display">
              Votre demande a été envoyé avec succès
            </h2>
            <p className="mb-8 text-sm text-slate-500">
             Votre demande sera analysée et traitée, puis vous recevrez une réponse par e-mail.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                onClick={() => navigate("home")}
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
              >
                Retour à l’accueil
              </button>
              <button
                onClick={() => navigate("contact")}
                className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                Nous contacter
              </button>
            </div>
          </div>
        </section>
      </>
    )
  }

  return (
    <>
      <PageHero
        title="Nos partenariats"
        subtitle="Des collaborations engagées pour faire progresser les droits, l’autonomie et la pleine participation des personnes handicapées en Côte d’Ivoire."
        breadcrumbs={[{ label: "Partenariats" }]}
      />

      <section
        className="bg-white py-16"
        aria-labelledby="partnership-intro-title"
      >
        <div className="mx-auto grid max-w-7xl gap-12 px-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
              Construire ensemble
            </p>
            <h2
              id="partnership-intro-title"
              className="mb-5 text-3xl font-bold text-slate-900 font-display"
            >
              Un partenariat au service d’un impact durable
            </h2>
            <p className="mb-4 leading-relaxed text-slate-600">
              La CAPH-CI développe des collaborations avec les institutions, les
              entreprises, les fondations, les organisations de la société
              civile et les acteurs internationaux qui partagent son engagement
              pour une société inclusive.
            </p>
            <p className="leading-relaxed text-slate-600">
              Chaque partenariat est construit autour d’objectifs communs, de
              responsabilités clairement définies et d’actions concrètes dans
              les domaines de l’emploi, de la formation, de la santé, de
              l’accessibilité et de la protection sociale.
            </p>
          </div>
          <div className="rounded-3xl bg-[#1A1A1A] p-8 text-white shadow-xl">

            <h3 className="mb-3 text-xl font-bold font-display">
              Vous souhaitez agir avec nous ?
            </h3>
            <p className="mb-6 text-sm leading-relaxed text-slate-300">
              Présentez votre organisation, votre expertise et le type de
              collaboration envisagé. La CAPH-CI étudiera votre proposition.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row ">
              <a
                href="#proposer-partenariat"
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-blue-700"
              >
                Proposer un partenariat
              </a>

              <a
                href="#partnership-tracker"
                className="inline-flex min-h-11 items-center justify-center rounded-lg border border-white/40 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-white/10"
              >
                Suivre ma demande
              </a>
            </div>
          </div>
        </div>
      </section>

      <PartnersMarquee
        partners={partners}
        compact
      />

      <section
        className="bg-slate-50 py-16"
        aria-labelledby="partner-list-title"
      >
        <div className="mx-auto max-w-7xl px-6">
          <div className="mx-auto mb-10 max-w-3xl text-center">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
              Réseau de collaboration
            </p>
            <h2
              id="partner-list-title"
              className="mb-4 text-3xl font-bold text-slate-900 font-display"
            >
              Présentation de nos partenariats
            </h2>

          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {partners.map((partner) => (
              <article
                key={partner.id}
                className="group rounded-2xl border border-slate-200 bg-white p-6 transition-all hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
              >
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-blue-600">
                  {partner.type?.libelle ?? 'Partenaire'}
                </p>

                <h3 className="mb-3 text-lg font-bold text-slate-900 font-display">
                  {partner.nom}
                </h3>

                <p className="text-sm leading-relaxed text-slate-600">
                  {getPartnerDescription(partner)}
                </p>

                {partner.siteWeb && (
                  <a
                    href={partner.siteWeb}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-block text-sm font-semibold text-blue-600 hover:underline"
                  >
                    Visiter le site
                  </a>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white py-16" aria-labelledby="partner-types-title">
        <div className="mx-auto max-w-7xl px-6">
          <h2
            id="partner-types-title"
            className="mb-8 text-center text-2xl font-bold text-slate-900 font-display"
          >
            Avec qui collaborons-nous ?
          </h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {partnerTypes.map((type) => (
              <article
                key={type.title}
                className="rounded-2xl border border-slate-200 p-6 transition-colors hover:border-blue-200"
              >
                <h3 className="mb-2 text-sm font-bold text-slate-900 font-display">
                  {type.title}
                </h3>
                <p className="text-xs leading-relaxed text-slate-500">
                  {type.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>


      <section
        id="proposer-partenariat"
        className="scroll-mt-40 bg-slate-50 py-16"
        aria-labelledby="partnership-form-title"
      >
        <div className="mx-auto max-w-7xl px-6">

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">

            {/* COLONNE GAUCHE : PROPOSER UN PARTENARIAT */}
            <div>
              <div className="mb-8">
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
                  Passez à l’action
                </p>

                <h2
                  id="partnership-form-title"
                  className="mb-3 text-3xl font-bold text-slate-900 font-display"
                >
                  Proposer un partenariat
                </h2>
              </div>

              <form
                onSubmit={handleSubmit}
                className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
              >
                {/* Tes champs existants */}
                <div className="grid gap-4 sm:grid-cols-2">
                  {[
                    {
                      id: "organisation",
                      label: "Organisation *",
                      type: "text",
                      placeholder: "Nom de votre organisation",
                      key: "organisation" as keyof typeof form,
                    },
                    {
                      id: "responsable",
                      label: "Responsable *",
                      type: "text",
                      placeholder: "Nom et prénom",
                      key: "responsable" as keyof typeof form,
                    },
                    {
                      id: "fonction",
                      label: "Fonction *",
                      type: "text",
                      placeholder: "Votre poste",
                      key: "fonction" as keyof typeof form,
                    },
                    {
                      id: "telephone",
                      label: "Téléphone *",
                      type: "tel",
                      placeholder: "+225 07 00 00 00 00",
                      key: "telephone" as keyof typeof form,
                    },
                    {
                      id: "email",
                      label: "Email *",
                      type: "email",
                      placeholder: "votre@email.com",
                      key: "email" as keyof typeof form,
                    },
                  ].map((field) => (
                    <div
                      key={field.id}
                      className={field.id === "email" ? "sm:col-span-2" : ""}
                    >
                      <label
                        htmlFor={field.id}
                        className="mb-1 block text-sm font-medium text-slate-700"
                      >
                        {field.label}
                      </label>

                      <input
                        id={field.id}
                        type={field.type}
                        placeholder={field.placeholder}
                        required
                        value={form[field.key]}
                        onChange={(event) =>
                          setForm((previous) => ({
                            ...previous,
                            [field.key]: event.target.value,
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                  ))}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="domainePartenariat"
                      className="mb-1 block text-sm font-medium text-slate-700"
                    >
                      Domaine de partenariat *
                    </label>

                    <select
                      id="domainePartenariat"
                      required
                      value={form.domainePartenariat}
                      onChange={(event) =>
                        setForm((previous) => ({
                          ...previous,
                          domainePartenariat: event.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                    >
                      <option value="">Choisir un domaine...</option>
                      {[
                        "Emploi et insertion professionnelle",
                        "Accessibilité numérique",
                        "Formation et éducation",
                        "Inclusion sociale",
                        "Innovation et technologie",
                        "Accompagnement et sensibilisation",
                        "Autre",
                      ].map((domaine) => (
                        <option key={domaine} value={domaine}>
                          {domaine}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="collaboration" className="mb-1 block text-sm font-medium text-slate-700">
                      Type de collaboration *
                    </label>

                    <select
                      id="collaboration"
                      required
                      value={form.typeCollaboration}
                      onChange={(event) =>
                        setForm((previous) => ({
                          ...previous,
                          typeCollaboration: event.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                    >
                      <option value="">Choisir...</option>
                      {[
                        "Partenariat technique",
                        "Partenariat financier",
                        "Partenariat RSE",
                        "Partenariat de projet",
                        "Mécénat",
                        "Formation",
                        "Accompagnement",
                        "Autre",
                      ].map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="domainePartenariat" className="mb-1 block text-sm font-medium text-slate-700">
                    Domaine de partenariat *
                  </label>

                  <select
                    id="domainePartenariat"
                    required
                    value={form.domainePartenariat}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        domainePartenariat: event.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                  >
                    <option value="">Choisir un domaine...</option>
                    {[
                      "Emploi et insertion professionnelle",
                      "Accessibilité numérique",
                      "Formation et éducation",
                      "Inclusion sociale",
                      "Innovation et technologie",
                      "Accompagnement et sensibilisation",
                      "Autre",
                    ].map((domaine) => (
                      <option key={domaine} value={domaine}>
                        {domaine}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="message-partner" className="mb-1 block text-sm font-medium text-slate-700">
                    Description de la proposition *
                  </label>

                  <textarea
                    id="message-partner"
                    required
                    rows={5}
                    placeholder="Décrivez votre projet, ses objectifs et la contribution envisagée..."
                    value={form.message}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        message: event.target.value,
                      }))
                    }
                    className="w-full resize-none rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
                {submitError && (
                  <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                    {submitError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-lg bg-blue-600 py-3.5 font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting
                    ? "Envoi en cours..."
                    : "Envoyer ma proposition de partenariat"}
                </button>
              </form>
            </div>

            {/* COLONNE DROITE : SUIVRE MA DEMANDE */}
            <div id="partnership-tracker" className="scroll-mt-32">
              <div className="mb-8">
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
                  Espace de suivi
                </p>

                <h2 className="mb-3 text-3xl font-bold text-slate-900 font-display">
                  Suivre ma demande
                </h2>

                <p className="text-sm text-slate-600">
                  Saisissez la référence reçue lors de l'envoi de votre proposition
                  pour consulter l'état de son traitement.
                </p>
              </div>

              <PartnershipTracker />
            </div>

          </div>
        </div>
      </section>


    </>
  )
}
