# collab-server 镜像
FROM node:22-alpine
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY *.cjs ./

EXPOSE 1234
CMD ["node", "index.cjs"]
