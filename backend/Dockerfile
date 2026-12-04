FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production TZ=America/Maceio
RUN apk add --no-cache tzdata
COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src
USER node
EXPOSE 3000
CMD ["node", "src/server.js"]
