// Libellés, couleurs des statuts et règles d'affichage par rôle

export type Tone = "neutral" | "blue" | "green" | "amber" | "red" | "violet" | "sky";
export type Option = { value: string; label: string; tone?: Tone };

const opts = (map: Record<string, [string, Tone?]>): Option[] => Object.entries(map).map(([value, [label, tone]]) => ({ value, label, tone }));

export const STATUTS = {
    publication: opts({ BROUILLON: ["Brouillon", "neutral"], PLANIFIEE: ["Programmée", "sky"], PUBLIEE: ["Publiée", "green"], ARCHIVEE: ["Archivée", "violet"] }),
    validation: opts({ EN_ATTENTE: ["En attente", "amber"], VALIDEE: ["Validée", "green"], REFUSEE: ["Refusée", "red"] }),
    devis: opts({ NOUVELLE: ["Nouvelle", "sky"], EN_ETUDE: ["En étude", "amber"], DEVIS_ENVOYE: ["Devis envoyé", "violet"], ACCEPTE: ["Accepté", "green"], REFUSE: ["Refusé", "red"] }),
    projet: opts({ EN_PREPARATION: ["En préparation", "sky"], EN_COURS: ["En cours", "blue"], TERMINE: ["Terminé", "green"], SUSPENDU: ["Suspendu", "amber"] }),
    delegation: opts({ ACTIVE: ["Active", "green"], EN_CREATION: ["En création", "sky"], INACTIVE: ["Inactive", "neutral"] }),
    adherent: opts({ ACTIF: ["Active", "green"], SUSPENDU: ["Suspendue", "amber"], RADIE: ["Radiée", "red"] }),
    adhesion: opts({
        DEMANDE_RECUE: ["Demande reçue", "blue"], VERIFICATION: ["Vérification", "sky"], COMPLEMENT_DEMANDE: ["Complément demandé", "amber"],
        VALIDATION_EN_COURS: ["Validation en cours", "violet"], DECISION_COMMUNIQUEE: ["Décision communiquée", "neutral"],
    }),
    decision: opts({ ACCEPTEE: ["Acceptée", "green"], REFUSEE: ["Refusée", "red"] }),
    traitement: opts({ NOUVELLE: ["Nouvelle", "blue"], EN_TRAITEMENT: ["En traitement", "amber"], TRAITEE: ["Traitée", "green"], ARCHIVEE: ["Archivée", "neutral"] }),
    compte: opts({ ACTIF: ["Actif", "green"], INVITE: ["Invitation envoyée", "sky"], SUSPENDU: ["Suspendu", "red"] }),
    visibilite: opts({ PUBLIC: ["Public", "green"], MEMBRES: ["Membres", "sky"], INTERNE: ["Interne CAPH-CI", "violet"] }),
    rapport: opts({ SOUMIS: ["Reçu", "blue"], EN_LECTURE: ["En lecture", "amber"], VALIDE: ["Validé", "green"], A_COMPLETER: ["À compléter", "red"] }),
    communication: opts({ ACTIVE: ["Diffusée", "green"], ARCHIVEE: ["Archivée", "neutral"] }),
};

export const TYPES = {
    demandeur: opts({ PERSONNE_MORALE: ["Personne morale"], PERSONNE_PHYSIQUE: ["Personne physique"] }),
    nature: opts({ PREMIERE_ADHESION: ["Première adhésion"], RENOUVELLEMENT: ["Renouvellement"] }),
    categoriePersonne: opts({ PERSONNE_HANDICAPEE: ["Personne handicapée"], PARENT_TUTEUR_REPRESENTANT: ["Parent / tuteur / représentant"], ENGAGEMENT_RECONNU: ["Engagement reconnu"] }),
    media: opts({ PHOTO: ["Photo"], VIDEO: ["Vidéo"] }),
    rapport: opts({ ACTIVITE: ["Rapport d'activité"], FINANCIER: ["Rapport financier"] }),
    cible: opts({ TOUS: ["Tous les membres"], DELEGATION: ["Une délégation"], ADHERENT: ["Nouveaux membres"] }),
};

export const labelOf = (list: Option[], value?: string | null) => list.find((o) => o.value === value)?.label ?? value ?? "";
export const toneOf = (list: Option[], value?: string | null): Tone => list.find((o) => o.value === value)?.tone ?? "neutral";

// ─── Droits d'affichage (miroir des contrôles de l'API, qui reste seule juge) ───

export type Module =
    | "tableau" | "oph" | "actualites" | "projets" | "opportunites" | "agenda" | "delegations" | "annuaire" | "partenaires"
    | "documents" | "mediatheque" | "indicateurs" | "domaines" | "cabinet" | "adhesions" | "partenariats" | "inscriptions" | "communications" | "rapports"
    | "utilisateurs" | "journal" | "parametres";

export type ModuleSoumission = "news" | "projects" | "opportunities" | "events" | "documents";
export type Niveau = "lecture" | "ecriture";
type Droits = { permissions: Partial<Record<Module, Niveau | null>> | null; validations: ModuleSoumission[] } | null | undefined;

/*
 * Les droits viennent de l'API (/auth/me), qui applique la même matrice dans ses gardes :
 * le front ne fait qu'afficher ou masquer, l'API reste seule juge.
 */
export const peutVoir = (u: Droits, m: Module) => !!u?.permissions?.[m];
export const peutModifier = (u: Droits, m: Module) => u?.permissions?.[m] === "ecriture";
export const peutValider = (u: Droits, m: ModuleSoumission) => !!u?.validations?.includes(m);
