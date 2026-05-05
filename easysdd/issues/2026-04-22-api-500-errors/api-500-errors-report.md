---
doc_type: issue-report
date: 2026-04-22
slug: api-500-errors
status: open
severity: high
tags: [500, api, backend, dashboard, settings]
---

# API 500 内部服务器错误报告

## 问题描述

浏览器控制台报错：`Failed to load resource: the server responded with a status of 500 (Internal Server Error)`

多个 API 端点返回 500 状态码，导致前端数据加载失败。

## 错误日志

### 错误 1: Dashboard 数据加载失败

```
Failed to load resource: the server responded with a status of 500 (Internal Server Error)
:5173/api/api/stats/dashboard:1 
index.vue:177 加载Dashboard数据失败: AxiosError: Request failed with status code 500
    at settle (settle.js:20:7)
    at XMLHttpRequest.onloadend (xhr.js:62:9)
    at Axios.request (Axios.js:46:41)
    at async loadDashboardData (index.vue:160:22)
```

**API 端点**: `/api/api/stats/dashboard`
**前端文件**: `index.vue:177`

### 错误 2: 设置数据加载失败

```
all:1 Failed to load resource: the server responded with a status of 500 (Internal Server Error)
settings.vue:131 加载设置失败: AxiosError: Request failed with status code 500
    at settle (settle.js:20:7)
    at XMLHttpRequest.onloadend (xhr.js:62:9)
    at Axios.request (Axios.js:46:41)
    at async loadSettings (settings.vue:107:22)
```

**API 端点**: `/api/all` (可能)
**前端文件**: `settings.vue:131`

## 复现步骤

1. 启动项目
2. 访问 Dashboard 页面
3. 访问 Settings 页面
4. 浏览器控制台出现 500 错误

## 影响范围

- Dashboard 统计数据无法显示
- 设置页面数据无法加载
- 核心功能受影响

## 需要排查的模块

1. **creative-mall-server (后端)**
   - `/api/stats/dashboard` 端点实现
   - `/api/all` 或相关设置端点
   - 数据库连接
   - 错误日志

2. **creative-mall-cms (管理后台)**
   - `index.vue` - Dashboard 页面
   - `settings.vue` - 设置页面
   - API 调用配置

## 期望行为

所有 API 端点正常返回数据，不出现 500 错误。
