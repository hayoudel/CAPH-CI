# API CAPH-CI (NestJS + Prisma) — image utilisée par docker-compose.yml
FROM node:22-bookworm-slim

# OpenSSL : requis par les moteurs Prisma
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
# Adresse factice pour « prisma generate » pendant la construction (la vraie est donnée par docker-compose)
ENV DATABASE_URL=postgresql://build:build@localhost:5432/build

# Dépendances d'abord (mises en cache tant que package*.json et le schéma ne changent pas)
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci

COPY . .
RUN npm run build \
    # Télécharge les moteurs Prisma maintenant, pour que « migrate deploy » marche sans attendre au démarrage
    && npx prisma version \
    # Fichier de démarrage : fins de ligne Unix même s'il a été enregistré sous Windows
    && sed -i 's/\r$//' docker-entrypoint.sh && chmod +x docker-entrypoint.sh \
    && mkdir -p uploads/public uploads/prive

EXPOSE 4000
ENTRYPOINT ["./docker-entrypoint.sh"]
