# 端口分配文档

本文档记录广西规划馆文创商城系统所有服务的端口分配，确保开发环境和生产环境的端口配置一致且无冲突。

## 端口分配表

### 开发环境端口分配

| 服务 | 端口 | 配置文件 | 说明 |
|------|------|----------|------|
| **后端服务** | 3000 | `creative-mall-server/.env` | Koa/Express 后端服务 |
| **前端服务** | 8080 | `creative-mall/vite.config.ts` | uni-app H5 开发服务器 |
| **CMS服务** | 5173 | `creative-mall-cms/vite.config.ts` | Vue3 + Element Plus CMS |
| **MySQL** | 3306 | `docker-compose.yml` | MySQL 数据库 |
| **Redis** | 6379 | `docker-compose.yml` | Redis 缓存 |

### 生产环境端口分配

| 服务 | 端口 | 配置文件 | 说明 |
|------|------|----------|------|
| **后端服务** | 3000 | `docker-compose.prod.yml` | 容器内端口 |
| **前端服务** | 8080 | `docker-compose.prod.yml` | 容器内端口 |
| **Nginx** | 80, 443 | `docker-compose.prod.yml` | 反向代理和负载均衡 |
| **MySQL** | 3306 | `docker-compose.prod.yml` | 容器内端口 |
| **Redis** | 6379 | `docker-compose.prod.yml` | 容器内端口 |

## 端口冲突解决方案

### 开发环境同时运行所有服务

1. **启动数据库和缓存**：
   ```bash
   docker-compose up -d mysql redis
   ```

2. **启动后端服务**（端口3000）：
   ```bash
   cd creative-mall-server
   npm run dev
   ```

3. **启动前端服务**（端口8080）：
   ```bash
   cd creative-mall
   npm run dev:h5
   ```

4. **启动CMS服务**（端口5173）：
   ```bash
   cd creative-mall-cms
   npm run dev
   ```

### 端口冲突排查

如果遇到端口冲突，可以使用以下命令检查端口占用：

```bash
# Windows
netstat -ano | findstr :3000
netstat -ano | findstr :8080
netstat -ano | findstr :5173

# macOS/Linux
lsof -i :3000
lsof -i :8080
lsof -i :5173
```

### 修改端口配置

如需修改端口配置，请更新以下文件：

1. **后端端口**：修改 `creative-mall-server/.env` 中的 `PORT` 变量
2. **前端端口**：修改 `creative-mall/vite.config.ts` 中的 `server.port`
3. **CMS端口**：修改 `creative-mall-cms/vite.config.ts` 中的 `server.port`
4. **CMS代理目标**：修改 `creative-mall-cms/vite.config.ts` 中的 `proxy.target`

## API 代理配置

### CMS 代理配置

CMS 开发服务器配置了 API 代理，将 `/api` 请求转发到后端服务：

```typescript
// creative-mall-cms/vite.config.ts
server: {
  port: 5173,
  proxy: {
    '/api': {
      target: 'http://localhost:3000',  // 后端服务地址
      changeOrigin: true,
      rewrite: (path) => path.replace(/^\/api/, ''),
    },
  },
}
```

### 前端 API 配置

前端服务通过环境变量配置 API 基础地址：

```typescript
// creative-mall/src/api/request.ts
const BASE_URL = import.meta.env.VITE_API_BASE_URL || ''
```

开发环境可以在 `creative-mall/.env` 文件中配置：
```env
VITE_API_BASE_URL=http://localhost:3000
```

## 环境变量配置

### 后端环境变量

```env
# creative-mall-server/.env
PORT=3000
DATABASE_URL="mysql://root:root123456@localhost:3306/creative_mall"
REDIS_HOST="localhost"
REDIS_PORT=6379
```

### 前端环境变量

```env
# creative-mall/.env (如需要)
VITE_API_BASE_URL=http://localhost:3000
```

### CMS 环境变量

```env
# creative-mall-cms/.env
VITE_API_BASE_URL=/api
```

## Docker 配置

### 开发环境 Docker 配置

```yaml
# docker-compose.yml
services:
  mysql:
    ports:
      - "3306:3306"
  redis:
    ports:
      - "6379:6379"
```

### 生产环境 Docker 配置

```yaml
# docker-compose.prod.yml
services:
  backend:
    ports:
      - "3000:3000"
  web:
    ports:
      - "8080:8080"
  nginx:
    ports:
      - "80:80"
      - "443:443"
```

## 注意事项

1. **端口一致性**：确保开发环境和生产环境的端口配置一致
2. **文档更新**：修改端口配置后，及时更新本文档
3. **团队同步**：端口配置变更需要通知团队所有成员
4. **防火墙设置**：确保开发环境的端口没有被防火墙阻止
5. **端口冲突**：避免使用系统保留端口（0-1023）

## 更新记录

| 日期 | 修改内容 | 修改人 |
|------|----------|--------|
| 2026-04-22 | 初始版本，统一端口配置 | 系统 |

---

**文档维护者**：开发团队  
**最后更新**：2026-04-22  
**相关文档**：[探索文档](easysdd/compound/2026-04-22-explore-port-configuration-analysis.md)