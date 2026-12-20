# CAPH-CI — Note de reprise (handoff)

**Date :** 16 décembre 2026  
**Objet :** état exact des modifications en cours, décisions prises et vérifications déjà faites.  
**Public :** personne/IA qui reprend le dossier après ce point.

---

## 1. Objectif initial

Implémenter les retours du fichier `C:\Users\Frvnck_Fvizvn\Downloads\Prompt\ReadmeF.md`, vérifier les APIs via Swagger puis aligner les 3 fronts sur **une seule API backend**.

- `front-end/` : site public / visiteurs.
- `frontend/` : espace membres (OPH). **Non modifié pendant ce lot.**
- `frontend backoffice/` : back-office CAPH-CI.
- `backend/` : API unique, préfixe global `/api`.

Validation utilisateur : **« tous » = tous les éléments publiés visibles par le visiteur**, sans brouillon ni archivé.

---

## 2. Architecture et accès locaux

| Service | URL | État au dernier contrôle |
|---|---|---|
| API / Swagger | `http://localhost:4000/api/docs` | healthy |
| Swagger JSON | `http://localhost:4000/api/docs-json` | OK |
| Back-office | `http://localhost:5173` | démarré |
| Espace membres | `http://localhost:5174` | démarré (conteneur `caphci-espace-oph-1`) |
| PostgreSQL | `localhost:5433` | healthy |
| Mailpit | `http://localhost:8025` | disponible selon `docker-compose.yml` |

Conteneurs vérifiés avec `docker compose ps` :
- `caphci-backend-1` : **Up (healthy)**, port `4000`.
- `caphci-backoffice-1` : **Up**, port `5173`.
- `caphci-espace-oph-1` : **Up**, port `5174`.
- `caphci-postgres-1` : **Up (healthy)**.

Le script `backend/docker-entrypoint.sh` lance `npx prisma migrate deploy` au démarrage.

---

## 3. Décisions déjà validées

1. **Swagger existant reste la source de vérité.** Pas de refonte d’API : les endpoints existaient surtout été mal consommés par le front.
2. **Événements publics :** `GET /api/public/events?periode=toutes` renvoie **tous** les événements `PUBLIEE` + `VALIDEE`, sans filtre de dates et sans `take: 300`. Le comportement par défaut (aujourd’hui → +90 jours, max 300) reste inchangé.
3. **Opportunités :** `echeance=toutes` existait déjà ;projets et opportunités restent paginés (`{ items, meta }`).
4. **Partenariat :** adhesion demandeur uniquement via `frontend/` (espace membres) ; le site visiteur envoie bien sa demande à l’API publique via `POST /api/public/partnership-requests`.
5. **Notifications in-app :** pas de module backend dédié ajouté. État local/localStorage, centralized dans `AdminLayout.tsx`, bouton **« Tout marquer comme lu »** dans la cloche existante, sans nouveau fichier. Ce travail est déjà dans l’historique Git (`989a586 feat(backoffice): update layout components notifcation`).
6. **Emails :** envoyés côté backend via `backend/src/mail/notifications.service.ts`.
7. **Aucun contexte React ajouté** pour les notifications.
8. **Suivi de partenariat :** reste sur la route mock `/forms/partnership/status/:reference`. Aucun endpoint public backend de suivi trouvé.
9. **Champ Image événement :** placé juste sous **Description** dans le formulaire du back-office, avec le même esprit visuel que `ActualitesPage.tsx` / `ProjetsPage.tsx`. Pas de nouveau fichier de formulaire créé.

---

## 4. Modifications backend

### Schéma Prisma
`backend/prisma/schema.prisma` :
- `Evenement.imageUrl String?` ajouté.
- `DemandePartenariat.typeOrganisation String` ajouté (obligatoire).
- `DemandePartenariat.siteWeb String?` ajouté.

Migration créée :
- `backend/prisma/migrations/20261216090000_partnership_site_event_image/migration.sql`
- **Déjà appliquée** en local (`5 migrations found`, `Applying migration ...`, `All migrations have been successfully applied.`).

### DTO / validation
- `backend/src/modules/events/dto/events.dto.ts` :
  - `imageUrl?: string | null`, `@IsOptional()`, `@Transform(vide)`, `@MaxLength(500)`.
  - Vérifié dans Swagger : `EvenementDto` contient bien `imageUrl`.
- `backend/src/modules/forms/dto/public-partnerships.dto.ts` :
  - `typeOrganisation` obligatoire (`MinLength(2)`, `MaxLength(120)`).
  - `siteWeb` optionnel avec `@IsUrl({ require_protocol: true })` et `MaxLength(300)`.

### Service / email
- `backend/src/modules/forms/public-partnerships.service.ts` : l’e-mail/admin inclut désormais :
  - `Type d'organisation`
  - `Site internet` (`—` si absent).

### Endpoints publics
- `backend/src/modules/public/dto/public.dto.ts` : `PublicEventsQueryDto.periode?: "toutes"`.
- `backend/src/modules/public/public.controller.ts` : description Swagger mise à jour pour `GET /api/public/events`.
- `backend/src/modules/public/public.selects.ts` :
  - `PUB.evenement` inclut `imageUrl`.
  - `PUB.partner` inclut `description`.
- `backend/src/modules/public/public.service.ts` :
  - `evenements(q)` : si `periode=toutes`, suppression du filtre de dates et du `take: 300`.
  - `partenaires()` : ajout de `description`.

---

## 5. Modifications site visiteur (`front-end/`)

### API client — `front-end/src/api/index.ts`
Routes réelles alignées :
- `projects` → `GET /public/projects` + adaptateur `projetDepuisApi`.
- `project(id)` → `GET /public/projects/:id`.
- `news` / `newsItem` → inchangées (`/news`).
- `agenda` → `GET /public/events?periode=toutes` + `evenementDepuisApi`.
- `agendaEvent(id)` → `GET /public/events/:id`.
- `opportunities` → `GET /public/opportunities?echeance=toutes` + `opportuniteDepuisApi`.
- `opportunity(id)` → `GET /public/opportunities/:id`.
- `partners` → `GET /public/partners` + `partenaireDepuisApi`.
- `submitPartnership` → `POST /public/partnership-requests`, avec mapping vers le `FormReceipt` du front.
- `trackPartnership` → toujours `/forms/partnership/status/:reference` (mock).

Point important : les adaptateurs acceptent **les deux formats** :
- forme API (champs métier : `titre`, `dateDebut`, `imageUrl`, `meta`, …),
- forme fixtures MSW (déjà `title`, `summary`, etc.).

### Types / schémas / formulaire
- `front-end/src/types/index.ts` :
  - nouveau type `Partner` avec `description`.
  - `FormReceipt.simulated` est devenu optionnel (`true` seulement pour le mock ; l’API réelle enregistre).
- `front-end/src/schemas/forms.ts` :
  - `typeOrg` → `typeOrganisation`.
  - `domaine` → `domainePartenariat`.
  - `collaboration` → `typeCollaboration`.
  - ajout de `siteWeb` (URL optionnelle).
- `front-end/src/pages/PartnerPage.tsx` :
  - mêmes renommages de champs.
  - ajout du champ **Site internet** sous le type de collaboration.
- `front-end/src/hooks/queries.ts` :
  - `useOpportunities` lit maintenant `d.items` (réponse paginée).
- `front-end/src/pages/DonatePage.tsx` :
  - bouton final renommé `Confirmer ` → `Terminer la simulation` (cohérent avec le parcours de simulation et les tests).

### Mocks MSW — `front-end/src/mocks/handlers/index.ts`
Ajout des routes :
- `/public/events`, `/public/events/:id`
- `/public/projects`, `/public/projects/:id`
- `/public/opportunities`, `/public/opportunities/:id`
- `/public/partners`
- `POST /public/partnership-requests`

Les fixtures restent au format front ; les adaptateurs gèrent la conversion.

### Tests
- `front-end/src/test/interactions.test.tsx` : le mock d’erreur projets pointe désormais sur `/api/public/projects`.

---

## 6. Modifications back-office (`frontend backoffice/`)

- `frontend backoffice/src/types.ts` : `Evenement.imageUrl: string | null`.
- `frontend backoffice/src/pages/caph/AgendaPage.tsx` :
  - import de `fileUrl` (`@/lib/api`) et `FileDropzone` (`@/components/ui/FileDropzone`).
  - `FormulaireEvenement` :
    - `imageUrl` dans l’état initial.
    - champ **Image** juste après **Description**.
    - `FileDropzone compact` (JPG/PNG/WebP, 25 Mo) → `f.set("imageUrl", x.url)`.
    - aperçu + bouton **Retirer l’image**.
    - `imageUrl: v.imageUrl || null` envoyé au POST et au PATCH.
  - Drawer de détail : affiche l’image via `<img src={fileUrl(detail.imageUrl)} ... />`.

Uploads servis par le backend sous `/uploads` ; `fileUrl()` gère les URLs relatives.

---

## 7. Espace membres (`frontend/`)

**Aucune modification pendant ce lot.** Il consomme principalement :
- `/member/*` (authentifié),
- `/public/references`, `/public/oph`, `/public/delegations`, `/public/projects`, `/public/membership-requests*`.

À noter : `frontend/src/api/types.ts` définit `Evenement` **sans `imageUrl`**. Ce n’est pas un blocage pour l’API unique, mais si l’on veut afficher l’image côté membre, il faudra l’ajouter au type et au rendu de `frontend/src/pages/content/EvenementsPage.tsx`.

---

## 8. Vérifications déjà effectuées (résultats réels)

### Swagger / HTTP
Commande utilisée : lecture de `http://localhost:4000/api/docs-json` puis appels HTTP directs.

Résultats :
```text
Swagger events periode: toutes
Swagger partners route: True
Swagger partnership POST: True
Partners count: 7 - description present: True
Events toutes: 10 / defaut: 8 - imageUrl present: True
Projects items: 5 / total: 6
Opportunites items: 5 / total: 7
POST invalide: HTTP 400
POST valide: PAR-2026-00005 - Votre demande de partenariat a bien été envoyée.
```

Schémas Swagger vérifiés :
```text
EvenementDto : titre,typeId,dateDebut,dateFin,journeeEntiere,lieu,description,imageUrl,delegationId,inscriptionOuverte,placesMax,statut
```

Payload valide utilisé pour le POST partenariat :
```json
{
  "organisation": "Entreprise Test API",
  "typeOrganisation": "Entreprise privée",
  "responsable": "Koffi Test",
  "fonction": "Directeur",
  "telephone": "0700000000",
  "email": "test.api@example.com",
  "siteWeb": "https://example.com",
  "domainePartenariat": "Emploi inclusif",
  "typeCollaboration": "Mécénat",
  "message": "Demande de test automatisée via Swagger."
}
```
Réponse : `{ "reference": "PAR-2026-00005", "message": "...", "createdAt": "..." }`.

### Builds
- Backend : `nest build` OK.
- Back-office : build TypeScript + Vite OK.
- Site visiteur : `pnpm build` OK (`tsc --noEmit && vite build`).
  - Seul avertissement non bloquant : chunk JS > 500 kB.

### Tests front visiteur
```text
Test Files  2 passed (2)
Tests       38 passed (38)
Duration    101.60s
```
Dernier run : `pnpm test` via conteneur Node 22 + pnpm.

---

## 9. Commandes utiles / pièges Windows

### Docker
```powershell
docker compose ps
docker compose up -d --build backend backoffice
docker compose logs backend --tail 40
```

### Front visiteur — IMPORTANT
Ne pas utiliser `npm ci` : `package-lock.json` est **désynchronisé** de `package.json` (message `EUSAGE ... Missing: @testing-library/dom ...`).  
Utiliser **pnpm** via conteneur :

```powershell
docker run --rm -v "${PWD}\front-end:/app" -w /app node:22-bookworm-slim `
  sh -c "corepack enable && pnpm build && pnpm test"
```

Si les dépendances ne sont pas déjà présentes dans le volume :
```powershell
docker run --rm -v "${PWD}\front-end:/app" -w /app node:22-bookworm-slim `
  sh -c "corepack enable && pnpm install --frozen-lockfile --ignore-scripts && pnpm build && pnpm test"
```

Piège PowerShell : `npm.ps1 cannot be loaded because running scripts is disabled`. Contournement : `cmd /c npm ...` ou conteneur Docker comme ci-dessus.

Un dossier temporaire `front-end/.pnpm-store/` a été créé puis supprimé ; il ne doit pas être commité.

---

## 10. État Git / commit

**Aucun commit effectué pour ce lot.** Les modifications sont locales dans l’arbre de travail.

Historique récent déjà présent :
```text
989a586 feat(backoffice): update layout components notifcation
7f99b08 add updates on backoffice
1331f93 set up containers
c7f64bf merge member space and backoffice back
```

Fichiers modifiés (18) :
```text
backend/prisma/schema.prisma
backend/src/modules/events/dto/events.dto.ts
backend/src/modules/forms/dto/public-partnerships.dto.ts
backend/src/modules/forms/public-partnerships.service.ts
backend/src/modules/public/dto/public.dto.ts
backend/src/modules/public/public.controller.ts
backend/src/modules/public/public.selects.ts
backend/src/modules/public/public.service.ts
front-end/src/api/index.ts
front-end/src/hooks/queries.ts
front-end/src/mocks/handlers/index.ts
front-end/src/pages/DonatePage.tsx
front-end/src/pages/PartnerPage.tsx
front-end/src/schemas/forms.ts
front-end/src/test/interactions.test.tsx
front-end/src/types/index.ts
frontend backoffice/src/pages/caph/AgendaPage.tsx
frontend backoffice/src/types.ts
```

Nouveau fichier :
```text
backend/prisma/migrations/20261216090000_partnership_site_event_image/migration.sql
```

---

## 11. Points d’attention pour la suite

1. **Tout est vert** du côté backend / Swagger / back-office / site visiteur. Le lot est prêt à être commité.
2. Si l’on veut aller plus loin côté espace membres, ajouter `imageUrl` au type `Evenement` et à l’affichage de `EvenementsPage.tsx`.
3. Le suivi de partenariat public reste mocké ; prévenir l’utilisateur si la question revient.
4. Les notifications in-app reposent sur un état local ; pas de table/endpoint dédié. À garder en tête si une demande de persistance multi-appareils arrive.
5. Le `package-lock.json` du site visiteur reste désynchronisé : soit le régénérer volontairement, soit continuer avec pnpm. Ne pas lancer `npm ci` tel quel.
6. Aucun test n’a été lancé dans `frontend/` (espace membres) pendant ce lot ; il n’a pas été modifié.
