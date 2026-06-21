# Build stage
FROM node:20-alpine AS builder
WORKDIR /app
COPY server/package*.json server/
RUN cd server && npm ci --legacy-peer-deps
COPY server/ server/
COPY --chown=node:node server/keys/ keys/

# Runtime stage
FROM node:20-alpine
RUN apk add --no-cache chromium nss freetype freetype-dev harfbuzz ca-certificates ttf-freefont
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser
WORKDIR /app
COPY --from=builder /app/server/ server/
COPY --from=builder /app/server/node_modules/ server/node_modules/
EXPOSE 5000
CMD ["node", "server/index.js"]
