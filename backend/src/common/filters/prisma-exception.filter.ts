import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus, Logger } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import type { Response } from "express";

/** Traduit les erreurs Prisma courantes en réponses HTTP lisibles. */
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
    private readonly logger = new Logger(PrismaExceptionFilter.name);

    catch(erreur: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
        const res = host.switchToHttp().getResponse<Response>();
        const [statusCode, message] = this.traduire(erreur);
        if (statusCode === HttpStatus.INTERNAL_SERVER_ERROR) this.logger.error(erreur.message);
        res.status(statusCode).json({ statusCode, message });
    }

    private traduire(e: Prisma.PrismaClientKnownRequestError): [number, string] {
        switch (e.code) {
            case "P2002":
                return [HttpStatus.CONFLICT, "Un élément avec cette valeur existe déjà."];
            case "P2025":
                return [HttpStatus.NOT_FOUND, "Élément introuvable."];
            case "P2003":
                return [HttpStatus.BAD_REQUEST, "Cet élément est lié à des données inexistantes ou encore utilisées."];
            default:
                return [HttpStatus.INTERNAL_SERVER_ERROR, "Erreur de base de données."];
        }
    }
}
