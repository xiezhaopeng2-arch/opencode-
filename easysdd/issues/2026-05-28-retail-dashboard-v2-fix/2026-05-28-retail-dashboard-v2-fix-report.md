---
doc_type: issue-report
date: 2026-05-28
slug: retail-dashboard-v2-fix
severity: medium
status: in_progress
tags: [retail-dashboard, ai-diagnosis, frontend, backend]
source: docs/重构方案/重构2.0-优化方案.md
---

# 问题报告：零售大盘汇总模块 v2 优化

## 来源

`docs/重构方案/重构2.0-优化方案.md`（2026-05-28），基于 Vue3 + Element Plus + DeepSeek + Harness 框架的优化方案。

## 涉及模块

| 模块 | 文件 |
|------|------|
| CMS 前端 | `creative-mall-cms/src/views/retail/retail-dashboard.vue` |
| Server 后端 | `creative-mall-server/src/services/retailDiagnosisService.ts` |
| Server 新文件 | `creative-mall-server/src/services/retailDiagnosisService.ts` + `feedback.vue` |

## 6 项改动清单

| # | 改动 | 文件 | 严重程度 | 备注 |
|---|------|------|---------|------|
| 1 | 成交笔数 ¥ 符号修复 | retail-dashboard.vue L63 | 高 | 数字前误加 ¥ |
| 2 | 环比边界条件处理 | retail-dashboard.vue 展示层 | 高 | 上期基数为 0 时显示 "—" |
| 3 | 利润排名颜色语义 | retail-dashboard.vue L145 | 低 | Top1 红色误导，应统一 indigo |
| 4 | 高退货品禁止捆绑推荐 | retailDiagnosisService.ts | 高 | 退货率 ≥ 25% 强制控损 |
| 5 | Prompt 注入 25% 红线 | retailDiagnosisService.ts COMMERCIAL_RETAIL_PROMPT | 高 | AI 层约束 |
| 6 | 极简人工反馈槽 | feedback.vue（新建） | 中 | MVP 文件日志 |

## 快速通道判定

- [x] AI 读完代码后对根因高度有把握（6 项改动全部可定位到具体行号）
- [x] 修复改动范围明确（2 存量文件 + 1 新文件）
- [x] 无跨模块影响风险（各改动独立）

**结论**：走快速通道，直接进入修复验证阶段。

## 修复顺序

```
Round A（今天，约 30 分钟）— 修复现有 bug，零新文件
  改动1 → 改动3 → 改动2 → 改动5

Round B（下次，约 1 小时）— 商业逻辑增强
  改动4 → 改动6（新文件）
```

每轮完成后跑门禁链：`tsc --noEmit` → `npm run lint` → `npm run build`。

## 阻塞项

无。所有信息已在对话中澄清。