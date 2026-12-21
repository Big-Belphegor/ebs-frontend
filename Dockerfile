# 前端镜像：Node 阶段构建静态资源，nginx 阶段托管并反向代理 API
FROM node:20-alpine AS builder

WORKDIR /app

# 优先复制依赖清单，利用层缓存；lock 文件存在时用 npm ci 保证版本一致
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# 运行阶段只保留 nginx 与构建产物
FROM nginx:alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
