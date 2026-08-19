# Multi-stage build: build the React frontend straight into backend/public,
# build the TypeScript backend, then ship a slim runtime image.
# node:22-alpine has official arm64 images too, in case this ever needs to
# run on a Pi rather than the storage server.

# ---- frontend build ----
FROM node:22-alpine AS frontend-build
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json* frontend/
RUN cd frontend && npm install
COPY frontend frontend
COPY backend/package.json backend/
# vite.config.ts outputs the build to ../backend/public - keep the sibling
# directory layout so that relative path resolves the same way it does locally.
RUN cd frontend && npm run build

# ---- backend build ----
FROM node:22-alpine AS backend-build
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json* ./
RUN npm install
COPY backend .
RUN npm run build

# ---- runtime ----
FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

COPY backend/package.json backend/package-lock.json* ./
RUN npm install --omit=dev && npm cache clean --force

COPY --from=backend-build /app/backend/dist ./dist
COPY --from=frontend-build /app/backend/public ./public

RUN addgroup -S nowshowing && adduser -S nowshowing -G nowshowing
USER nowshowing

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "dist/index.js"]
