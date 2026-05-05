---
doc_type: issue-fix
title: CMS管理员登录真实闭环修复记录
severity: high
status: fixed
tags:
  - auth
  - login
  - cms
  - admin-login
  - token-persistence
  - user-info
created: 2026-04-24
related_issue: 2026-04-24-cms-admin-login-closure
---

# 修复记录：CMS管理员登录真实闭环

## 问题描述

CMS管理员登录功能存在闭环不完整的问题：
1. 登录后用户信息（userInfo）未持久化到 localStorage，刷新页面后丢失
2. 应用启动时未自动恢复 userInfo
3. 登录 API 响应处理中硬编码了 role 字段，未使用后端返回的真实角色

## 根因分析

1. **userStore.setUserInfo() 未持久化到 localStorage**：只更新了内存中的 userInfo，刷新后丢失
2. **userStore.initUserInfo() 未在 store 初始化时调用**：导致即使 localStorage 有数据也不会恢复
3. **login/index.vue 硬编码 role: 'admin'**：未使用后端返回的真实角色信息

## 修复方案

### 1. 修改 `creative-mall-cms/src/stores/user.ts`

- **setUserInfo()**：添加 `localStorage.setItem('userInfo', JSON.stringify(info))`
- **logout()**：添加 `localStorage.removeItem('userInfo')`
- **store 初始化**：在 defineStore 回调中自动调用 `initUserInfo()`

### 2. 修改 `creative-mall-cms/src/api/modules/admin.ts`

- **AdminLoginResponse 接口**：添加 `role: string` 字段，匹配后端返回结构

### 3. 修改 `creative-mall-cms/src/views/login/index.vue`

- **setUserInfo 调用**：将 `role: 'admin'` 改为 `role: res.admin.role`

## 验证结果

### 1. 登录 API 对接
```bash
POST /api/admin/login {"username":"admin","password":"admin123"}
→ {"code":0,"message":"登录成功","data":{"token":"eyJhbG...","admin":{"id":1,"username":"admin","nickname":"管理员","role":"superadmin"}}}
```

### 2. Token 保存与恢复
- 登录成功后 token 保存到 localStorage
- 刷新页面后 token 自动恢复
- userInfo 同步保存到 localStorage

### 3. 登录状态校验
- 路由守卫检查 isLoggedIn，未登录跳转登录页
- 已登录访问登录页跳转首页
- 后端返回 401 时自动清除登录状态并跳转

### 4. 退出登录
- 清除 token 和 userInfo（包括 localStorage）
- 跳转到登录页

## 修复文件清单

| 文件 | 修改类型 | 说明 |
|------|----------|------|
| `creative-mall-cms/src/stores/user.ts` | 修改 | 添加 userInfo 持久化、自动初始化 |
| `creative-mall-cms/src/api/modules/admin.ts` | 修改 | 补充 role 字段到接口定义 |
| `creative-mall-cms/src/views/login/index.vue` | 修改 | 使用后端返回的真实 role |

## 测试步骤

1. 打开 CMS 登录页 `/login`
2. 输入管理员账号：`admin` / `admin123`
3. 点击登录，确认跳转到后台首页 `/dashboard`
4. 刷新页面，确认登录状态保持（右上角显示管理员信息）
5. 退出登录，确认跳转到登录页
6. 再次访问需要认证的页面，确认跳转到登录页

## 遗留问题

- 管理员账号目前硬编码在数据库（admin 表），后续需接入用户管理界面
- token 过期时间由后端配置（7天），前端未主动检查过期时间（依赖后端 401 响应）

## 相关文档

- [easysdd-issue 工作流](../.opencode/skills/easysdd-issue/SKILL.md)
- [CMS登录鉴权失败修复记录](../easysdd/issues/2026-04-22-login-auth-failure/login-auth-failure-fix-note.md)