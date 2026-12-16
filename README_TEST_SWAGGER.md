# CAPH-CI — Guide de test manuel via Swagger

Swagger actuel : **http://localhost:4000/api/docs**  
JSON brut : **http://localhost:4000/api/docs-json**  

> Ne pas utiliser l’ancien `http://localhost:3000/api/v1/docs` du `README.md` historique : la version en cours est `/api` sur le port `4000`.

---

## 0. Mise en place (une seule fois)

Si les conteneurs ne sont pas déjà lancés :

```powershell
docker compose up -d --build backend backoffice
docker compose ps
```

Attends que `caphci-backend-1` soit **healthy**, puis ouvre :

👉 **http://localhost:4000/api/docs**

Tout se fait ensuite avec le bouton **Try it out** de Swagger UI. Pas besoin de Postman.

---

## 1. Comptes de démonstration

Les données de démo ont été chargées (`SEED_DEMO=true`). Mot de passe commun : **`Demo2026!x`**.

| Usage | Email | Remarque |
|---|---|---|
| **Back-office (recommandé)** | `shadracdev+direction@gmail.com` | Rôle `DIRECTION` : lecture + écriture sur tous les modules admin. Connexion directe, sans code email. |
| Espace membres | `president@alnv.test` | À utiliser avec `?espace=membres`. |
| Admin général | valeur de `ADMIN_EMAIL` dans `backend/.env` | Connexion en **2 étapes** : code à 6 chiffres envoyé à l’adresse configurée dans `SMTP_HOST` (ici `smtp.gmail.com`). |

💡 Si tu régénères les données de démo, l’email personnel est calculé depuis `SMTP_USER` (ou `DEMO_EMAIL`) avec l’alias `+direction` :  
`<base>+direction@<domaine>`.

---

## 2. Se connecter dans Swagger

### Cas A : direction / back-office (le plus simple)

1. Dans Swagger, ouvre **Authentification → POST /api/auth/login**.
2. **Try it out**.
3. Body :
```json
{
  "email": "shadracdev+direction@gmail.com",
  "motDePasse": "Demo2026!x"
}
```
4. **Execute**.
5. Tu dois obtenir :
```json
{
  "etape": "CONNECTE",
  "accessToken": "...",
  "refreshToken": "..."
}
```
6. Copie la valeur de `accessToken`.
7. Clique sur **Authorize** en haut à droite.
8. Dans le champ **bearer**, colle le token (**sans** `Bearer ` devant ; Swagger l’ajoute). Laisse **refresh** vide.
9. Valide.

✅ Tu peux maintenant tester toutes les routes `Admin · ...`.

### Cas B : admin général (2FA)

1. `POST /api/auth/login` avec l’email `ADMIN_EMAIL` et son mot de passe.
2. Réponse :
```json
{
  "etape": "CODE_REQUIS",
  "challengeId": "..."
}
```
3. Va lire le code à 6 chiffres dans la boîte Gmail configurée dans `backend/.env`.
4. `POST /api/auth/verify-code` :
```json
{
  "challengeId": "<copié>",
  "code": "123456"
}
```
5. Copie `accessToken` puis **Authorize** comme ci-dessus.

### Cas C : espace membres

1. `POST /api/auth/login?espace=membres` avec :
```json
{
  "email": "president@alnv.test",
  "motDePasse": "Demo2026!x"
}
```
2. Même principe : copie `accessToken`, **Authorize**.

> Le token dure 15 min. Si tu vois un **401**, refais un login et recollee le token.

---

## 3. Tests publics (aucune authentification)

Ces routes sont dans les tags **Public · ...**. Même avec le token d’un autre test, elles restent publiques.

### 3.1 Projets

**GET `/api/public/projects?limit=5`**

Attendu :
```json
{
  "items": [ ... ],
  "meta": { "total": 6, "page": 1, "limit": 5, "totalPages": 2 }
}
```
✅ À vérifier : présence de `items` **et** `meta`.

---

### 3.2 Événements — le point clé `periode=toutes`

1. **GET `/api/public/events`** → note le nombre renvoyé (8 dans les données de démo).
2. **GET `/api/public/events?periode=toutes`** → note le nombre renvoyé (10 dans les données de démo).

✅ Attendu :
- `periode=toutes` renvoie **plus** d’événements que la vue par défaut.
- Aucun filtre de dates (les événements passés sont inclus).
- Chaque objet contient le champ **`imageUrl`** (même s’il vaut `null`).

⚠️ Le paramètre n’accepte que la valeur `toutes`. `periode=avenir` est refusé par la validation.

---

### 3.3 Opportunités

**GET `/api/public/opportunities?echeance=toutes&limit=5`**

Attendu :
```json
{
  "items": [ ... ],
  "meta": { "total": 7, ... }
}
```
✅ À vérifier : `echeance=toutes` est accepté sans erreur 400.

---

### 3.4 Partenaires

**GET `/api/public/partners`**

✅ À vérifier : chaque partenaire contient bien **`description`** (le champ ajouté).

---

### 3.5 Demande de partenariat

**POST `/api/public/partnership-requests`**

Body valide :
```json
{
  "organisation": "Entreprise Test Swagger",
  "typeOrganisation": "Entreprise privée",
  "responsable": "Koffi Test",
  "fonction": "Directeur",
  "telephone": "0700000000",
  "email": "test.swagger@example.com",
  "siteWeb": "https://example.com",
  "domainePartenariat": "Emploi inclusif",
  "typeCollaboration": "Mécénat",
  "message": "Test manuel depuis Swagger."
}
```
✅ Attendu : **201** avec :
```json
{
  "reference": "PAR-2026-00006",
  "message": "Votre demande de partenariat a bien été envoyée. ...",
  "createdAt": "..."
}
```

Test négatif : supprime `typeOrganisation` du body puis **Execute**.  
✅ Attendu : **400** avec un message sur « Indiquez le type d'organisation. ».

Test négatif 2 : mets `"siteWeb": "example.com"` (sans `https://`).  
✅ Attendu : **400** (validation `IsUrl` avec protocole obligatoire).

---

## 4. Tests back-office (avec le token `direction`)

### 4.1 Vérifier la demande de partenariat créée

**GET `/api/admin/forms/partnerships`**

✅ Cherche la référence `PAR-...` créée à l’étape 3.5. Vérifie que `typeOrganisation` et `siteWeb` sont bien enregistrés.

---

### 4.2 Créer un événement avec une image

**POST `/api/admin/events`**

Body :
```json
{
  "titre": "Événement test Swagger image",
  "typeId": 60,
  "dateDebut": "2026-12-20T09:00:00.000Z",
  "dateFin": "2026-12-20T17:00:00.000Z",
  "journeeEntiere": false,
  "lieu": "Abidjan",
  "description": "Vérification du champ image.",
  "imageUrl": "/uploads/demo-logo-0.png"
}
```

💡 `typeId` vient de **GET `/api/public/references` → `TYPE_EVENEMENT`** (60 = Réunion, 61 = Formation, etc.).  
💡 Si `demo-logo-0.png` n’existe pas, tu peux mettre n’importe quelle chaîne courte : le backend stocke `imageUrl` sans validation d’URL.

✅ Attendu : **201**. Un événement créé via l’admin est directement `PUBLIEE` + `VALIDEE`.

Ensuite :
1. **GET `/api/admin/events/{id}`** → `imageUrl` est bien renvoyé.
2. **GET `/api/public/events?periode=toutes`** → l’événement apparaît avec son `imageUrl`.

---

### 4.3 Uploader une vraie image (optionnel)

**POST `/api/admin/uploads`** (multipart/form-data).

⚠️ Piège : Swagger affiche le champ `file`, mais le backend lit le champ **`fichier`**. Si l’upload échoue « Aucun fichier reçu », utilise directement :

```powershell
curl.exe -X POST "http://localhost:4000/api/admin/uploads" `
  -H "Authorization: Bearer <TON_TOKEN>" `
  -F "fichier=@C:\chemin\vers\image.png"
```

✅ Réponse attendue :
```json
{
  "url": "/uploads/<nom>.png",
  "nomFichier": "image.png",
  "mimeType": "image/png",
  "taille": 12345
}
```
Recolie cette `url` dans `imageUrl` de l’étape 4.2.

---

## 5. Tests espace membres / notifications

Avec le token de `president@alnv.test` (login `?espace=membres`) :

1. **GET `/api/member/communications/unread-count`** → nombre de notifications non lues.
2. **GET `/api/member/communications`** → liste, avec des `id`.
3. **POST `/api/member/communications/{id}/read`** → marque une communication comme lue.
4. Rejoue l’étape 1 → le compte doit baisser.

📌 Le bouton **« Tout marquer comme lu »** du front appelle ces endpoints un par un. Il n’existe **pas** de route bulk côté Swagger.

---

## 6. Emails

Les emails partent selon `backend/.env` : ici `SMTP_HOST=smtp.gmail.com`, donc **pas de Mailpit** dans `docker-compose.yml`.

- Le code 2FA de l’admin général arrive dans la Gmail configurée.
- Les alertes de demande de partenariat partent aussi selon la configuration SMTP / routage enregistré en base.

---

## 7. Erreurs fréquentes

| Symptôme | Cause probable | Solution |
|---|---|---|
| `401 Unauthorized` | Token expiré (15 min) | Refais **POST /api/auth/login** puis **Authorize** |
| `403 Forbidden` | Mauvais rôle | Admin → compte `direction` ; membre → `president@alnv.test` avec `?espace=membres` |
| `400` sur `periode` | Valeur autre que `toutes` | Utiliser exactement `periode=toutes` |
| `Aucun fichier reçu` sur upload | Champ multipart nommé `file` au lieu de `fichier` | Utiliser le `curl.exe` de l’étape 4.3 |
| `E-mail ou mot de passe incorrect` pour direction | L’email est dérivé de `SMTP_USER` | Utiliser `<base>+direction@<domaine>` (ici `shadracdev+direction@gmail.com`) |
| Swagger ne s’ouvre pas | Backend pas démarré | `docker compose up -d --build backend` puis attendre `healthy` |

---

## 8. Résumé express à cocher

- [ ] `GET /api/public/projects?limit=5` → `items` + `meta`
- [ ] `GET /api/public/events` → 8
- [ ] `GET /api/public/events?periode=toutes` → 10 + `imageUrl`
- [ ] `GET /api/public/opportunities?echeance=toutes&limit=5` → `items` + `meta`
- [ ] `GET /api/public/partners` → `description`
- [ ] `POST /api/public/partnership-requests` valide → 201 + référence
- [ ] `POST /api/public/partnership-requests` sans `typeOrganisation` → 400
- [ ] `POST /api/admin/events` avec `imageUrl` → visible côté public
- [ ] `GET /api/admin/forms/partnerships` → nouveaux champs visibles
- [ ] `GET /api/member/communications/unread-count` → compte décroît après lecture

Si tous les cases sont cochées, tu as reproduit exactement les vérifications faites avant la note de reprise.
