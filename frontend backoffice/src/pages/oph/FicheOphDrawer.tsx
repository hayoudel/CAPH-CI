import { Lock } from "lucide-react";
import { STATUTS } from "@/constants";
import { useDonnee } from "@/hooks/useApi";
import { formatDate } from "@/lib/format";
import { fileUrl } from "@/lib/api";
import { StatusBadge } from "@/components/ui/Badge";
import { InfoRow } from "@/components/ui/Card";
import { Alert, OrgLogo, Spinner } from "@/components/ui/Feedback";
import { Drawer } from "@/components/ui/Modal";
import type { FicheOph } from "@/types";

/** Fiche d'identité d'une OPH — consultation uniquement (aucune modification depuis le back-office). */
export function FicheOphDrawer({ id, onClose }: { id: number | null; onClose: () => void }) {
    const { data } = useDonnee<FicheOph>(id ? `/admin/oph/${id}` : null);
    return (
        <Drawer open={!!id} onClose={onClose} title={data?.denomination ?? "Fiche OPH"} subtitle={data ? `N° adhérent ${data.numeroAdherent}` : undefined}>
            {id && <FicheOphContenu id={id} />}
        </Drawer>
    );
}

/** Informations de l'OPH (onglet « Fiche » du panneau de l'Espace OPH, tiroir de l'Annuaire). */
export function FicheOphContenu({ id }: { id: number }) {
    const { data, isLoading } = useDonnee<FicheOph>(`/admin/oph/${id}`);
    if (isLoading || !data) return <div className="flex justify-center py-16"><Spinner /></div>;
    return (
        <div className="space-y-5 p-5">
            <div className="flex items-center gap-4">
                <OrgLogo sigle={data.sigle ?? data.denomination ?? "OPH"} src={data.logoUrl ? fileUrl(data.logoUrl) : null} size="lg" />
                <div>
                    <p className="text-lg font-semibold">{data.denomination}{data.sigle && <span className="text-muted"> ({data.sigle})</span>}</p>
                    <div className="mt-1 flex flex-wrap gap-2">
                        <StatusBadge options={STATUTS.adherent} value={data.statut} />
                        {data.membreHonoraire && <span className="text-xs font-semibold text-accent-700">Membre honoraire</span>}
                    </div>
                </div>
            </div>
            <Alert kind="info"><span className="inline-flex items-center gap-1.5"><Lock className="size-3.5" aria-hidden />Fiche en lecture seule : les informations sont mises à jour par le Représentant habilité de l'OPH.</span></Alert>
            <dl className="divide-y divide-line">
                <InfoRow label="Localisation">{[data.ville, data.region?.libelle].filter(Boolean).join(", ") || "—"}</InfoRow>
                <InfoRow label="Siège">{data.siege}</InfoRow>
                <InfoRow label="Délégations">{data.delegationsOph.map((d) => d.nom).join(", ") || "—"}</InfoRow>
                <InfoRow label="Domaine et zone d'intervention">{data.domaineZoneIntervention}</InfoRow>
                <InfoRow label="Types de handicap">{data.typesHandicap.map((t) => t.typeHandicap.libelle).join(", ") || "—"}</InfoRow>
                <InfoRow label="Responsable">{[data.representantNom, data.representantFonction].filter(Boolean).join(" — ") || "—"}</InfoRow>
                <InfoRow label="Contact du responsable">{[data.representantTelephone, data.representantEmail].filter(Boolean).join(" · ") || "—"}</InfoRow>
                <InfoRow label="Téléphone">{data.telephone}</InfoRow>
                <InfoRow label="E-mail">{data.email}</InfoRow>
                <InfoRow label="N° de récépissé">{data.numeroRecepisse}</InfoRow>
                <InfoRow label="Adhérente depuis">{formatDate(data.dateAdhesion)}</InfoRow>
                <InfoRow label="Publié dans l'annuaire">{[data.publierTelephone && "téléphone", data.publierEmail && "e-mail", data.publierAdresse && "adresse"].filter(Boolean).join(", ") || "Aucune coordonnée"}</InfoRow>
            </dl>
            {data.description && <p className="whitespace-pre-line text-sm">{data.description}</p>}
        </div>
    );
}
