FROM node:20-alpine AS build
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@latest --activate
COPY pnpm-lock.yaml package.json pnpm-workspace.yaml tsconfig.base.json ./
COPY uniconnect_g3/package.json ./uniconnect_g3/
COPY packages/shared/package.json ./packages/shared/
COPY packages/api-types/package.json ./packages/api-types/
RUN pnpm install --frozen-lockfile
COPY uniconnect_g3/ ./uniconnect_g3/
COPY packages/shared/ ./packages/shared/
COPY packages/api-types/ ./packages/api-types/
RUN cd packages/api-types && pnpm build
RUN cd packages/shared && pnpm build
RUN cd uniconnect_g3 && npx expo export -p web

FROM nginx:alpine
COPY --from=build /app/uniconnect_g3/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
