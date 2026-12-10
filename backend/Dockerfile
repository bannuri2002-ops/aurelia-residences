# Alternative to Vercel: run the API as a long-lived Bun server (Render, Railway, Fly.io).
FROM oven/bun:1-alpine
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --production --frozen-lockfile
COPY src ./src
ENV NODE_ENV=production
EXPOSE 4000
CMD ["bun", "src/index.ts"]
