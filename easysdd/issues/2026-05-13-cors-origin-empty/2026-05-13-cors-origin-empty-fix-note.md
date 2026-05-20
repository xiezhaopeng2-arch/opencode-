---
doc_type: issue-fix
title: "CORS origin 返回空字符串导致预检请求失败"
date: 2026-05-13
issue_id: 2026-05-13-cors-origin-empty
severity: high
status: fixed
tags:
  - CORS
  - backend
  - security
component: creative-mall-server
---

# CORS origin 返回空字符串导致预检请求失败

## 问题现象

前端 `http://localhost:8080` 调用后端 `http://localhost:3000/api/auth/email-register` 时报错：

```
Access to XMLHttpRequest at 'http://localhost:3000/api/auth/email-register' from origin
'http://localhost:8080' has been blocked by CORS policy:
Response to preflight request doesn't pass access control check:
The 'Access-Control-Allow-Origin' header contains the invalid value ''.
```

## 根因分析

`creative-mall-server/src/app.ts:26-31` 中 CORS origin 校验函数逻辑错误：

```typescript
origin: (requestOrigin: string) => {
  if (!requestOrigin || allowedOrigins.includes(requestOrigin)) {
    return requestOrigin || '*';
  }
  return '';  // ← 问题：不在白名单时返回空字符串
},
```

当请求 origin (`http://localhost:8080`) 不在白名单时，函数返回空字符串 `''`，导致响应头 `Access-Control-Allow-Origin: ''` 成为无效值，浏览器直接拒绝。

此外，默认白名单 `allowedOrigins` 不包含 `localhost:8080`，只有 `localhost:5173` 和 `localhost:3000`。

## 修复内容

### 文件：`creative-mall-server/src/app.ts`

**修改1**：修复 origin 函数返回值逻辑（行 26-31）

```diff
  origin: (requestOrigin: string) => {
    if (!requestOrigin || allowedOrigins.includes(requestOrigin)) {
      return requestOrigin || '*';
    }
-   return '';
+   return null; // 不在白名单返回 null，拒绝跨域
  },
```

**修改2**：扩展默认 CORS 白名单（行 16）

```diff
- const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:3000')
+ const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:3000,http://localhost:8080')
```

## 修复验证

1. 重启后端服务 `npm run dev`
2. 重新发起注册请求
3. 预检请求应返回正确的 `Access-Control-Allow-Origin` 头

## 相关文档

- `ISSUES_LOG.md` — ISSUE-001 记录了此前 CORS 全开放的安全问题
- `PROJECT_ACCEPTANCE_REPORT.md` — S04 CORS 配置验收项
