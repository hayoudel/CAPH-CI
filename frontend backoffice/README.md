# Back-office CAPH-CI (React + Vite + Tailwind)

Interface d'administration branchée sur l'API NestJS (`../backend`). Aucune donnée n'est stockée dans le navigateur, à part la préférence « menu réduit ».

## Démarrage

```bash
npm install
npm run dev        # http://localhost:5173 — /api et /uploads redirigés vers http://localhost:4000
```

Vérification : `npx tsc -b` puis `npm run build`.

## Connexion

1. E-mail + mot de passe.
2. Code à 6 chiffres reçu par e-mail (en développement sans SMTP : affiché dans la console de l'API).

Les comptes membres (OPH, adhérents) sont refusés ici : ils utilisent l'espace membres du site.

## Navigation

- **Tableau de bord** — chiffres calculés depuis les mêmes tables que les modules.
- **OPH** — cartes des OPH, soumissions par module, validation / refus (avec motif).
- **CAPH-CI** — Actualités, Projets & Programmes, Opportunités, Agenda, Délégations, Annuaire OPH (lecture seule), Partenaires, Documents & Ressources, Médiathèque, Chiffres clés & Impact.
- **Formulaire** — Adhésion, Partenariat, Inscription.
- **Utilisateurs & Rôles**, **Journal d'activité**, **Paramètres** (dont les référentiels).

Les menus affichés dépendent du rôle ; l'API applique les mêmes droits et reste seule juge.

## Logo

Déposer le logo officiel dans `public/assets/caph-ci-logo.png`. Sans ce fichier, le nom « CAPH-CI » s'affiche à la place.
