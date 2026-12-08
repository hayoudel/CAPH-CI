import { BadRequestException, Logger, ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import "reflect-metadata";
import { AppModule } from "./app.module";
import { configurerSwagger } from "./config/swagger";
import { PrismaExceptionFilter } from "./common/filters/prisma-exception.filter";
import { DOSSIER_PUBLIC } from "./modules/uploads/uploads.constants";

// Les montants BigInt (budgets) sont renvoyés en nombre dans le JSON.
(BigInt.prototype as unknown as { toJSON: () => number }).toJSON = function (this: bigint) {
    return Number(this);
};

async function bootstrap() {
    const app = await NestFactory.create<NestExpressApplication>(AppModule);
    const config = app.get(ConfigService);

    app.setGlobalPrefix("api");
    app.set("trust proxy", 1);
    // cross-origin : le site public et le back-office affichent les images servies par l'API
    app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
    app.use(cookieParser());
    // Fichiers publics uniquement (images, logos, médias). Les documents privés passent par des routes protégées.
    app.useStaticAssets(DOSSIER_PUBLIC, {
        prefix: "/uploads",
        index: false,
        dotfiles: "deny",
        setHeaders: (res) => {
            res.setHeader("X-Content-Type-Options", "nosniff");
            // Un SVG ouvert directement ne peut exécuter aucun script
            res.setHeader("Content-Security-Policy", "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox");
        },
    });
    app.useGlobalFilters(new PrismaExceptionFilter());

    const origines = [config.get<string>("BACKOFFICE_URL"), config.get<string>("SITE_URL"), config.get<string>("ESPACE_MEMBRES_URL")].filter((o): o is string => Boolean(o));
    app.enableCors({ origin: origines, credentials: true });

    app.useGlobalPipes(
        new ValidationPipe({
            whitelist: true,
            forbidNonWhitelisted: true,
            transform: true,
            exceptionFactory: (erreurs) =>
                new BadRequestException({
                    message: "Certaines informations sont invalides.",
                    erreurs: erreurs.map((e) => ({
                        champ: e.property,
                        messages: Object.values(e.constraints ?? {}),
                    })),
                }),
        }),
    );

    const docs = configurerSwagger(app);

    const port = Number(config.get("PORT") ?? 4000);
    await app.listen(port);
    Logger.log(`API CAPH-CI démarrée sur http://localhost:${port}/api`, "Bootstrap");
    if (docs) Logger.log(`Documentation Swagger : http://localhost:${port}/api/docs`, "Bootstrap");
}

void bootstrap();
