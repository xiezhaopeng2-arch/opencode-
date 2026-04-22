---
doc_type: issue-fix
title: CMS登录鉴权失败修复记录
severity: high
status: fixed
tags:
  - auth
  - login
  - cms
  - admin-login
  - jwt
created: 2026-04-22
related_issue: 2026-04-22-login-auth-failure
---

# 修复记录：CMS登录鉴权失败

## 修复方案

后端新增管理员登录接口，CMS 前端改为调用真实 API。

## 修改文件

### 1. 后端新增 `creative-mall-server/src/controllers/adminController.ts`

- 硬编码管理员账号（生产环境应迁入数据库）
- `POST /api/admin/login` — 验证用户名密码，签发 JWT（payload 含 `adminId`、`username`、`role`）
- `GET /api/admin/profile` — 获取当前管理员信息（需鉴权）

### 2. 后端新增 `creative-mall-server/src/routes/admin.ts`

- 注册 `/api/admin/login`（无需鉴权）
- 注册 `/api/admin/profile`（需鉴权）

### 3. 后端修改 `creative-mall-server/src/routes/index.ts`

- 引入 `adminRoutes`
- 挂载 `router.use('/api/admin', adminRoutes.routes(), adminRoutes.allowedMethods())`

### 4. CMS 修改 `creative-mall-cms/src/views/login/index.vue`

- 导入 `adminLogin` API
- 删除模拟登录逻辑（`setTimeout` + `mock-token`）
- 改为调用 `const res = await adminLogin(loginForm)`，使用返回的真实 token

## 验证结果

```bash
# 1. 登录接口返回有效 JWT
POST /api/admin/login {"username":"admin","password":"admin123"}
→ {"code":0,"message":"登录成功","data":{"token":"eyJhbGci...","admin":{...}}}

# 2. 带 token 访问 dashboard 返回 200
GET /api/stats/dashboard (Authorization: Bearer <token>)
→ {"code":0,"message":"success","data":{"today":{...},...}}
```

## 默认账号

| 用户名 | 密码 | 角色 |
|--------|------|------|
| admin | admin123 | 超级管理员 |

> ⚠️ 生产环境必须将管理员账号迁入数据库，密码需 bcrypt 加密存储。

## 遗留问题

- 管理员账号目前硬编码在 `adminController.ts`，后续需接入数据库
- 密码未加密存储，生产环境需改为 bcrypt
