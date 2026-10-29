# collab-server 镜像
FROM node:22-alpine
WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev

COPY index.cjs ./

EXPOSE 1234
CMD ["node", "index.cjs"]
