import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

export interface EntreeJournal {
    userId?: number | null;
    utilisateurNom: string;
    module: string;
    action: string;
    elementId?: string | number | null;
    details?: string;
}

@Injectable()
export class ActivityLogService {
    private readonly logger = new Logger(ActivityLogService.name);

    constructor(private readonly prisma: PrismaService) {}

    /** Enregistre une action. Une erreur de journalisation ne bloque jamais l'action métier. */
    async enregistrer(entree: EntreeJournal): Promise<void> {
        try {
            await this.prisma.journalActivite.create({
                data: {
                    userId: entree.userId ?? null,
                    utilisateurNom: entree.utilisateurNom,
                    module: entree.module,
                    action: entree.action,
                    elementId: entree.elementId != null ? String(entree.elementId) : null,
                    details: entree.details,
                },
            });
        } catch (erreur) {
            this.logger.error("Échec de journalisation", erreur as Error);
        }
    }
}
