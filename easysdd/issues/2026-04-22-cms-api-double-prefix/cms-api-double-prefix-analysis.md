---
doc_type: issue-analysis
date: 2026-04-22
slug: cms-api-double-prefix
status: open
severity: high
tags: [404, api, frontend, cms, axios]
---

# CMS API 双重前缀问题 - 根因分析

## 根因定位
`creative-mall-cms/src/api/request.ts` 中 axios 实例配置：
```ts
baseURL: import.meta.env.VITE_API_BASE_URL || '/api'
```
`.env.development` 中 `VITE_API_BASE_URL=/api`。

而各 API 模块（如 `statistics.ts`, `product.ts` 等）中的请求路径均写死了 `/api/` 前缀：
```ts
export const getDashboardOverview = () => {
  return request.get<DashboardOverview>('/api/stats/dashboard') // ❌ 实际请求 /api/api/stats/dashboard
}
```

## 影响文件清单
经全局搜索，以下 8 个 API 模块文件均存在此问题：
1. `statistics.ts` (5处)
2. `marketing.ts` (18处)
3. `review.ts` (2处)
4. `settings.ts` (1处)
5. `admin.ts` (2处)
6. `user.ts` (1处)
7. `order.ts` (1处)
8. `product.ts` (2处)

## 修复方案
将所有 API 模块中的 `/api/` 前缀移除，改为相对路径（如 `/stats/dashboard`）。
这样结合 `baseURL: '/api'`，最终请求路径即为正确的 `/api/stats/dashboard`。
