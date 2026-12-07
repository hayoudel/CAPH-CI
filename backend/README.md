# API CAPH-CI (NestJS + Prisma + PostgreSQL)

Une seule API pour le back-office, l'espace membres et le site public.

| Préfixe | Utilisé par | Accès |
|---|---|---|
| `/api/auth/*` | tous | login (code par e-mail pour l'Administrateur général), mot de passe |
| `/api/admin/*` | back-office | personnel CAPH-CI (8 rôles) |
| `/api/member/*` | espace membres | Représentant habilité, Secrétaire général, Trésorier, Adhérent personne physique |
| `/api/public/*` | site public | sans connexion |

## Structure

```
src/
├── main.ts                     # démarrage (préfixe /api, CORS, validation, fichiers publics)
├── app.module.ts               # assemble tous les modules
├── common/                     # partagé : rôles, décorateurs, filtres, pagination, slugs
├── prisma/                     # PrismaModule (global) + PrismaService
├── mail/                       # MailModule (global), MailService, templates/ (gabarit HTML)
└── modules/
    ├── auth/                   # connexion + code e-mail, sessions, invitations, guards/
    ├── activity-log/           # journal d'activité (service global + routes /admin/activity-log)
    ├── references/             # référentiels + domaines d'intervention (global)
    ├── uploads/                # dépôt de fichiers (global)
    ├── dashboard/              # tableau de bord
    ├── oph/                    # espace OPH : soumissions, validation, annuaire
    ├── news/ projects/ opportunities/ events/
    ├── delegations/ partners/ documents/ media-library/ indicators/
    ├── forms/                  # adhésions (memberships), partenariats, inscriptions
    ├── users/                  # utilisateurs & rôles
    └── settings/               # paramètres
```

Chaque module suit la convention NestJS : `<nom>.module.ts`, `<nom>.controller.ts`, `<nom>.service.ts`, `dto/<nom>.dto.ts`, et `<nom>.constants.ts` pour les sélections Prisma partagées.

## Démarrage

```bash
cp .env.example .env          # puis renseigner DATABASE_URL et les secrets
npm install
npx prisma migrate dev --name init
npm run seed                  # référentiels, 8 domaines, expertises, chiffres clés, administrateur
npm run dev                   # http://localhost:4000/api
```

Vérification : `npm run typecheck` puis `npm run build`.

## Données de démonstration

```bash
npm run seed:demo     # après « npm run seed » ; refusé si NODE_ENV=production ; sans effet s'il a déjà été lancé
```

Données fictives : 8 délégations, 10 OPH, 3 adhérents personnes physiques, 7 projets, 14 actualités, 11 opportunités,
10 événements, 9 documents (vrais PDF de test), 6 demandes d'adhésion à toutes les étapes, partenariats, inscriptions,
cotisations, rapports, historique des chiffres clés et journal. Plusieurs soumissions d'OPH sont en attente de validation.

Mot de passe de tous les comptes de démonstration : `Demo2026!x`.

- **Personnel** (un compte par rôle) : adresses en alias de `DEMO_EMAIL` (ou `SMTP_USER`), par ex.
  `ton.adresse+communication@gmail.com`. Sans adresse configurée : `communication@caphci.test`, etc.
  Seul l'Administrateur général reçoit un code de connexion par e-mail.
- **Espace membres** : `president@alnv.test`, `secretaire@alnv.test`, `tresorier@alnv.test`, `moussa.diabate@demo.test`.

## Documentation Swagger

Avec l'API démarrée : **http://localhost:4000/api/docs** (JSON OpenAPI : `/api/docs-json`, importable dans Postman).
Chaque route y a un résumé et une description, les paramètres de filtre et les corps de requête sont générés depuis les DTO.
Pour une route protégée : `POST /api/auth/login` puis `POST /api/auth/verify-code`, puis coller `accessToken` dans **Authorize**.
Désactivée en production, sauf si `SWAGGER=true`.

## API publique du site (`/api/public`, sans connexion)

Ne renvoie que les contenus **publiés et validés**. Les soumissions d'OPH en attente, les opportunités réservées aux membres
et les documents internes n'y apparaissent jamais. Pour une OPH, téléphone, email et adresse valent `null` si elle n'a pas
accepté de les publier.

| Route | Contenu |
| --- | --- |
| `GET site` · `home` · `references` · `indicators` | Infos de l'organisation, accueil en un appel, listes de filtres, chiffres clés |
| `GET domains` · `domains/:slug` | Domaines d'intervention, page d'un domaine (projets, actualités) |
| `GET oph` · `oph/:id` | Annuaire des OPH membres (filtres région, handicap, délégation, domaine), fiche publique |
| `GET delegations` · `delegations/:id` | Délégations avec GPS pour la carte, page d'une délégation (OPH, actualités, événements, projets) |
| `GET news` · `news/:slug` | Actualités, article |
| `GET projects` · `projects/:slug` | Projets (filtres domaine, région, année, public, partenaire, état), fiche complète |
| `GET opportunities` · `opportunities/:slug` | Opportunités publiques (`echeance=ouvertes|bientot|toutes`) |
| `GET events` · `events/:slug` | Agenda (`du`, `au`), détail |
| `GET partners` · `impact-stories` | Partenaires de l'accueil, histoires d'impact |
| `GET documents` · `documents/:id/download` | Documents publics, téléchargement |
| `GET albums` · `albums/:slug` · `media` | Médiathèque |
| `GET consulting` | Cabinet : expertises, formations, brochure |

## Droits par rôle (back-office)

Source unique : `src/common/constants/permissions.ts`. Les gardes des contrôleurs l'appliquent, et `/auth/me` renvoie
`permissions` (par module : `lecture`, `ecriture` ou `null`) et `validations` (soumissions OPH que le rôle valide) :
le front s'en sert pour le menu, les onglets et les boutons. **E** = écriture, **L** = lecture, vide = masqué.
L'Administrateur général a tout, plus Utilisateurs & rôles et Paramètres.

| Module | Direction | Communication | Projets | Cabinet | Adhésions | Opportunités | Délégation |
| --- | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| Tableau de bord (limité au périmètre) | L | L | L | L | L | L | L |
| OPH (onglets = soumissions validées) | toutes | actualités, agenda | projets | | fiches | opportunités | fiches de sa délégation |
| Actualités | E | E | | | | | |
| Projets & programmes | E | | E | | | | |
| Opportunités | E | | | | | E | |
| Agenda | E | E | L | L | | | L |
| Délégations | E | | | | L | | E (la sienne, hors nom, région, statut) |
| Annuaire OPH | L | | | | L | | L (sa délégation) |
| Partenaires | E | E | L | | | | |
| Documents | E | E | E | E | | | |
| Médiathèque | E | E | | | | | |
| Chiffres clés | E | E | L | | | | |
| Demandes d'adhésion | | | | | E | | |
| Partenariats | E | E | | | | | |
| Inscriptions | E | E | | E | | | |
| Journal d'activité | L | | | | | | |

Sans accès au journal, « Activité récente » du tableau de bord ne montre que ses propres actions.

## Connexion

- **Administrateur général** : e-mail + mot de passe, puis code à 6 chiffres envoyé par e-mail
  (valable 10 min, 5 essais, renvoi possible après 60 s, 5 codes max par 15 min).
- **Autres rôles du personnel et membres** : e-mail + mot de passe (réponse `CONNECTE` directe).
- Jeton d'accès JWT (15 min) dans la réponse, à envoyer en `Authorization: Bearer …`.
- Jeton de rafraîchissement dans un cookie `httpOnly` (`caph_refresh`, 7 jours), renouvelé à chaque usage.
  Un ancien jeton rejoué ferme toutes les sessions du compte.

| Méthode | Route | Corps |
|---|---|---|
| POST | `/api/auth/login` | `{ email, motDePasse }` → `CODE_REQUIS` (personnel) ou `CONNECTE` (membre) |
| POST | `/api/auth/verify-code` | `{ challengeId, code }` → `CONNECTE` |
| POST | `/api/auth/resend-code` | `{ challengeId }` → nouveau `challengeId` |
| POST | `/api/auth/refresh` | cookie |
| POST | `/api/auth/logout` | — |
| GET | `/api/auth/me` | — |
| POST | `/api/auth/forgot-password` | `{ email }` |
| POST | `/api/auth/reset-password` | `{ token, nouveauMotDePasse }` |
| POST | `/api/auth/change-password` | `{ motDePasseActuel, nouveauMotDePasse }` |

Sans `SMTP_HOST` en développement, les e-mails (dont le code) s'affichent dans la console de l'API.

## Rôles

Hiérarchie appliquée par `@Roles(...)` :
- l'Administrateur général a les droits de tout le personnel ;
- le Représentant habilité a les droits du Secrétaire général et du Trésorier.

## Routes du back-office (`/api/admin`)

Noms de routes en anglais ; les champs JSON et les rôles restent en français.

| Module | Route |
|---|---|
| Tableau de bord | `GET /admin/dashboard` |
| Espace OPH | `GET /admin/oph`, `/admin/oph/options`, `/admin/oph/:id`, `/admin/oph/:id/submissions?module=news\|projects\|opportunities\|events` |
| Validation | `POST /admin/submissions/:module/:id/approve`, `/reject` |
| Actualités | `/admin/news` (+ `/:id/publish`, `/draft`, `/archive`) |
| Projets & Programmes | `/admin/projects` (+ `/:id/publish`, `/draft`, `/archive`) |
| Opportunités | `/admin/opportunities` (+ `/:id/publish`, `/archive`) |
| Agenda | `/admin/events` |
| Délégations | `/admin/delegations` |
| Annuaire OPH | `GET /admin/directory` (lecture seule) |
| Partenaires | `/admin/partners` |
| Documents | `/admin/documents` (+ `/:id/download`) |
| Médiathèque | `/admin/media-library/media`, `/admin/media-library/albums` |
| Chiffres clés | `/admin/indicators` |
| Formulaire | `/admin/forms/memberships` (+ `/:id/step`, `/:id/decision`, `/:id/attachments/:pieceId`), `/admin/forms/partnerships`, `/admin/forms/registrations`, `/admin/forms/counters` |
| Référentiels | `/admin/references` (+ `/:id/deactivate`, `/:id/reactivate`), `/admin/domains` |
| Utilisateurs | `/admin/users` (+ `/roles`, `/:id/resend-invitation`) |
| Journal | `/admin/activity-log` (+ `/filters`, `/export`) |
| Paramètres | `/admin/settings` (+ `PUT /admin/settings/:key`) |
| Fichiers | `POST /admin/uploads?prive=true` |
