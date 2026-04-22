---
doc_type: issue-analysis
title: CMS登录鉴权失败根因分析
severity: high
status: confirmed
tags:
  - auth
  - login
  - cms
  - mock-token
  - admin-login
created: 2026-04-22
related_issue: 2026-04-22-login-auth-failure
---

# 根因分析：CMS登录鉴权失败

## 问题定位

通过代码审查，确认问题出在**前端 CMS 登录页使用模拟 token**，而非调用真实后端 API 获取有效 JWT。

## 根因

### 1. CMS 登录页使用模拟登录

`creative-mall-cms/src/views/login/index.vue` 第 96-103 行：

```typescript
// TODO: 调用实际登录 API
// const res = await userApi.login(loginForm)

// 模拟登录
await new Promise((resolve) => setTimeout(resolve, 1000))

// 设置 token (模拟)
userStore.setToken('mock-token-' + Date.now())
```

生成的 `'mock-token-' + Date.now()` 不是有效的 JWT，后端 `auth` 中间件调用 `jwt.verify()` 时必然失败，返回 401。

### 2. 后端缺少管理员登录接口

CMS 前端 `admin.ts` 定义的登录接口为 `POST /api/admin/login`，但后端**不存在该路由**：

- 后端只有 `POST /api/auth/wx-login`（微信小程序用户登录）
- 没有 `POST /api/admin/login`（CMS 管理员登录）

### 3. 鉴权链断裂

```
CMS 登录 → 生成假 token → 访问 /api/stats/dashboard → auth 中间件 jwt.verify(假token) → catch → 401
```

## 为什么之前没发现

- CMS 管理后台是新增模块，登录功能尚未对接真实后端
- `/api/stats/dashboard` 路由配置了 `router.use(auth)` 全量鉴权，无登录直接拦截

## 影响范围

- CMS 管理后台所有需要鉴权的接口（stats、admin profile 等）
- 不影响小程序端用户登录（`/api/auth/wx-login` 独立工作）

## 修复方案

1. **后端新增** `/api/admin/login` 接口，验证管理员账号密码并签发 JWT
2. **CMS 前端** 登录页改为调用真实 `adminLogin` API，替换模拟逻辑
