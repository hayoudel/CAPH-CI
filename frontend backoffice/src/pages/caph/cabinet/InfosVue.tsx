import { useEffect } from "react";
import { peutModifier } from "@/constants";
import { useAuth } from "@/context/AuthContext";
import { useAction, useDonnee } from "@/hooks/useApi";
import { useFormulaire } from "@/hooks/useFormulaire";
import { fileUrl } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Alert, Skeleton } from "@/components/ui/Feedback";
import { Input, Textarea } from "@/components/ui/Field";
import { FileDropzone } from "@/components/ui/FileDropzone";
import { Erreur, Grille } from "@/components/shared";
import type { CabinetInfos } from "@/types";

const API = "/admin/consulting/infos";
const VIDE = { presentation: "", mission: "", adresse: "", telephone: "", email: "", horaires: "", imageUrl: "", siteWeb: "" };

/** Informations du cabinet affichées sur la page Cabinet du site (Paramètre « cabinet »). */
export function InfosVue() {
    const { user } = useAuth();
    const gestion = peutModifier(user, "cabinet");
    const { data, isLoading, error, refetch } = useDonnee<CabinetInfos>(API);
    const action = useAction([API]);
    const f = useFormulaire(VIDE);
    const v = f.valeurs;
    useEffect(() => {
        if (data) for (const k of Object.keys(VIDE) as (keyof typeof VIDE)[]) f.set(k, (data[k] ?? "") as string);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data]);
    if (error) return <Erreur erreur={error} onRetry={refetch} />;
    if (isLoading) return <div className="p-4"><Skeleton className="h-64" /></div>;
    const enregistrer = () =>
        f.soumettre(
            () => action.mutateAsync({ method: "put", path: API, data: { ...v, email: v.email || null, imageUrl: v.imageUrl || null, siteWeb: v.siteWeb || null }, succes: "Informations du cabinet enregistrées", silencieux: true }),
            () => ({
                email: v.email && !/^\S+@\S+\.\S+$/.test(v.email.trim()) ? "Adresse e-mail invalide." : "",
                siteWeb: v.siteWeb && !/^https?:\/\//.test(v.siteWeb) ? "Adresse du site invalide (https://…)." : "",
            }),
        );
    return (
        <form className="space-y-4 p-4" onSubmit={(e) => (e.preventDefault(), enregistrer())}>
            {f.erreurGlobale && <Alert kind="error">{f.erreurGlobale}</Alert>}
            <fieldset disabled={!gestion} className="space-y-4">
                <Textarea label="Présentation" rows={5} value={v.presentation} onChange={(e) => f.set("presentation", e.target.value)} />
                <Textarea label="Mission" rows={3} value={v.mission} onChange={(e) => f.set("mission", e.target.value)} />
                <Grille cols={3}>
                    <Input label="Adresse" value={v.adresse} onChange={(e) => f.set("adresse", e.target.value)} />
                    <Input label="Horaires" placeholder="ex. Lun–Ven, 8h–17h" value={v.horaires} onChange={(e) => f.set("horaires", e.target.value)} />
                    <Input label="Téléphone" type="tel" value={v.telephone} onChange={(e) => f.set("telephone", e.target.value)} />
                    <Input label="E-mail" type="email" value={v.email} onChange={(e) => f.set("email", e.target.value)} error={f.erreurs.email} />
                    <Input label="Site internet" type="url" placeholder="https://…" value={v.siteWeb} onChange={(e) => f.set("siteWeb", e.target.value)} error={f.erreurs.siteWeb} />
                </Grille>
                <div className="space-y-2">
                    <p className="text-[13px] font-semibold">Image / bannière</p>
                    {v.imageUrl ? (
                        <div className="flex items-center gap-3">
                            <img src={fileUrl(v.imageUrl)} alt="Bannière du cabinet" className="h-24 w-44 rounded border border-line object-cover" />
                            {gestion && <Button variant="ghost" size="sm" onClick={() => f.set("imageUrl", "")}>Retirer l'image</Button>}
                        </div>
                    ) : (
                        gestion && <FileDropzone compact accept="image/png,image/jpeg,image/webp" hint="JPG, PNG ou WebP" onUploaded={(x) => f.set("imageUrl", x.url)} />
                    )}
                </div>
            </fieldset>
            {gestion && <div className="flex justify-end"><Button type="submit" loading={action.isPending}>Enregistrer</Button></div>}
        </form>
    );
}
