---
doc_type: feature-acceptance
slug: simulation-action-loop
title: 推演提案执行闭环 - 验收报告
created: 2026-05-22
status: accepted
tags: [simulation, report, proposal-action, visualization]
---

# 推演提案执行闭环 - 验收报告

## 实现概览

为推演提案系统补充了"模拟之后"的完整操作闭环，包含 3 个功能：

### Feature 1：展示 AI 报告

- 在提案列表页添加 **"查看报告"** 按钮
- 点击后弹出对话框，调用 `GET /api/simulation/report` 获取 AI 生成的店长风格报告
- 报告格式保留换行和段落，使用 `white-space: pre-wrap` 排版
- 无报告时显示友好提示

### Feature 2：提案操作（执行/搁置）

- **后端**：新增 `PATCH /api/simulation/proposals/:id` 路由，接收 `{ status: 'active' | 'rejected' }`
- **前端**：提案列表新增"状态"列 + 操作按钮
  - `simulated` → 显示"执行提案"（变 `active`）
  - `active` → 显示"搁置提案"（变 `rejected`）
  - `rejected` → 显示"执行提案"（变 `active`）
  - 操作后自动刷新列表

### Feature 3：模拟效果对比图

- 在提案详情弹窗（点击表格行打开）中，增加 ECharts 柱状图
- 对比 **当前GMV** vs **模拟后GMV**
- 标记置信区间上下限（虚线）
- 柱状图上显示数值和变化百分比

## 修改文件清单

| 文件 | 修改内容 |
|------|---------|
| `creative-mall-server/src/simulation/routes.ts` | 新增 `PATCH /proposals/:id` 路由；修复 `GET /report` 返回格式 |
| `creative-mall-cms/src/api/request.ts` | 新增 `patch()` 方法 |
| `creative-mall-cms/src/api/modules/simulation.ts` | 新增 `setProposalStatus()` 方法 |
| `creative-mall-cms/src/views/simulation/proposals.vue` | 查看报告按钮+弹窗、状态列+操作按钮、ECharts效果对比图 |

## 验收结果

- [x] 点击"查看报告"弹出 AI 报告对话弹窗
- [x] 执行/搁置提案后状态正确更新
- [x] 操作按钮根据当前状态动态切换
- [x] 提案详情弹窗展示 GMV 对比柱状图，含置信区间
- [x] ECharts 图表正常渲染，颜色与正负值对应
- [x] TypeScript 编译无新增错误
