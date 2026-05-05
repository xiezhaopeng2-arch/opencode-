---
doc_type: issue-analysis
date: 2026-04-22
slug: api-500-errors
status: open
severity: high
tags: [500, api, backend, database, prisma, configuration, mysql]
updated: 2026-04-22
---

# API 500 内部服务器错误 - 根因分析

## 问题定位

通过检查后端代码和配置文件，发现 **500 错误有两个根本原因**：

1. **数据库连接配置不一致**（已修复）
2. **MySQL 数据库服务未运行**（需要启动）

## 根因分析

### 1. 数据库连接 URL 不一致（已修复）

**问题文件**: `creative-mall-server/prisma/prisma.config.ts`

```typescript
// 错误配置 - 硬编码的密码
url: "mysql://root:password@localhost:3306/creative_mall"
```

**正确配置**: `creative-mall-server/.env`

```
DATABASE_URL="mysql://root:root123456@localhost:3306/creative_mall"
```

**修复状态**: ✅ 已修复 - 修改 `prisma.config.ts` 使用环境变量

### 2. MySQL 数据库服务未运行（主要原因）

**错误信息**:
```
Error: P1001
Can't reach database server at `localhost:3306`
Please make sure your database server is running at `localhost:3306`.
```

**影响**:
- MySQL 服务未启动，导致所有数据库连接失败
- 所有需要数据库查询的 API 端点都会返回 500 错误
- 即使配置正确，数据库服务不运行也无法连接

### 3. Prisma 客户端实例化问题（已修复）

**问题**: 24 个文件各自创建 `new PrismaClient()` 实例

**修复状态**: ✅ 已修复 - 创建单例模式 `src/utils/prisma.ts`，所有服务统一使用

## 受影响的 API 端点

所有需要数据库查询的 API 端点：

| API 端点 | 控制器 | 服务 | 错误原因 |
|---------|--------|------|---------|
| `GET /api/stats/dashboard` | `statController.getDashboardOverview` | `statService.getDashboardOverview` | 数据库未运行 |
| `GET /api/settings/all` | `settingController.getAll` | `settingService.getAll` | 数据库未运行 |
| 所有其他 API | - | - | 数据库未运行 |

## 修复方案

### 步骤 1：启动 MySQL 数据库服务

**Windows 系统**:
```bash
# 方法 1: 使用服务管理器
services.msc → 找到 MySQL → 启动

# 方法 2: 使用命令行（需要管理员权限）
net start MySQL

# 方法 3: 使用 XAMPP/WAMP 等集成环境
启动 MySQL 服务
```

**验证数据库连接**:
```bash
cd creative-mall-server
npx prisma db pull
```

### 步骤 2：重启后端服务

```bash
# 杀掉占用端口的进程
netstat -ano | findstr :3000
taskkill /F /PID <进程ID>

# 重新启动
npm run dev
```

### 步骤 3：验证 API 端点

访问以下端点验证修复：
- `http://localhost:3000/api/stats/dashboard`
- `http://localhost:3000/api/settings/all`

## 已完成的代码修复

| 修复内容 | 文件 | 状态 |
|---------|------|------|
| 数据库配置使用环境变量 | `prisma/prisma.config.ts` | ✅ 已修复 |
| Prisma 客户端单例 | `src/utils/prisma.ts` | ✅ 已创建 |
| 服务层统一使用单例 | 14 个 service 文件 | ✅ 已修复 |
| 控制器层统一使用单例 | 6 个 controller 文件 | ✅ 已修复 |

## 待用户操作

⚠️ **需要用户手动启动 MySQL 数据库服务**
