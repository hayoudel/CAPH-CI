import { useState } from "react";
import { Plus } from "lucide-react";
import { peutModifier } from "@/constants";
import { useAuth } from "@/context/AuthContext";
import { useDonnee } from "@/hooks/useApi";
import { Button } from "@/components/ui/Button";
import { Alert, Skeleton } from "@/components/ui/Feedback";
import { ListeDocuments } from "../DocumentsPage";
import type { DocumentItem, ListeRef } from "@/types";

/** Catégorie de document lue par /public/consulting pour le catalogue du cabinet. */
export const CATEGORIE_CATALOGUE = "Catalogues et brochures";

/** Catalogue = documents de la catégorie « Catalogues et brochures » : on réutilise la gestion des Documents. */
export function CatalogueVue() {
    const { user } = useAuth();
    const { data: listes, isLoading } = useDonnee<ListeRef[]>("/admin/references");
    const [edition, setEdition] = useState<DocumentItem | "nouveau" | null>(null);
    const categorie = listes?.find((l) => l.liste === "CATEGORIE_DOCUMENT")?.options.find((o) => o.libelle === CATEGORIE_CATALOGUE);
    if (isLoading) return <div className="p-4"><Skeleton className="h-32" /></div>;
    if (!categorie) return <div className="p-4"><Alert kind="warning">La catégorie de document « {CATEGORIE_CATALOGUE} » est introuvable. Créez-la dans Paramètres → Listes → Catégories de documents.</Alert></div>;
    return (
        <>
            <div className="flex flex-wrap items-center gap-3 px-4 pt-3">
                <p className="text-sm text-muted">Le catalogue publié le plus récent est proposé au téléchargement sur la page Cabinet du site.</p>
                {peutModifier(user, "documents") && <Button className="ml-auto" icon={<Plus className="size-4" />} onClick={() => setEdition("nouveau")}>Ajouter un catalogue</Button>}
            </div>
            <ListeDocuments edition={edition} setEdition={setEdition} categorieFixe={categorie.id} />
        </>
    );
}
