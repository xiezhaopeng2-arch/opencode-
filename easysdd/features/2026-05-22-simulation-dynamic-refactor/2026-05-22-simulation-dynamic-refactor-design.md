---
doc_type: feature-design
slug: simulation-dynamic-refactor
title: 商业推演系统 - 动态自适应重构
created: 2026-05-22
status: implemented
tags: [simulation, data-agnostic, elasticity, dynamic-baseline, prisma-migration]
---

# 商业推演系统动态自适应重构

## 需求摘要

将推演系统从硬编码架构改为数据驱动自治，解决三个核心问题：

1. **基线时间固定**：当前无时间段选择能力，CMS 无法选择"过去14天"或"去年同期"作为对照基线
2. **品类弹性硬编码**：弹性系数预填在 SQLite 中，新品类无法动态注入
3. **推演引擎与真实数据脱节**：Monte Carlo 模型从未读取真实订单历史，无法自校准

## 设计方案

### 架构概览

```
[Order/OrderItem MySQL]
        │
        ▼
[Phase 1-2] BaselineAggregator ──► SimBaseline (Prisma/MySQL)
        │
        ▼
[Phase 1] CategoryConfigService ──► SimCategoryConfig (Prisma/MySQL)
        │
        ▼
[Phase 3] ElasticityCalculator ──► SimCategoryConfig.calculatedElasticity
        │
        ▼
[Phase 4] SimulationEngine (改造) ──► 从 MySQL 读取 personas + 基线
```

### Phase 1：新增 SimCategoryConfig 表（Prisma）

**目的**：解耦硬编码弹性系数，支持 CMS 动态配置

```prisma
model SimCategoryConfig {
  id               String   @id @default(uuid())
  categoryName     String   @unique
  defaultElasticity Float  @default(-1.5)
  calculatedElasticity Float?
  confidenceFactor Float    @default(0.3)
  description      String?  @db.VarChar(500)
  isActive        Boolean  @default(true)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
}
```

**CMS 页面**：在 `simulation/` 目录下新增 `categories.vue`，CRUD 操作 `/api/simulation/categories`。

**默认值注入**：系统初始化时自动插入三个品类：
- `"非遗类"` → elasticity `-1.8`（低敏感）
- `"文创零售"` → elasticity `-1.2`（中敏感）
- `"数字藏品"` → elasticity `-0.5`（高敏感）

---

### Phase 2：新增 SimBaseline 表（Prisma）+ 动态时间段

**目的**：支持 CMS 选择任意时间段作为对照基线

```prisma
model SimBaseline {
  id            String   @id @default(uuid())
  version       String   @unique
  description   String?  @db.VarChar(500)
  startDate     DateTime
  endDate       DateTime
  totalRevenue  Float
  totalCost     Float
  totalProfit   Float
  totalOrders   Int
  avgOrderValue Float
  averageMargin Float
  categoryStats Json
  productStats  Json
  isActive      Boolean  @default(true)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
}
```

**CMS 页面**：在 `dashboard.vue` 增加"计算新基线"按钮，弹出日期范围选择器。

**基线聚合计算逻辑**（新增 `BaselineAggregator` 服务）：

```
输入：startDate, endDate
1. 查询 Order WHERE payTime BETWEEN startDate AND endDate AND status = SUCCESS
2. 聚合 OrderItem：categoryId, sum(quantity), sum(totalPrice)
3. 计算各品类：revenue, profitRate, orderCount
4. 计算整体：totalRevenue, totalCost(×0.6), totalProfit, avgOrderValue
5. 存入 SimBaseline，返回新基线ID
```

**API**：
- `POST /api/simulation/baseline` Body: `{ startDate, endDate, description }`
- `GET /api/simulation/baselines` → 列表

---

### Phase 3：自校准弹性计算管道

**目的**：从真实订单历史自动计算品类弹性系数

**时机**：每次新基线计算完成后触发（或定时任务）

**新增服务 `ElasticityCalculator`**：

```typescript
interface PriceChangeEvent {
  productId: number
  oldPrice: number
  newPrice: number
  beforeQty: number   // 变价前15天销量
  afterQty: number    // 变价后15天销量
  categoryName: string
}

// 步骤1：识别价格变动
// 查询 OrderItem.price 的历史记录，识别同一商品价格变化点

// 步骤2：计算弹性
function calculateElasticity(event: PriceChangeEvent): number {
  const deltaQ = (event.afterQty - event.beforeQty) / event.beforeQty
  const deltaP = (event.newPrice - event.oldPrice) / event.oldPrice
  return deltaQ / deltaP  // 可能为正（奢侈品）或负（必需品）
}

// 步骤3：加权融合
function fuseElasticity(calculated: number, defaultVal: number, alpha: number): number {
  return alpha * calculated + (1 - alpha) * defaultVal
}
```

**回写**：`SimCategoryConfig.calculatedElasticity = fuseElasticity()`

**置信度因子 α 规则**：
- 样本销量 < 100 → α = 0.2（信任计算值20%）
- 样本销量 100-500 → α = 0.4
- 样本销量 > 500 → α = 0.6

---

### Phase 4：推演引擎改造

**改造点**：

1. **从 SQLite 读取 → 从 MySQL 读取**
   - `user_personas` 迁移为 `UserPersona` (Prisma model)
   - `BaselineMetric` → 直接使用 `SimBaseline` JSON 字段

2. **personas 聚合来源变更**
   ```typescript
   // 旧：从 SQLite 预填数据
   const personas = queryAll('SELECT * FROM user_personas')
   
   // 新：从 SimBaseline.productStats + SimCategoryConfig 聚合
   const baseline = await prisma.simBaseline.findUnique({ where: { id: baselineId } })
   const configs = await prisma.simCategoryConfig.findMany({ where: { isActive: true } })
   const personas = buildPersonasFromBaseline(baseline, configs)
   ```

3. **弹性系数注入**
   ```typescript
   // 旧：hardcoded in SQLite row
   priceElasticity: r.price_elasticity
   
   // 新：从 SimCategoryConfig 读取
   const config = configs.find(c => c.categoryName === categoryName)
   priceElasticity: config?.calculatedElasticity ?? config?.defaultElasticity ?? -1.5
   ```

---

### 数据迁移策略

**原则：不破坏现有 SQLite 数据，逐步切换**

| 阶段 | 操作 | 影响 |
|---|---|---|
| Phase 1 | 新增 Prisma model，不删 SQLite | 无影响 |
| Phase 2 | SimBaseline 写入 MySQL，SQLite baseline_metrics 保留读 | 无影响 |
| Phase 3 | 弹性计算写 MySQL，引擎读取 MySQL | 小范围验证 |
| Phase 4 | 引擎完全切换 MySQL，SQLite 仅作备份 | 全量切换 |

---

## 验收标准

1. **SimCategoryConfig**：
   - [ ] CMS 能 CRUD 品类弹性配置
   - [ ] 默认三个品类在系统初始化时自动创建
   - [ ] `defaultElasticity` 字段有合理范围校验 (-3.0 ~ 0)

2. **SimBaseline**：
   - [ ] CMS 日期选择器选择任意起止时间
   - [ ] `POST /api/simulation/baseline` 返回新基线 ID
   - [ ] 基线聚合结果包含 categoryStats (JSON) 和 productStats (JSON)
   - [ ] `startDate`/`endDate` 可正确存储和展示

3. **自校准弹性**：
   - [ ] 价格变动识别逻辑能找到历史 OrderItem 中同一商品的价格差异
   - [ ] `calculatedElasticity` 为空时引擎使用 `defaultElasticity` 兜底
   - [ ] α 置信度因子随样本量变化

4. **推演引擎**：
   - [ ] 引擎可从 MySQL SimBaseline 读取基线数据
   - [ ] 引擎从 SimCategoryConfig 读取弹性系数
   - [ ] Monte Carlo 模拟结果与 Phase 2 前基本一致（回归验证）

5. **回归测试**：
   - [ ] 现有 `simulationEngine.test.ts` 全部通过
   - [ ] `personas.vue` 现有功能不受影响
   - [ ] `proposals.vue` 现有功能不受影响

---

## 推进步骤

### Step 1：SimCategoryConfig + CMS 品类配置页
- 新增 Prisma model `SimCategoryConfig`
- 新增 API: `GET/POST/PUT/DELETE /api/simulation/categories`
- 新增 CMS 页面 `categories.vue`
- 初始化数据：三个默认品类

### Step 2：SimBaseline + 动态基线计算
- 新增 Prisma model `SimBaseline`
- 新增 `BaselineAggregator` 服务
- 新增 API: `POST /api/simulation/baseline`
- CMS dashboard.vue 增加"计算基线"按钮和日期选择器
- 保留 SQLite `baseline_metrics` 读兼容（只读）

### Step 3：自校准弹性计算服务
- 新增 `ElasticityCalculator` 服务
- 实现价格变动识别逻辑
- 实现 α 加权融合
- 在基线计算完成后自动触发

### Step 4：推演引擎读取MySQL
- 新增 Prisma model `UserPersona`（迁移自 SQLite schema）
- 改造 `SimulationEngine` 读取路径
- 双写验证：MySQL 和 SQLite 结果一致性
- 切读后删除 SQLite 写入逻辑

### Step 5：回归测试 + 文档更新
- 运行全部测试套件
- 手动验证 CMS 各页面
- 更新 API 文档
