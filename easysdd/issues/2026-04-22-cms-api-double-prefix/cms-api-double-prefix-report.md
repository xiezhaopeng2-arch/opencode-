---
doc_type: issue-report
date: 2026-04-22
slug: cms-api-double-prefix
status: open
severity: high
tags: [404, api, frontend, cms, axios]
---

# CMS API 请求双重 /api 前缀导致 404

## 问题描述
CMS 后台加载 Dashboard 数据时报错：`加载Dashboard数据失败: AxiosError: Request failed with status code 404`。
经排查，发现 CMS 前端所有 API 模块的请求路径都带有 `/api/` 前缀，而 `axios` 实例的 `baseURL` 已经配置为 `/api`。
这导致实际发出的请求路径变成了 `/api/api/...`，进而被 Vite 代理转发到后端时路径错误，返回 404。

## 复现步骤
1. 登录 CMS 后台
2. 进入 Dashboard 页面
3. 观察 Network 面板，请求路径为 `/api/api/stats/dashboard`
4. 后端返回 404

## 影响范围
CMS 后台所有模块的 API 请求（商品、订单、用户、统计、营销、设置等）均受影响。
