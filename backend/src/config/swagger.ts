import type { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";

const DESCRIPTION = `
API unique de la CAPH-CI : site public, espace membres et back-office.

- **Public · …** : routes du site, sans connexion (\`/api/public/*\`). Ne renvoient que les contenus publiés et validés.
- **Authentification** : connexion, code par email (Administrateur général), jeton d'accès et rafraîchissement par cookie.
- **Admin · …** : back-office, réservé au personnel selon son rôle (\`/api/admin/*\`).

**Tester une route protégée** : appeler \`POST /api/auth/login\` puis \`POST /api/auth/verify-code\`, copier \`accessToken\`
et le coller dans le bouton **Authorize** (valable 15 minutes).

Les listes renvoient \`{ items, meta: { page, limit, total, totalPages } }\`. Les erreurs de validation renvoient
\`{ message, erreurs: [{ champ, messages }] }\`.
`;

/** Documentation interactive sur /api/docs (JSON sur /api/docs-json). Désactivée en production sauf si SWAGGER=true. */
export function configurerSwagger(app: INestApplication) {
    if (process.env.NODE_ENV === "production" && process.env.SWAGGER !== "true") return false;

    const config = new DocumentBuilder()
        .setTitle("API CAPH-CI")
        .setDescription(DESCRIPTION)
        .setVersion("1.0")
        .addBearerAuth({
            type: "http",
            scheme: "bearer",
            bearerFormat: "JWT",
            description: "Jeton renvoyé par /auth/verify-code ou /auth/login",
        })
        .addCookieAuth("caph_refresh", { type: "apiKey", in: "cookie" }, "refresh")
        .build();

    const document = SwaggerModule.createDocument(app, config, {
        autoTagControllers: false,
        operationIdFactory: (controller, method) => `${controller.replace(/Controller$/, "")}_${method}`,
    });

    // Ordre d'affichage : site public d'abord, puis authentification, puis back-office
    const rang = (t: string) => (t.startsWith("Public") ? 0 : t === "Authentification" ? 1 : t.startsWith("Espace membre") ? 2 : 3);
    const tags = new Set<string>();
    for (const chemin of Object.values(document.paths))
        for (const op of Object.values(chemin)) for (const t of (op as { tags?: string[] }).tags ?? []) tags.add(t);
    document.tags = [...tags].sort((a, b) => rang(a) - rang(b) || a.localeCompare(b, "fr")).map((name) => ({ name }));

    SwaggerModule.setup("api/docs", app, document, {
        customSiteTitle: "API CAPH-CI — Documentation",
        swaggerOptions: {
            persistAuthorization: true,
            docExpansion: "none",
            tagsSorter: undefined,
            operationsSorter: undefined,
            filter: true,
            displayRequestDuration: true,
        },
    });
    return true;
}
