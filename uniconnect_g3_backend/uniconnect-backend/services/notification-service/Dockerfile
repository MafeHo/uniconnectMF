# Build stage
FROM node:20-alpine AS builder
WORKDIR /app
RUN npm install -g pnpm@8.15.9

# Copy entire monorepo (respecting .dockerignore)
COPY . .

# Install all dependencies (creates workspace symlinks)
RUN pnpm install

# Build shared packages (clean tsbuildinfo to avoid stale incremental cache)
RUN cd packages/api-types && rm -f tsconfig.tsbuildinfo && npx tsc --ignoreDeprecations 6.0
RUN cd packages/shared && rm -f tsconfig.tsbuildinfo && npx tsc --ignoreDeprecations 6.0
RUN cd packages/database && rm -f tsconfig.tsbuildinfo && npx tsc --ignoreDeprecations 6.0

# Build service
RUN cd uniconnect_g3_backend/uniconnect-backend/services/notification-service && pnpm run build

# Production stage
FROM node:20-alpine
WORKDIR /app
RUN npm install -g pnpm@8.15.9

# Copy entire monorepo (respecting .dockerignore)
COPY . .

# Install production dependencies (workspace symlinks resolve correctly)
RUN pnpm install --prod

# Copy built artifacts from builder (overwrite source with compiled dist)
COPY --from=builder /app/packages/api-types/dist ./packages/api-types/dist
COPY --from=builder /app/packages/database/dist ./packages/database/dist
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder /app/uniconnect_g3_backend/uniconnect-backend/services/notification-service/dist ./uniconnect_g3_backend/uniconnect-backend/services/notification-service/dist

WORKDIR /app/uniconnect_g3_backend/uniconnect-backend/services/notification-service
EXPOSE 3006
CMD ["node", "dist/index.js"]
