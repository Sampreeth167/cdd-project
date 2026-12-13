# ---------- Stage 1: verify ----------
# Installs dev tools, lints, validates content and runs unit tests.
# If anything fails, the image is NOT built.
FROM node:20-alpine AS verify
WORKDIR /app
COPY package*.json ./
RUN npm ci --ignore-scripts
COPY . .
RUN npm run lint && npm run validate-data && npm test

# ---------- Stage 2: serve ----------
# Tiny Nginx image that runs as a non-root user (port 8080).
FROM nginxinc/nginx-unprivileged:1.27-alpine
LABEL org.opencontainers.image.title="GitGuide" \
      org.opencontainers.image.description="Searchable Git cheat-sheet and command helper"
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=verify /app/src /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost:8080/healthz || exit 1
