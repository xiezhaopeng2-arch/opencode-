---
doc_type: explore
type: question
title: 广西规划馆文创商城系统端口配置分析
status: active
tags: [port, configuration, conflict, optimization, docker, nginx, development, production]
created_at: 2026-04-22
confidence: high
---

## 速答

**核心发现**：系统端口配置存在**3个主要问题**需要解决：

1. **端口冲突**：CMS开发服务器使用3000端口，与后端服务默认端口3000冲突
2. **代理配置不匹配**：CMS代理配置指向3001端口，但后端服务默认运行在3000端口
3. **开发环境端口不统一**：前端服务（uni-app）端口未显式配置，可能与CMS或后端冲突

**当前端口分配**：
- **数据库/缓存**：MySQL 3306，Redis 6379（稳定，无冲突）
- **后端服务**：默认3000（.env, config/index.ts:30）
- **前端服务**：uni-app开发服务器默认8080（未显式配置）
- **CMS服务**：开发服务器3000，代理后端3001（vite.config.ts:30,34）
- **Nginx**：生产环境80/443，静态配置8080

**优化建议**：
1. **统一开发环境端口**：建议后端3000，前端8080，CMS 5173（Vite默认）
2. **修正CMS代理配置**：将代理目标从3001改为3000
3. **显式配置前端端口**：在uni-app配置中明确指定端口
4. **文档化端口分配**：创建端口分配表供团队参考

## 关键证据

### 1. 后端服务端口配置
- **文件**：`creative-mall-server/.env:20`
- **证据**：`PORT="3000"`
- **支撑结论**：后端服务默认使用3000端口

- **文件**：`creative-mall-server/src/config/index.ts:30`
- **证据**：`port: parseInt(process.env.PORT || '3000')`
- **支撑结论**：从环境变量读取端口，默认3000

- **文件**：`creative-mall-server/src/app.ts:43`
- **证据**：`const PORT = config.port || 3000;`
- **支撑结论**：应用启动时使用配置的端口

### 2. CMS服务端口配置
- **文件**：`creative-mall-cms/vite.config.ts:30`
- **证据**：`port: 3000,`
- **支撑结论**：CMS开发服务器使用3000端口，与后端冲突

- **文件**：`creative-mall-cms/vite.config.ts:34`
- **证据**：`target: 'http://localhost:3001',`
- **支撑结论**：CMS代理配置指向3001端口，但后端默认运行在3000端口

### 3. 前端服务端口配置
- **文件**：`creative-mall/vite.config.ts`
- **证据**：未找到端口配置
- **支撑结论**：uni-app开发服务器端口未显式配置，使用默认值（通常8080）

- **文件**：`creative-mall/package.json:6`
- **证据**：`"dev:h5": "uni",`
- **支撑结论**：开发脚本未指定端口参数

### 4. Docker生产环境端口配置
- **文件**：`docker-compose.prod.yml:34`
- **证据**：`- "3000:3000"`
- **支撑结论**：生产环境后端服务映射3000端口

- **文件**：`docker-compose.prod.yml:53`
- **证据**：`- "8080:8080"`
- **支撑结论**：生产环境前端服务映射8080端口

- **文件**：`docker-compose.prod.yml:62-63`
- **证据**：`- "80:80"` 和 `- "443:443"`
- **支撑结论**：Nginx监听80和443端口

### 5. Nginx配置端口
- **文件**：`deploy/nginx.conf:24`
- **证据**：`server 127.0.0.1:3000;`
- **支撑结论**：Nginx代理后端到3000端口

- **文件**：`deploy/nginx.conf:29`
- **证据**：`server 127.0.0.1:8080;`
- **支撑结论**：Nginx代理前端到8080端口

- **文件**：`deploy/nginx.static.conf:2`
- **证据**：`listen 8080;`
- **支撑结论**：静态Nginx配置监听8080端口

### 6. 数据库和缓存端口
- **文件**：`docker-compose.yml:13`
- **证据**：`- "3306:3306"`
- **支撑结论**：MySQL使用标准3306端口

- **文件**：`docker-compose.yml:27`
- **证据**：`- "6379:6379"`
- **支撑结论**：Redis使用标准6379端口

- **文件**：`.env:10`
- **证据**：`REDIS_PORT="6379"`
- **支撑结论**：后端配置Redis端口为6379

## 端口冲突分析

### 冲突1：CMS与后端端口冲突
- **问题**：CMS开发服务器（3000）与后端服务（3000）端口冲突
- **影响**：无法同时运行CMS开发服务器和后端服务
- **证据**：`creative-mall-cms/vite.config.ts:30` vs `creative-mall-server/.env:20`

### 冲突2：CMS代理配置不匹配
- **问题**：CMS代理配置指向3001端口，但后端默认运行在3000端口
- **影响**：CMS无法正确访问后端API
- **证据**：`creative-mall-cms/vite.config.ts:34` vs `creative-mall-server/.env:20`

### 潜在冲突：前端端口未配置
- **问题**：uni-app开发服务器端口未显式配置
- **影响**：可能与其他服务端口冲突
- **证据**：`creative-mall/vite.config.ts` 无端口配置

## 优化建议

### 1. 统一开发环境端口分配
建议采用以下端口分配：
- 后端服务：3000（保持默认）
- 前端服务：8080（显式配置）
- CMS服务：5173（Vite默认端口）
- MySQL：3306（标准端口）
- Redis：6379（标准端口）

### 2. 修正CMS代理配置
修改 `creative-mall-cms/vite.config.ts`：
```typescript
server: {
  port: 5173,  // 改为5173，避免冲突
  open: true,
  proxy: {
    '/api': {
      target: 'http://localhost:3000',  // 改为3000，匹配后端端口
      changeOrigin: true,
      rewrite: (path) => path.replace(/^\/api/, ''),
    },
  },
}
```

### 3. 显式配置前端端口
在 `creative-mall/vite.config.ts` 中添加端口配置：
```typescript
export default defineConfig({
  plugins: [uni()],
  server: {
    port: 8080,  // 显式指定端口
  },
  // ... 其他配置
})
```

### 4. 创建端口分配文档
建议在项目根目录创建 `PORTS.md` 文件，记录：
- 所有服务的端口分配
- 开发环境和生产环境的差异
- 端口冲突解决方法

### 5. 环境变量统一管理
考虑在根目录的 `.env` 文件中统一管理端口配置：
```env
# 服务端口
BACKEND_PORT=3000
FRONTEND_PORT=8080
CMS_PORT=5173

# 数据库端口
MYSQL_PORT=3306
REDIS_PORT=6379
```

## 实施优先级

### 高优先级（立即修复）
1. 修正CMS代理配置（3001 → 3000）
2. 修改CMS开发服务器端口（3000 → 5173）

### 中优先级（建议实施）
1. 显式配置前端服务端口
2. 创建端口分配文档

### 低优先级（可选优化）
1. 统一环境变量管理
2. 添加端口冲突检测脚本

---

**探索完成时间**：2026-04-22
**探索完成方式**：静态代码扫描（未运行时分析）
**探索触发原因**：用户要求检查系统端口冲突和优化点
**建议后续行动**：基于本探索结果，可触发 `easysdd-issue` 工作流修复端口冲突，或触发 `easysdd-decisions` 工作流记录端口分配规范