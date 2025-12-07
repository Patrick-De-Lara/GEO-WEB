FROM node:20-alpine AS development-dependencies-env
COPY package.json package-lock.json /app/
WORKDIR /app
RUN npm ci

FROM node:20-alpine AS production-dependencies-env
COPY package.json package-lock.json /app/
WORKDIR /app
RUN npm ci --omit=dev

FROM node:20-alpine AS build-env
COPY . /app/
COPY --from=development-dependencies-env /app/node_modules /app/node_modules
WORKDIR /app
RUN npm run build

FROM node:20-alpine
# Add non-root user for security
RUN addgroup -g 1001 -S nodejs && adduser -S nodejs -u 1001

COPY --chown=nodejs:nodejs package.json package-lock.json /app/
COPY --chown=nodejs:nodejs --from=production-dependencies-env /app/node_modules /app/node_modules
COPY --chown=nodejs:nodejs --from=build-env /app/build /app/build

WORKDIR /app
USER nodejs

EXPOSE 3000

CMD ["npm", "run", "start"]