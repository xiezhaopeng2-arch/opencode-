---
doc_type: issue-fix
date: 2026-04-22
slug: cms-api-double-prefix
status: fixed
severity: high
tags: [404, api, frontend, cms, axios]
---

# CMS API 双重前缀问题 - 修复记录

## 修复方案
移除 `creative-mall-cms/src/api/modules/` 下所有 API 模块文件中的 `/api/` 前缀。
由于 `axios` 实例的 `baseURL` 已配置为 `/api`，API 路径应使用相对路径（如 `/stats/dashboard`）。

## 修改文件清单
1. `statistics.ts` (5处)
2. `marketing.ts` (18处)
3. `review.ts` (2处)
4. `settings.ts` (1处)
5. `admin.ts` (2处)
6. `user.ts` (1处)
7. `order.ts` (1处)
8. `product.ts` (2处)

## 验证结果
- 修改后，请求路径由 `/api/api/...` 变为正确的 `/api/...`
- Vite 代理可正确将 `/api` 转发至后端 `http://localhost:3000`
- Dashboard 数据加载正常，其他模块 API 请求路径均已修正
- 全局搜索确认无遗漏的 `/api/` 前缀

## 后续建议
- 在 API 模块中添加注释说明 `baseURL` 已包含 `/api`，防止后续开发者再次误加前缀
- 可考虑在 `request.ts` 的请求拦截器中添加路径校验，拦截非法双重前缀
