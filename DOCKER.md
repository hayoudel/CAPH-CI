# Lancer CAPH-CI avec Docker

Une seule commande démarre toute l'application : base de données, API, espace OPH et back-office.

## Prérequis trr 
 
- **Docker Desktop** installé et démarré.
- Les dossiers de `front-office/CAPH-CI` : `backend` (API), `frontend` (espace OPH), `frontend backoffice` (back-office) et `docker-compose.yml`.
- Le fichier **`backend/.env`** (le même qu'en développement) : l'API y lit la configuration SMTP, les secrets et le compte administrateur. Les e-mails partent donc comme d'habitude. La base, les adresses et Swagger sont réglés par `docker-compose.yml`.
- Les ports **4000, 5173 et 5174** libres : arrêtez d'abord les serveurs `npm run dev` s'ils tournent.

## Démarrer

Depuis `front-office/CAPH-CI` :

```bash
docker compose up -d --build
```

La première fois, comptez quelques minutes (téléchargement des images et construction). Au démarrage, l'API applique les migrations, puis charge les données de base et les données de démonstration.

| Adresse | Contenu |
|---|---|
| http://localhost:5173 | Back-office |
| http://localhost:5174 | Espace OPH (espace membres, adhésion en ligne, suivi de dossier) |
| http://localhost:4000/api/docs | Swagger : toutes les routes de l'API, testables |

Suivre le démarrage : `docker compose logs -f backend` (attendre « API CAPH-CI démarrée »).

## Comptes pour tester

| Espace | E-mail | Mot de passe |
|---|---|---|
| Back-office (administrateur général) | `ADMIN_EMAIL` de `backend/.env` | `ADMIN_PASSWORD` de `backend/.env` |
| Back-office (autres rôles : direction, communication…) | alias `+direction`, `+communication`… de ton adresse `SMTP_USER` | `Demo2026!x` |
| Espace OPH (représentant habilité) | `president@alnv.test` | `Demo2026!x` |
| Espace OPH (secrétaire général / trésorier) | `secretaire@alnv.test`, `tresorier@alnv.test` | `Demo2026!x` |

## Commandes utiles

```bash
docker compose ps                      # état des services
docker compose logs -f backend         # journal de l'API
docker compose up -d --build backend   # reconstruire après une modification du backend
docker compose down                    # tout arrêter (les données sont conservées)
docker compose down -v                 # tout arrêter ET effacer la base et les fichiers (repart de zéro)
```

Sans données de démonstration (base avec seulement l'administrateur et les référentiels) :
```bash
docker compose down -v
SEED_DEMO=false docker compose up -d --build      # PowerShell : $env:SEED_DEMO="false"; docker compose up -d --build
```

## Bon à savoir

- Les données sont dans deux volumes Docker : `caphci_pgdata` (base) et `caphci_uploads` (images et fichiers envoyés). Ils survivent à `docker compose down`.
- Cette configuration est faite pour **tester en local** : les secrets ont des valeurs par défaut et les cookies ne demandent pas HTTPS. Ne l'exposez pas telle quelle sur Internet.
- La base Docker est neuve et séparée de ta base de développement : tes données locales ne sont pas touchées.
