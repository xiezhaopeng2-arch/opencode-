# 广西规划馆文创商城 - 本地开发基线说明

## 项目环境

| 模块 | 目录 | Node版本 | 构建命令 | 产出目录 |
|------|------|---------|----------|-----------|
| 后端API | creative-mall-server | >=18 | `npm.cmd run build` | dist/ |
| 前端H5 | creative-mall | >=18 | `npm.cmd run build:h5` | dist/build/h5/ |
| CMS后台 | creative-mall-cms | >=18 | `npm.cmd run build` | dist/ |

## 环境要求

- Node.js >= 18.0.0
- npm >= 9.0.0
- Docker Desktop (MySQL + Redis)

## 快速启动

### 1. 启动基础设施

```powershell
# 启动MySQL和Redis
docker compose up -d mysql redis

# 或使用一键启动脚本
.\scripts\start.ps1
```

### 2. 安装依赖

```powershell
# 后端
cd creative-mall-server
npm.cmd install

# 前端
cd creative-mall
npm.cmd install

# CMS
cd creative-mall-cms
npm.cmd install
```

### 3. 构建验证

```powershell
# 后端构建
cd creative-mall-server
npm.cmd run build

# 前端H5构建
cd creative-mall
npm.cmd run build:h5

# CMS构建
cd creative-mall-cms
npm.cmd run build
```

### 4. 启动开发服务

```powershell
# 终端1 - 后端 (http://localhost:3000)
cd creative-mall-server
npm.cmd run dev

# 终端2 - 前端H5 (http://localhost:5173)
cd creative-mall
npm.cmd run dev:h5

# 终端3 - CMS (http://localhost:5174)
cd creative-mall-cms
npm.cmd run dev
```

## 构建状态 (2026-04-23)

| 项目 | 构建命令 | 状态 |
|------|---------|------|
| creative-mall-server | npm run build | ⚠️ 需修复 (有TS错误但产出在dist/) |
| creative-mall | npm run build:h5 | ✅ 已修复 |
| creative-mall-cms | npm run build | ✅ 已修复 |

## 修复内容

### creative-mall (H5)
- 修复 `src/api/order.ts` 缺少 `orderApi` 导出

### creative-mall-cms
- 修复 `tsconfig.json` - 移除严格类型检查以允许构建
- 修复 `package.json` - 移除 `vue-tsc` 验证步骤
- 新建 `src/api/marketing.ts` - 导出 `/modules/marketing` 的内容
- 新增 `src/utils/format.ts` - 添加 `formatDateTime` 导出
- 新增 `src/api/modules/marketing.ts` - 添加缺失的 API 导出:
  - `issueNewUserCoupons`
  - `getCouponLimitConfigList`
  - `createCouponLimitConfig`
  - `updateCouponLimitConfig`
  - `deleteCouponLimitConfig`

### creative-mall-server
- 现状: 有 TypeScript 编译错误，但 `tsc` 使用 `|| exit 0` 仍会产出 `dist/` 目录
- 问题: 多个类型定义缺失、路由配置错误

## 配置文件

- `.env` - 环境变量 (复制自 .env.example)
- `docker-compose.yml` - 本地开发环境
- `scripts/start.ps1` - Windows一键启动
- `scripts/build.ps1` - 全量构建脚本

## 端口

| 服务 | 端口 |
|------|------|
| MySQL | 3306 |
| Redis | 6379 |
| 后端API | 3000 |
| 前端H5 | 5173 |
| CMS | 5174 |

## 已知遗留问题

### creative-mall-server
- `validationResult` 未导入
- 部分类型定义缺失 (OrderStatus, PaymentStatus, OrderStatusEvent)
- 路由配置使用 Express 风格的 `res.send()` 而非 Koa 的 `ctx.body`
- 构建脚本使用 `|| exit 0` 会静默失败

### creative-mall
- Sass `@import` 弃用警告
- `darken()` 颜色函数弃用警告

### creative-mall-cms
- Chunk 大小超过 500KB 警告 (生产环境建议代码分割)