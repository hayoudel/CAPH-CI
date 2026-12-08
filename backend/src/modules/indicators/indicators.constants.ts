import { Indicateur, IndicateurValeur } from "@prisma/client";

/** Decimal → number pour le JSON. */
export const versNombre = (i: Indicateur & { historique?: IndicateurValeur[] }) => ({
    ...i,
    valeur: Number(i.valeur),
    historique: i.historique?.map((h) => ({ ...h, valeur: Number(h.valeur) })),
});
