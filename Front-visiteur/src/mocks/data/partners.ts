 export type Partner = {
  id: string
  name: string
  category: string
  description: string
  initials: string
  isProvisional: boolean
}

/**
 * Les partenaires officiels et leurs logos seront ajoutés après validation.
 * Cette structure centralisée permet de les remplacer sans modifier les composants.
 */
export const partners: Partner[] = [
  {
    id: "institutionnel",
    name: "Partenaire institutionnel",
    category: "Institutions publiques",
    description:
      "Coopération institutionnelle pour renforcer les politiques publiques inclusives et la défense des droits.",
    initials: "PI",
    isProvisional: true,
  },
  {
    id: "technique",
    name: "Partenaire technique",
    category: "Expertise et accompagnement",
    description:
      "Mobilisation d’expertises, de méthodes et d’outils au service des projets portés par la CAPH-CI.",
    initials: "PT",
    isProvisional: true,
  },
  {
    id: "financier",
    name: "Partenaire financier",
    category: "Financement de projets",
    description:
      "Soutien financier transparent à des actions concrètes en faveur de l’autonomie et de l’inclusion.",
    initials: "PF",
    isProvisional: true,
  },
  {
    id: "emploi",
    name: "Partenaire emploi",
    category: "Insertion professionnelle",
    description:
      "Collaboration pour la formation, l’entrepreneuriat et l’accès durable des personnes handicapées à l’emploi.",
    initials: "PE",
    isProvisional: true,
  },
  {
    id: "accessibilite",
    name: "Partenaire accessibilité",
    category: "Accessibilité universelle",
    description:
      "Actions communes pour améliorer l’accessibilité des services, des lieux, des transports et du numérique.",
    initials: "PA",
    isProvisional: true,
  },
  {
    id: "solidarite",
    name: "Partenaire solidarité",
    category: "Santé et protection sociale",
    description:
      "Appui aux programmes de santé, de réadaptation, d’aides techniques et d’accompagnement communautaire.",
    initials: "PS",
    isProvisional: true,
  },
]
