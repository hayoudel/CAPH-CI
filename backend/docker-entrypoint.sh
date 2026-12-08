#!/bin/sh
# Démarrage du conteneur de l'API : base à jour, données de départ, puis lancement.
set -e

echo "▶ Application des migrations…"
npx prisma migrate deploy

echo "▶ Données de base (référentiels, paramètres, administrateur)…"
npx tsx prisma/seed.ts

if [ "$SEED_DEMO" = "true" ]; then
    echo "▶ Données de démonstration (OPH, comptes, contenus)…"
    npx tsx prisma/seed-demo.ts
fi

echo "▶ Démarrage de l'API"
exec node dist/main.js
