---
doc_type: issue-report
title: 商城页面登录失败，返回401未授权错误
severity: high
status: fixed
tags:
  - auth
  - login
  - 401
  - jwt
  - middleware
created: 2026-04-22
---

# 问题报告：商城页面登录失败

## 问题描述
用户无法登录商城页面，服务器返回401未授权错误。从服务器日志可以看到多个 `/api/stats/dashboard` 请求返回401状态码。

## 复现步骤
1. 打开商城页面
2. 尝试登录（微信登录）
3. 登录后访问需要认证的页面（如仪表板）
4. 观察到401错误

## 期望行为
用户成功登录后，应该能够访问需要认证的页面，不会出现401错误。

## 实际行为
登录后访问需要认证的页面时，服务器返回401未授权错误。

## 服务器日志
```
[INFO] 17:14:26 ts-node-dev ver. 2.0.0 (using ts-node ver. 10.9.2, typescript ver. 5.9.3)
koa deprecated Support for generators will be removed in v3. See the documentation for examples of how to convert old middleware https://github.com/koajs/koa/blob/master/docs/migration.md src\app.ts:24:5
初始化定时任务...
定时任务初始化完成
Server running on port 3000
  <-- GET /api/stats/dashboard
  --> GET /api/stats/dashboard 401 22ms 52b
  <-- GET /api/stats/dashboard
  --> GET /api/stats/dashboard 401 5ms 52b
  <-- GET /api/stats/dashboard
  --> GET /api/stats/dashboard 401 3ms 52b
超时订单检查完成: 检查0个，取消0个，失败0个
  <-- GET /api/stats/dashboard
  --> GET /api/stats/dashboard 401 2ms 52b
```

## 相关代码
- 认证中间件：`src/middlewares/auth.ts`
- 登录路由：`src/routes/auth.ts`
- 登录控制器：`src/controllers/authController.ts`
- 登录服务：`src/services/authService.ts`

## 初步分析
从日志看，401错误来自认证中间件。可能的原因：
1. JWT token未正确传递
2. JWT token验证失败
3. 前端未正确存储或发送token
4. 后端JWT配置问题

## 影响范围
- 所有需要认证的功能都无法使用
- 用户无法登录、无法访问个人中心、无法下单等

## 优先级
高 - 核心功能完全不可用