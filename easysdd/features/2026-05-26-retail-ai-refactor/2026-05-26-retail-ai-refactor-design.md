---
name: 2026-05-26-retail-ai-refactor
description: 彻底重构推演系统为纯商业分析系统——剥离预测性模块，合并分析性模块，统一诊断API
slug: retail-ai-refactor
created: 2026-05-26
doc_type: feature
status: in_progress
tags: [simulation, refactor, retail-analysis, ai-decision]
owner: master-agent
related_modules:
  - creative-mall-server/src/services/retail-engine.service.ts
  - creative-mall-server/src/simulation/
---

# 方案设计：零售AI商业分析系统重构

## 需求摘要

**真问题**：当前 `simulation/` 模块混杂了两类逻辑——分析性（看历史数据）和预测性（Monte Carlo模拟），导致：
1. 系统复杂度高，维护成本大
2. Monte Carlo模拟依赖大量假设，准确性不稳定
3. 两套存储（Prisma/MySQL + SQLite）不一致
4. "推演"概念模糊，实际店长只关心"我的店出了什么问题"

**目标**：彻底重构为**纯商业分析系统**，只回答"发生了什么、为什么、怎么改"，不回答"明天会卖多少"。

## 不做什么

- 不做销售预测（时间序列/回归）
- 不做用户画像聚类（user personas）
- 不做Monte Carlo概率模拟
- 不维护独立SQLite存储（统一Prisma/MySQL）

## 设计方案

### 架构总览

```
/api/retail/diagnosis     ← 统一诊断入口（POST）
/api/retail/analysis     ← 分项分析结果（GET，5个算子独立查询）
/api/retail/elasticity   ← 品类价格弹性（GET/POST）
```

### 核心模块

#### 1. retail-engine.service.ts（已存在，保留）

| 算子 | 功能 | 输入 | 输出 |
|------|------|------|------|
| calcABCMatrix | ABC品类盈利矩阵 | pos_sales | ABCItem[] |
| calcTrafficPattern | 时段×支付媒介流量 | pos_sales | TrafficNode[] |
| calcPromoElasticity | 促销敏感度 | pos_sales | PromoElasticityItem[] |
| calcBasketCorrelation | 购物篮连带 | pos_sales | BasketCorrelation[] |
| calcRefundAlerts | 退货预警 | pos_sales | RefundAlert[] |

**数据源**：`pos_sales` 表（已接入MySQL）

#### 2. elasticityCalculatorService.ts（从simulation合并）

| 功能 | 说明 |
|------|------|
| identifyPriceChanges | 从order表检测价格变动事件 |
| calculateElasticity | 基于价格变动前后的销量变化计算弹性系数 |
| getCategoryElasticity | 按品类聚合弹性系数 |

**数据源**：`order` + `order_item` 表（通过Prisma）

#### 3. retailDiagnosisService.ts（新建）

统一诊断服务，组合上述所有算子 + DeepSeek诊断 + 本地降级。

**核心方法**：
```typescript
async diagnose(startDate: Date, endDate: Date): Promise<DiagnosisResult>
async diagnoseLocalFallback(matrix: CompressedMatrix): Promise<string>
```

#### 4. retail-ai.controller.ts（路由层，新建）

```
POST /api/retail/diagnosis
  Body: { startDate, endDate }
  Response: { code, data: { diagnosis, matrix, generatedAt } }

GET /api/retail/analysis/abc
GET /api/retail/analysis/traffic
GET /api/retail/analysis/promo
GET /api/retail/analysis/basket
GET /api/retail/analysis/refund
GET /api/retail/elasticity
POST /api/retail/elasticity/calculate
```

### 数据流

```
用户请求 /api/retail/diagnosis
    ↓
检查 Redis 缓存（4小时TTL）
    ↓ [cache miss]
并行执行5个算子 + 弹性计算
    ↓
组合 CompressedMatrix + 弹性数据
    ↓
调用 DeepSeek 诊断（含降级）
    ↓
写入缓存 + 返回结果
```

### 与现有simulation模块的关系

| simulation组件 | 处理方式 |
|---------------|---------|
| orchestrator.ts | 废弃，新建 diagnosis orchestrator |
| simulationEngine.ts | 废弃（Monte Carlo） |
| personaBuilderService.ts | 废弃（画像聚类） |
| personaService.ts | 废弃（画像存储） |
| proposalService.ts | 合并到 diagnosisService（改为诊断输出） |
| aiEnrichService.ts | 合并到 diagnosisService |
| baselineAggregatorService.ts | 保留并简化（复用基线聚合逻辑） |
| elasticityCalculatorService.ts | **保留并迁移到 services/** |
| categoryConfigService.ts | 保留（弹性配置CRUD） |
| db.ts / cli.ts | 废弃（SQLite存储） |
| routes.ts simulation路由 | 废弃，新建 retail-ai.routes.ts |

### 文件变更清单

```
新增（5个文件）：
- src/services/retailDiagnosisService.ts
- src/routes/retail-ai.ts
- src/services/elasticityCalculatorService.ts（从simulation迁移）
- src/services/baselineAggregatorService.ts（从simulation迁移，简化）
- src/config/retail-ai.config.ts

修改（2个文件）：
- src/routes/index.ts（注册新路由）
- src/services/retail-engine.service.ts（类型导出增强）

废弃目录：
- src/simulation/（整体废弃，最终删除）
```

## 验收标准

1. [ ] `POST /api/retail/diagnosis` 返回完整诊断报告
2. [ ] 5个分析算子可独立查询
3. [ ] 品类弹性计算可配置
4. [ ] DeepSeek诊断含本地降级
5. [ ] Redis缓存4小时
6. [ ] TypeScript 0 errors
7. [ ] `npm run lint` 0 errors
8. [ ] 不依赖 simulation/ 模块
9. [ ] 所有数据走 Prisma/MySQL，无SQLite

## 推进步骤

| 步骤 | 内容 | 预计文件数 |
|------|------|-----------|
| 1 | 创建设计文档 | 1 |
| 2 | 迁移 elasticityCalculatorService → services/ | 1迁移 |
| 3 | 迁移 baselineAggregatorService → services/（简化） | 1迁移 |
| 4 | 新建 retailDiagnosisService（统一诊断） | 1新建 |
| 5 | 新建 retail-ai.routes.ts | 1新建 |
| 6 | 新建 retail-ai.config.ts | 1新建 |
| 7 | 更新 routes/index.ts | 1修改 |
| 8 | 更新 retail-engine.service.ts 类型导出 | 1修改 |
| 9 | 删除 simulation/ 目录 | 目录删除 |
| 10 | 质量门禁验证 | lint + tsc |