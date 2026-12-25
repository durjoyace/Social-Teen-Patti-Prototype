FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends postgresql openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci --include=dev --no-audit --no-fund
COPY server/prisma ./prisma
RUN npm run db:generate
COPY server/src ./src
COPY server/scripts/load.mjs ./scripts/load.mjs
COPY packages/shared/src/rules /app/packages/shared/src/rules
COPY packages/shared/package.json /app/packages/shared/package.json
COPY server/benchmark/run.sh ./
USER node
CMD ["sh", "run.sh"]
