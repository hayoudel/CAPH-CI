import { useId, useRef, useState } from "react";
import { FileUp, Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { uploadFile, apiError } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import type { FichierEnvoye } from "@/types";

// Zone de dépôt (glisser-déposer ou clic) — envoie réellement le fichier à l'API
export function FileDropzone({
    onUploaded, accept, prive = false, label = "Glissez un fichier ici ou cliquez pour parcourir", hint, compact,
}: { onUploaded: (f: FichierEnvoye) => void; accept?: string; prive?: boolean; label?: string; hint?: string; compact?: boolean }) {
    const [drag, setDrag] = useState(false);
    const [progress, setProgress] = useState<number | null>(null);
    const input = useRef<HTMLInputElement>(null);
    const toast = useToast();
    const inputId = useId();

    const handle = async (files: FileList | null) => {
        const f = files?.[0];
        if (!f) return;
        try {
            onUploaded(await uploadFile(f, { prive, onProgress: setProgress }));
        } catch (e) {
            toast.error("Échec de l'envoi du fichier", apiError(e).message);
        } finally {
            setProgress(null);
            if (input.current) input.current.value = "";
        }
    };

    return (
        <div
            onDragOver={(e) => {
                e.preventDefault();
                setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
                e.preventDefault();
                setDrag(false);
                handle(e.dataTransfer.files);
            }}
            className={cn("relative rounded-xl border-2 border-dashed text-center transition-colors", drag ? "border-brand-500 bg-brand-50" : "border-slate-300 bg-slate-50/50 hover:border-brand-300", compact ? "px-4 py-4" : "px-6 py-7")}
        >
            <input ref={input} type="file" accept={accept} className="sr-only" id={inputId} onChange={(e) => handle(e.target.files)} />
            <label htmlFor={inputId} className="flex cursor-pointer flex-col items-center gap-2">
                {progress !== null ? <Loader2 className="size-7 animate-spin text-brand-600" aria-hidden /> : <FileUp className="size-7 text-brand-600" aria-hidden />}
                <span className="text-sm font-semibold text-ink" aria-live="polite">{progress !== null ? `Envoi… ${progress} %` : label}</span>
                {hint && <span className="text-[13px] text-muted">{hint}</span>}
            </label>
        </div>
    );
}
