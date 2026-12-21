# API CAPH-CI (NestJS + Prisma) — image utilisée par docker-compose.yml
FROM node:22-bookworm-slim

# OpenSSL : requis par les moteurs Prisma
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Adresse factice pour prisma generate pendant la construction
ENV DATABASE_URL=postgresql://build:build@localhost:5432/build

# Dépendances d'abord
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma

# Installation avec plusieurs tentatives en cas d'interruption réseau
RUN npm ci \
    --fetch-retries=5 \
    --fetch-retry-mintimeout=20000 \
    --fetch-retry-maxtimeout=120000 \
    --fetch-timeout=300000

# Copie du reste du projet
COPY . .

RUN npm run build \
    && npx prisma version \
    && sed -i 's/\r$//' docker-entrypoint.sh && chmod +x docker-entrypoint.sh \
    && mkdir -p uploads/public uploads/prive

EXPOSE 4000

ENTRYPOINT ["./docker-entrypoint.sh"]
