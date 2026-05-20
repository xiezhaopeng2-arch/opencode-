---
doc_type: issue-fix
slug: marketing-route-nesting
title: "修复营销扩展路由嵌套错误"
severity: medium
status: resolved
tags: [router, cms, marketing, bug]
component: creative-mall-cms
date: 2026-05-12
reporter: agent-5-verification
fixer: agent-4-debt-marketing
---

## 现象

6 个营销扩展页面（分销商管理、分销商品配置、分销订单跟踪、拼团活动管理、秒杀活动管理、拼团秒杀统计）的侧边栏导航与实际路由不匹配。侧边栏指向 `/marketing/distribution` 等路径，但路由注册在了根路径 `/distribution` 等。

## 根因

`creative-mall-cms/src/router/index.ts` 中，这 6 个路由被放在了根级 `children` 数组内（作为 `/` 路由的直接子路由），而非 `marketing` 父路由的 `children` 数组内。同时存在 2 个多余的闭合括号残留（`],` 和 `},`）。

## 修复

1. 将 6 个路由对象从根级 `children` 移入 `marketing.children` 数组内（紧跟 `card-stats` 之后）
2. 移除残留的 `],` 和 `},` 额外闭合括号

修复后路由结构：
```
/ (root)
└── children:
    └── marketing
        └── children:
            ├── coupon             (原有)
            ├── ...                (原有)
            ├── card-stats         (原有)
            ├── distribution          ← 修复
            ├── distribution-products ← 修复
            ├── distribution-orders   ← 修复
            ├── group-buy             ← 修复
            ├── flash-sale            ← 修复
            └── group-flash-stats     ← 修复
```

## 影响范围

- 仅修改 `creative-mall-cms/src/router/index.ts` 一处文件
- 未影响 agent-2 的 sku/member/admin 路由
- 未改变任何业务逻辑

## 验证

- [x] 6 个路由正确嵌套在 `marketing.children` 内
- [x] 多余闭合括号已清除
- [x] 文件末尾括号嵌套完整（root.children → root route → routes 数组）
- [x] agent-2 路由（sku/member/admin）未受影响
