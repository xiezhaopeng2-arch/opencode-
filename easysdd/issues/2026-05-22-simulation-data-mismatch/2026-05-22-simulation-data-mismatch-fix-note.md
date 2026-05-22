---
doc_type: issue-fix
slug: simulation-data-mismatch
title: 推演提案模拟数据问题修复
created: 2026-05-22
updated: 2026-05-22
severity: medium
status: resolved
tags: [simulation, data-mapping, type-mismatch, timeout, parallel]
---

# 推演提案模拟数据问题修复记录

## 问题摘要

推演提案模拟系统存在 3 个 Bug：
1. 基线概览页薄弱环节的指标数值显示为 `undefined`
2. 提案列表风险标签始终显示"无风险"
3. 部分提案始终显示"未模拟"——因为生成提案后模拟耗时超时

## 根因分析

### Bug 1：WeakSpot 字段名前后端不一致（数据链路断裂）

- **后端** `WeakSpot` 类型 (`creative-mall-server/src/simulation/types.ts`) 使用 `currentValue` 字段存储指标值
- **前端** `SimulationWeakSpot` 类型 (`creative-mall-cms/src/api/modules/simulation.ts`) 定义了 `metricValue` 字段
- **dashboard.vue 模板** 使用 `spot.metricValue` 渲染
- 后端返回的数据带有 `currentValue`，而前端模板读取不存在的 `metricValue`，导致渲染结果为 `undefined`

### Bug 2：提案列表查询遗漏 risk_flags 字段

- 后端 `GET /api/simulation/proposals` 的 SQL 查询 (`creative-mall-server/src/simulation/routes.ts`) 使用了 `LEFT JOIN simulation_results`，但 SELECT 子句中只包含了 `gmv_delta`、`profit_delta`、`confidence_lower`、`confidence_upper`，**遗漏了 `risk_flags`**
- 前端 `proposals.vue` 依赖 `row.risk_flags` 判断是否显示风险标签
- 由于字段缺失，所有提案（即使模拟引擎标记了高风险）都显示"无风险"
- 前端 `SimulationProposal` 类型也缺少 `risk_flags` 声明

### Bug 3：串行模拟超时导致提案未模拟

- **前端** `runProposals` API 调用超时仅 60 秒
- **后端** `runProposalsOnly` 中提案生成后**串行**逐个调用 `runSimulation(pid)`
- 每个提案模拟跑 10000 虚拟用户 × 5 轮蒙特卡洛，加上前面 AI 生成提案的耗时，多个提案串行很容易超过 60 秒
- 超时发生时：提案已 INSERT 到 DB（❌），但模拟还没跑完（❌）
- 下次查询时 LEFT JOIN 找不到 `simulation_results` 行 → `gmv_delta` 为 NULL → 显示"未模拟"

## 修改文件清单

| 文件 | 修改内容 |
|------|---------|
| `creative-mall-cms/src/api/modules/simulation.ts` | 1) `SimulationWeakSpot`: 删除 `id`，`metricValue` → `currentValue`，增加 `targetValue`；2) `SimulationProposal`: 增加 `risk_flags?: string`；3) `runProposals` 超时 60000 → 180000 |
| `creative-mall-cms/src/views/simulation/dashboard.vue` | 模板中 `spot.metricValue` → `spot.currentValue` |
| `creative-mall-server/src/simulation/routes.ts` | SQL SELECT 增加 `sr.risk_flags` |
| `creative-mall-server/src/simulation/orchestrator.ts` | `runProposalsOnly` 和 `runFullPipeline` 的模拟循环从串行 (`for`+`await`) 改为并行 (`Promise.allSettled`) |

## 验证方式

1. 运行基线推演 → 进入 CMS 推演系统基线概览页 → 薄弱环节卡片应正确显示指标数值（不再显示 `undefined`）
2. 运行提案生成 → 进入 CMS 推演提案页 → 有风险的提案应正确显示红色"有风险"标签
3. 多次点击"重新生成提案" → 不再出现"未模拟"的提案
4. TypeScript 编译检查：`npx tsc --noEmit` 无新增错误

## 后续建议

- `baseline_metrics` 表中的 `_weak_spots_json`、`_hourly_distribution_json`、`_category_breakdown_json` 使用 `metric_unit` 列存储 JSON 结构数据属于数据类型滥用，后续可考虑建立独立的配置表存储这些结构化数据
