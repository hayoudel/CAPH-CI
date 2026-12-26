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
            <ListeDocuments
                edition={edition}
                setEdition={setEdition}
                categorieFixe={categorie.id}
                integre
                actionAjout={peutModifier(user, "documents") && <Button className="sm:ml-auto" icon={<Plus className="size-4" />} onClick={() => setEdition("nouveau")}>Ajouter un catalogue</Button>}
            />
        </>
    );
}
