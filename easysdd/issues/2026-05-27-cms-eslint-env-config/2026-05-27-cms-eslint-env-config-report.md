---
doc_type: issue-report
slug: cms-eslint-env-config
title: "CMS ESLint 172个 no-undef error — browser/node 环境声明缺失"
severity: high
status: report
tags: [eslint, cms, env, no-undef, browser-globals, pre-existing]
created: "2026-05-27"
---

## 问题描述

CMS 项目 `npm run harness:gate` 失败，ESLint 报告 **172 个 `no-undef` error**，均为 `console`、`window`、`document`、`localStorage`、`setTimeout`、`clearTimeout`、`fetch`、`FormData`、`HTMLElement`、`HTMLDivElement`、`prompt`、`__dirname`、`process` 等环境变量未定义。

**影响**：ESLint gate 阻断 → CI/CD 无法通过 → 所有使用浏览器 API 的功能无法部署。

**是否影响正常使用**：本地开发环境 Vite 能正常启动（Vite 不走 ESLint），但 CI/CD 流水线失败。

---

## 路由判断

### 快速通道条件检查

| 条件 | 是否满足 | 说明 |
|------|---------|------|
| ① 根因明确（能指出文件:行号） | ✅ | `eslint.config.js` 缺少 `languageOptions.globals`；`request.ts:63` case 块无 `{}` |
| ② 修复范围小（1-2处） | ❌ | globals 配置1处 + case 块1处已修复；但还有65个 unused-vars error 散布在20+文件中 |
| ③ 无跨模块影响 | ✅ | 仅 CMS 前端项目，不涉及 server |

**结论**：条件①②不同时满足 → **不走快速通道**。

但根因清晰，issue 分析文档可简化，**直接进入定点修复阶段**。

---

## 预存问题说明

- 这批 error 是项目初始化时就存在的，不是本次重构引入的
- 本次重构（删除 simulation/*, 改名路由）没有新增任何 ESLint error
- 数据分析模块（`/retail-analysis/*`）的后端接口正确，前端路由已更新，功能链路完整

---

## 相关文件

- 前端项目：`creative-mall-cms`
- 问题配置：`eslint.config.js`
- 问题代码：`src/api/request.ts`（case 块声明）
- 其他：20+ 文件中的 `no-unused-vars`（未使用变量）