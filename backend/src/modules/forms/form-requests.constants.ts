import { StatutTraitement } from "@prisma/client";

export const LIBELLES: Record<StatutTraitement, string> = { NOUVELLE: "Nouvelle", EN_TRAITEMENT: "En traitement", TRAITEE: "Traitée", ARCHIVEE: "Archivée" };
