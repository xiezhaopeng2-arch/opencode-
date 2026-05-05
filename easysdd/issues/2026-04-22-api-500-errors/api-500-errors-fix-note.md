---
doc_type: issue-fix
date: 2026-04-22
slug: api-500-errors
status: fixed
severity: high
tags: [500, api, backend, database, prisma, configuration, mysql, docker, fixed]
---

# API 500 内部服务器错误 - 修复记录

## 问题摘要

多个 API 端点返回 500 Internal Server Error，导致前端 Dashboard 和 Settings 页面数据加载失败。

## 根本原因

1. **数据库连接配置不一致** - `prisma.config.ts` 硬编码了错误的密码
2. **MySQL Docker 容器未运行** - 数据库容器已停止
3. **Prisma 客户端重复实例化** - 24 个文件各自创建 PrismaClient 实例

## 修复内容

### 1. 数据库连接配置修复

**文件**: `creative-mall-server/prisma/prisma.config.ts`

**修改前**:
```typescript
import { defineConfig } from 'prisma/config';

export default defineConfig({
  datasources: {
    db: {
      url: "mysql://root:password@localhost:3306/creative_mall"
    }
  }
});
```

**修改后**:
```typescript
import { defineConfig } from 'prisma/config';
import dotenv from 'dotenv';

dotenv.config({ path: '../.env' });

export default defineConfig({
  datasources: {
    db: {
      url: process.env.DATABASE_URL || "mysql://root:root123456@localhost:3306/creative_mall"
    }
  }
});
```

### 2. Prisma 客户端单例模式

**新建文件**: `creative-mall-server/src/utils/prisma.ts`

```typescript
import { PrismaClient } from '@prisma/client';

declare global {
  var prisma: PrismaClient | undefined;
}

export const prisma = global.prisma || new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  global.prisma = prisma;
}
```

### 3. 服务层统一使用单例（20 个文件）

所有服务/控制器文件从：
```typescript
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
```

改为：
```typescript
import { prisma } from '../utils/prisma';
```

**修复的文件列表**:
- `src/services/statService.ts`
- `src/services/settingService.ts`
- `src/services/pointService.ts`
- `src/services/userService.ts`
- `src/services/orderService.ts`
- `src/services/autoStatusTransitionService.ts`
- `src/services/orderStatusHistoryService.ts`
- `src/services/stateMachine/orderStateMachineService.ts`
- `src/services/orderTimeoutService.ts`
- `src/services/paymentService.ts`
- `src/services/payService.ts`
- `src/services/couponLimitService.ts`
- `src/services/newUserCouponService.ts`
- `src/services/reviewService.ts`
- `src/services/searchHistoryService.ts`
- `src/services/productService.ts`
- `src/services/cartService.ts`
- `src/services/bannerService.ts`
- `src/services/authService.ts`
- `src/services/categoryService.ts`
- `src/controllers/couponController.ts`
- `src/controllers/marketing/couponTemplateController.ts`
- `src/controllers/marketing/pointsRuleController.ts`
- `src/controllers/marketing/userCouponController.ts`
- `src/controllers/marketing/marketingAnalyticsController.ts`
- `src/controllers/marketing/promotionController.ts`

### 4. Docker MySQL 容器启动

**命令**:
```bash
docker start creative_mall_mysql
```

**验证**:
```bash
docker ps --filter "name=mysql"
npx prisma db pull  # 成功连接
npx prisma generate  # 生成客户端
```

## 验证方式

### 1. 验证 Docker MySQL 容器运行中

```bash
docker ps --filter "name=mysql"
```

应该看到 `creative_mall_mysql` 状态为 `Up`

### 2. 验证数据库连接

```bash
cd creative-mall-server
npx prisma db pull
```

应该看到：`Introspected 34 models`

### 3. 验证后端服务运行

```bash
npm run dev
```

应该看到：`Server running on port 3000`

### 4. 测试 API 端点

在浏览器中访问：
- `http://localhost:3000/api/stats/dashboard`
- `http://localhost:3000/api/settings/all`

应该返回 JSON 数据，而不是 500 错误

### 5. 验证前端页面

1. 刷新 CMS 管理后台页面
2. 打开浏览器开发者工具 → Console
3. 应该没有 500 错误

## 注意事项

1. **Docker MySQL 容器必须先启动** - 每次重启电脑后需要手动启动
2. **代码修复已完成** - 所有 PrismaClient 使用已统一为单例模式
3. **配置已优化** - 数据库连接现在使用环境变量，支持多环境部署
4. **性能提升** - 单例模式避免了数据库连接池耗尽的风险

## 后续建议

1. 考虑添加 Docker Compose 配置，一键启动所有依赖服务
2. 考虑添加数据库连接健康检查端点
3. 考虑为统计 API 添加 Redis 缓存
4. 考虑使用专业日志库（如 winston）替代 console.log
