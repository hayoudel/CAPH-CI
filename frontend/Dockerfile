# Build frontend avec Vite
FROM node:22-bookworm-slim AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG VITE_FRONT_ACCUEIL
ARG VITE_FRONT_MEMBRES
ARG VITE_API_URL

ENV VITE_FRONT_ACCUEIL=${VITE_FRONT_ACCUEIL}
ENV VITE_FRONT_MEMBRES=${VITE_FRONT_MEMBRES}
ENV VITE_API_URL=${VITE_API_URL}

RUN npm run build

# Serveur nginx
FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80