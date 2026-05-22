---
doc_type: feature-design
slug: simulation-action-loop
title: 推演提案执行闭环 - AI报告展示、提案操作、效果对比
created: 2026-05-22
status: approved
tags: [simulation, report, proposal-action, visualization]
---

# 推演提案执行闭环

## 需求摘要

推演提案模拟完成后，缺少"下一步"的操作闭环。用户能看到数字结果但无法：

1. 查看 AI 生成的商业决策报告
2. 对提案做出"执行/搁置"的决策
3. 直观看到提案执行前后的效果对比

## 设计方案

### Feature 1：展示 AI 报告

- 在 `proposals.vue` 卡片头部添加 **"查看报告"** 按钮
- 点击后弹出对话框，调用 `GET /api/simulation/report` 获取报告全文
- 报告内容用格式化文本展示（`white-space: pre-wrap` 保留段落结构）
- 报告生成失败或为空时展示友好提示

### Feature 2：提案操作（执行/搁置）

- **后端**：新增 `PATCH /api/simulation/proposals/:id` 路由，接收 `{ status: 'active' | 'rejected' }`
- **前端**：在提案列表每行操作栏加"执行提案"/"搁置提案"按钮
  - 状态为 `simulated` 的提案显示 **"执行提案"**（设为 `active`）
  - 状态为 `active` 的提案显示 **"搁置提案"**（设为 `rejected`）
  - 状态为 `rejected` 的提案显示 **"重新执行"**（设为 `active`）
  - 操作后刷新列表

### Feature 3：效果对比图

- 在提案详情弹窗（现有 `el-dialog`）中，增加 ECharts 柱状图
- 展示三组数据：**当前GMV** vs **模拟后GMV** vs **置信区间**
- 使用已经在项目中引用的 ECharts 库（`personas.vue` 已有使用）
- 图高度约 200px，简洁展示

## 验收标准

1. 点击"查看报告"弹出完整 AI 报告，内容来自 `generateFinalReport()`
2. 执行提案后，状态变为 active，按钮变为"搁置提案"
3. 搁置提案后，状态变为 rejected，按钮变为"重新执行"
4. 提案详情弹窗中展示模拟前后的 GMV 对比柱状图
5. TypeScript 编译无新增错误

## 推进步骤

1. 实现 Feature 1：proposals.vue 加按钮+弹窗，调 API
2. 实现 Feature 2：路由.ts 加 PATCH 接口 + proposals.vue 操作栏
3. 实现 Feature 3：proposals.vue 详情弹窗加 ECharts 柱状图
