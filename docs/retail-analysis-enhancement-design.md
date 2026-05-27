---
doc_type: feature-design
slug: retail-analysis-enhancement
title: 零售数据分析模块增强 — 大盘汇总算子 + 广西文博Prompt + 三决策框架
created: 2026-05-27
status: draft
tags: [retail, pos-analysis, deepseek, prompt-engineering, decision-framework, guangxi]
depends_on: retail-ai-decision-system
---

# 零售数据分析模块增强

## 需求摘要

当前 `retail-ai-decision-system`（2026-05-26 已实现）提供了 5 个算子 + DeepSeek 商业诊断的完整 Pipeline，覆盖 ABC 分类、时段流量、促销弹性、购物篮连带、退货预警五个维度。

本次增强在不改变现有架构的前提下，新增三项能力：

1. **大盘汇总算子 (`calcAggregatedSummary`)** — 一次 SQL 聚合输出 GMV/实收/毛利/退货率/手工折扣率/支付分布/品类矩阵/明星单品/滞销预警的完整财务画像
2. **广西文博商业 Prompt** — 将用户提供的广西规划馆文创商城本土化商业知识（非遗壮锦、桂花擦手巾、饭卡/散客双轨客群、手工折扣侵蚀等）注入 System Prompt，提升 AI 诊断的针对性和落地性
3. **三决策框架 (`decisionFramework`)** — 在 AI 输出 JSON Schema 中新增结构化决策节点：非遗雅礼捆绑方案、年轻客群交叉裂变、滞销品治理

**核心原则**：增量叠加，不改写已有算子。新增算子与已有的 5 个算子平行，在 `getCompressedMatrix` 中并行执行；Prompt 和 Schema 是增强替换，不是重写。

## 0. 术语约定

| 术语 | 含义 | 来源 |
|------|------|------|
| PosSale | `pos_sales` 表 — 门店 POS 销售流水记录 | prisma/schema L892-915 |
| retailEngine | `retail-engine.service.ts` — 5算子聚合引擎 | 已有 |
| CompressedMatrix | 6个算子输出的聚合体，投喂给 DeepSeek | 已有，本次扩展 |
| AIDiagnosisResult | DeepSeek 返回的 JSON 诊断结果 | 已有，本次扩展 |
| 手工折扣 | `promotionFlag` 字段含 "手工折扣" 字符串的记录 | PosSale 字段 |

## 1. 决策与约束

### 1.1 放置位置

- **新增算子** → `retail-engine.service.ts`（已有文件中新增方法）
- **接口扩展** → `CompressedMatrix` / `AIDiagnosisResult` 在该文件内扩展
- **Prompt 升级** → 替换 `retailDiagnosisService.ts` 和 `retail-ai.controller.ts` 中的 `COMMERCIAL_RETAIL_PROMPT`
- **启发式降级增强** → 同一文件内扩展 `getHeuristicFallback`

> 判定：已有 retail-engine 天然承担所有聚合职责，不另起新文件。新算子本质上是已有 5 算子的同级别扩展，不属于新的子系统。

### 1.2 不做什么

- ❌ 不引入 Gemini API（项目已统一 DeepSeek）
- ❌ 不查询 Order 表（PosSale 已有全部字段）
- ❌ 不改 Prisma Schema（零数据库迁移）
- ❌ 不修改已有 5 个算子的行为
- ❌ 不在 Prompt 中内嵌动态数据（数据走 CompressedMatrix JSON，业务知识走 System Prompt）
- ❌ 不新增 npm 依赖
- ❌ 不修改 CMS 前端（本次仅后端增强）

### 1.3 复杂度档位

走默认档位。无高并发 / 对外 SDK / 批处理偏离信号。

### 1.4 配置新增

在 `retail-ai.config.ts` 的 `analysis` 段新增两个阈值：

```typescript
analysis: {
  // ... 已有配置 ...
  starProductsLimit: 5,        // 明星单品 Top-N
  slowMovingProductsLimit: 5,  // 滞销品 Bottom-N
}
```

## 2. 设计方案

### 2.1 架构概览

已有系统流程（不变）：

```
PosSale → retailEngine.getCompressedMatrix() → CompressedMatrix
                                                    │
                  ┌─────────────────────────────────┤
                  ▼                                 ▼
          DeepSeek API (成功)              本地启发式引擎 (降级)
                  │                                 │
                  └──────────────┬──────────────────┘
                                 ▼
                         AIDiagnosisResult
```

本次增强后的流程（标 ★ 为新增/变更）：

```
PosSale → retailEngine.getCompressedMatrix() → CompressedMatrix (扩展)
             ├── calcABCMatrix()          (已有)
             ├── calcTrafficPattern()     (已有)
             ├── calcPromoElasticity()    (已有)
             ├── calcBasketCorrelation()  (已有)
             ├── calcRefundAlerts()       (已有)
             └── calcAggregatedSummary()  (★ 新增：第6算子)
                                                    │
                  ┌─────────────────────────────────┤
                  ▼                                 ▼
          DeepSeek API (增强 Prompt)      本地启发式引擎 (增强)
          System: 广西文博Prompt ★        + 三决策规则化降级 ★
                  │                                 │
                  └──────────────┬──────────────────┘
                                 ▼
                    AIDiagnosisResultV2 (扩展)
                    + financialHealth
                    + displayAndSpaceOptimization
                    + pricingAndBundleStrategy
                    + supplyChainControl
                    + decisionFramework ★ (三决策)
```

### 2.2 名词层

#### 2.2.1 现状（已有类型）

```typescript
// CompressedMatrix — 当前结构
interface CompressedMatrix {
  startTime: Date;
  endTime: Date;
  abcMatrix: ABCItem[];
  trafficPattern: TrafficNode[];
  promoElasticity: PromoElasticityItem[];
  basketCorrelation: BasketCorrelation[];
  refundAlerts: RefundAlert[];
  generatedAt: string;
}

// AIDiagnosisResult — 当前结构
interface AIDiagnosisResult {
  financialHealth: { status: string; criticalDiagnostic: string; };
  displayAndSpaceOptimization: { shiftOutProduct: string; shiftInProduct: string; retailReasoning: string; };
  pricingAndBundleStrategy: { packageName: string; components: string[]; suggestedBundlePrice: number; pricingLogic: string; };
  supplyChainControl: { action: string; targetProduct: string; operationInstruction: string; };
}
```

#### 2.2.2 变化（新增/扩展类型）

```typescript
// ===== 新增：AggregatedSummary =====
// 依赖：PosSale 表（零 JOIN）
// 计算方式：单次 SQL GROUP BY category, productName, transactionType

interface AggregatedSummary {
  timeRange: { startDate: string; endDate: string };

  // —— 大盘指标 ——
  totalGmv: number;           // SUM(originalPrice * quantity) WHERE quantity > 0
  actualPaid: number;         // SUM(amount) WHERE quantity > 0
  totalProfit: number;        // SUM(profit) WHERE quantity > 0
  avgMargin: number;          // totalProfit / actualPaid * 100
  totalOrders: number;        // COUNT(quantity > 0)
  refundCount: number;        // COUNT(quantity < 0)
  refundAmount: number;       // SUM(ABS(amount)) WHERE quantity < 0
  refundRate: number;         // refundCount / (totalOrders + refundCount) * 100
  avgOrderValue: number;      // actualPaid / totalOrders
  manualDiscountRate: number; // COUNT(promotionFlag含'手工折扣') / totalOrders * 100

  // —— 支付分布 ——
  paymentDistribution: Record<string, number>;
  // 例：{ "微信": 342, "支付宝": 218, "饭卡": 891, "文创店现金": 56, "其他": 12 }

  // —— 品类矩阵 ——
  categoryBreakdown: CategorySummaryItem[];
  // 按 category 聚合，含 revenue / quantity / margin / returnRate

  // —— 明星单品 Top 5 ——
  starProducts: ProductProfitItem[];
  // 按 profit 降序取 Top N

  // —— 滞销预警 Bottom 5 ——
  slowMovingProducts: ProductSlowItem[];
  // 按 quantity 升序取 Bottom N（含退货影响的真实周转量）
}

interface CategorySummaryItem {
  category: string;
  revenue: number;
  quantity: number;
  margin: number;      // 毛利率百分比
  returnRate: number;  // 退货率百分比
}

interface ProductProfitItem {
  name: string;
  category: string;
  revenue: number;
  profit: number;
  quantity: number;
}

interface ProductSlowItem {
  name: string;
  category: string;
  revenue: number;
  quantity: number;
}

// ===== 扩展：CompressedMatrix =====
interface CompressedMatrix {
  // ... 已有字段不变 ...
  summary?: AggregatedSummary;  // ★ 新增：第6算子输出
}

// ===== 扩展：AIDiagnosisResultV2 =====
interface AIDiagnosisResultV2 extends AIDiagnosisResult {
  // ... 已有 4 个维度不变 ...

  // ★ 新增：三决策框架
  decisionFramework: {
    bundling: {
      packageName: string;       // 如 "广西非遗雅礼·壮美文创礼盒"
      anchorProduct: string;     // 锚定商品（高单价非遗）
      fillerProduct: string;     // 填充商品（高周转生活类）
      suggestedPrice: number;    // 建议捆绑价
      savingsPercent: number;    // 比单买节省百分比
      rationale: string;         // 定价理由
    };
    crossSelling: {
      triggerProduct: string;    // 触发商品（如 "五福娃娃"）
      targetCategory: string;    // 引导品类（如 "香氛类"）
      discountTiers: Array<{    // 阶梯优惠
        threshold: number;
        discount: string;
      }>;
      rationale: string;
    };
    slowMovingGovernance: {
      targetProduct: string;     // 目标滞销品
      issue: 'low_turnover' | 'high_refund' | 'both';
      suggestedAction: '积分商城上架' | '线下前台专区' | '捆绑清仓' | '暂停采购';
      detail: string;
    };
  };
}
```

### 2.3 编排层 — 新增算子 `calcAggregatedSummary`

#### 2.3.1 主流程图

```
calcAggregatedSummary(startDate, endDate)
         │
         ▼
┌─ PosSale 单次聚合查询 ───────────────────────────────┐
│ SELECT                                                │
│   transactionType,  -- 支付方式维度                    │
│   category,         -- 品类维度                       │
│   productName,      -- 单品维度                       │
│   SUM(originalPrice * quantity) as gmv,               │
│   SUM(amount) as paid,                                │
│   SUM(profit) as profit,                              │
│   SUM(quantity) as qty,                               │
│   COUNT(CASE WHEN promotionFlag LIKE '%手工折扣%'     │
│         THEN 1 END) as manualDiscountCt               │
│ FROM pos_sales                                       │
│ WHERE saleTime BETWEEN ? AND ?                        │
│ GROUP BY transactionType, category, productName       │
│ ORDER BY category, productName                        │
└──────────────────────────────────────────────────────┘
         │
         ▼
┌─ 应用层后处理（< 50行代码） ──────────────────────────┐
│ 1. 支付分布：按 transactionType 分组计数               │
│ 2. 品类矩阵：按 category 分组聚合 + 计算 returnRate    │
│ 3. 明星单品：按 profit DESC 取 Top 5                   │
│ 4. 滞销预警：按 qty ASC 取 Bottom 5（排除纯退货）     │
│ 5. 大盘计算：跨所有分组合并                            │
└──────────────────────────────────────────────────────┘
         │
         ▼
     AggregatedSummary
```

#### 2.3.2 编排关键点

**单次查询，零 N+1**：
- 所有维度（支付方式 × 品类 × 单品）在一次 `GROUP BY transactionType, category, productName` 中完成
- 应用层只做分组归类（按支付方式归类计数、按品类归类聚合、按单品排序截断）
- 不做 `for(order)` 循环

**退货处理**：
- PosSale 的 `quantity < 0` 即为退货行
- 退货不进入 `totalGmv` / `actualPaid` / `totalOrders`（这些仅计 quantity > 0 的行）
- 退货数量/金额单独计入 `refundCount` / `refundAmount`
- 品类退货率 = catRefundQty / (catQty + catRefundQty)

**手工折扣检测**：
- 来源：`PosSale.promotionFlag` 字段（VARCHAR，存储促销标识文本）
- 算法：`promotionFlag LIKE '%手工折扣%'` 且 `quantity > 0`
- 在 SQL 层用 `COUNT(CASE WHEN ...)` 一并统计，避免应用层二次扫描

**支付方式分类**：
- `PosSale.transactionType` 直接存储原始支付媒介名称
- 归类逻辑迁移到 SQL 层用 `CASE WHEN` 表达式分组
- 映射表：微信/支付宝/饭卡/文创店现金/其他

#### 2.3.3 伪代码实现（编排层）

```typescript
async calcAggregatedSummary(startTime: Date, endTime: Date): Promise<AggregatedSummary> {
  // 单次原始 SQL 聚合查询
  const rows = await prisma.$queryRaw<AggregatedRawRow[]>`
    SELECT
      transactionType,
      category,
      productName,
      SUM(CASE WHEN quantity > 0 THEN originalPrice * quantity ELSE 0 END) AS gmv,
      SUM(CASE WHEN quantity > 0 THEN amount ELSE 0 END) AS paid,
      SUM(CASE WHEN quantity > 0 THEN profit ELSE 0 END) AS profit,
      SUM(CASE WHEN quantity > 0 THEN quantity ELSE 0 END) AS qty,
      SUM(CASE WHEN quantity < 0 THEN ABS(quantity) ELSE 0 END) AS refundQty,
      SUM(CASE WHEN quantity < 0 THEN ABS(amount) ELSE 0 END) AS refundAmt,
      SUM(CASE WHEN promotionFlag LIKE '%手工折扣%' AND quantity > 0 THEN 1 ELSE 0 END) AS manualDiscountCt
    FROM pos_sales
    WHERE saleTime BETWEEN ${startTime} AND ${endTime}
    GROUP BY transactionType, category, productName
  `;

  // === 应用层分组归类（纯数据整理，不改变数据） ===

  // 1. 支付分布
  const payDist: Record<string, number> = {};
  for (const r of rows) {
    const ch = classifyPaymentChannel(r.transactionType);
    payDist[ch] = (payDist[ch] || 0) + 1;
  }

  // 2. 品类矩阵
  const catMap = new Map<string, { revenue: number; qty: number; refundQty: number }>();
  for (const r of rows) {
    const c = catMap.get(r.category) || { revenue: 0, qty: 0, refundQty: 0 };
    c.revenue += Number(r.paid);
    c.qty += Number(r.qty);
    c.refundQty += Number(r.refundQty);
    catMap.set(r.category, c);
  }

  // 3. 单品聚合
  const prodMap = new Map<string, { name: string; category: string; revenue: number; profit: number; qty: number }>();
  for (const r of rows) {
    const p = prodMap.get(r.productName) || { name: r.productName, category: r.category, revenue: 0, profit: 0, qty: 0 };
    p.revenue += Number(r.paid);
    p.profit += Number(r.profit);
    p.qty += Number(r.qty);
    prodMap.set(r.productName, p);
  }

  // 4. 大盘跨所有行合并
  let totalGmv = 0, actualPaid = 0, totalProfit = 0, totalOrders = 0;
  let refundCount = 0, refundAmount = 0, manualDiscountCount = 0;
  for (const r of rows) {
    totalGmv += Number(r.gmv);
    actualPaid += Number(r.paid);
    totalProfit += Number(r.profit);
    totalOrders += (Number(r.qty) > 0 ? 1 : 0);
    refundCount += (Number(r.refundQty) > 0 ? 1 : 0);
    refundAmount += Number(r.refundAmt);
    manualDiscountCount += Number(r.manualDiscountCt);
  }

  return {
    timeRange: { startDate: startTime.toISOString(), endDate: endTime.toISOString() },
    summary: {
      totalGmv: round(totalGmv),
      actualPaid: round(actualPaid),
      totalProfit: round(totalProfit),
      avgMargin: actualPaid > 0 ? round((totalProfit / actualPaid) * 100) : 0,
      totalOrders,
      refundCount,
      refundAmount: round(refundAmount),
      refundRate: totalOrders + refundCount > 0 ? round((refundCount / (totalOrders + refundCount)) * 100) : 0,
      avgOrderValue: totalOrders > 0 ? round(actualPaid / totalOrders) : 0,
      manualDiscountRate: totalOrders > 0 ? round((manualDiscountCount / totalOrders) * 100) : 0,
    },
    paymentDistribution: payDist,
    categoryBreakdown: [...catMap.entries()].map(([category, d]) => ({
      category,
      revenue: round(d.revenue),
      quantity: d.qty,
      margin: d.revenue > 0 ? round(((d.revenue - (d.revenue - totalProfit * d.revenue / actualPaid)) / d.revenue) * 100) : 0,
      // ↑ 注：品类级 profit 从 PosSale.profit 直接取更准，此处伪代码为示意
      returnRate: d.qty + d.refundQty > 0 ? round((d.refundQty / (d.qty + d.refundQty)) * 100) : 0,
    })),
    starProducts: [...prodMap.values()]
      .sort((a, b) => b.profit - a.profit)
      .slice(0, 5)
      .map(p => ({ ...p, revenue: round(p.revenue), profit: round(p.profit) })),
    slowMovingProducts: [...prodMap.values()]
      .filter(p => p.qty > 0) // 排除净退货品
      .sort((a, b) => a.qty - b.qty)
      .slice(0, 5)
      .map(p => ({ name: p.name, category: p.category, revenue: round(p.revenue), quantity: p.qty })),
  };
}
```

### 2.4 编排层 — Prompt 升级

#### 2.4.1 现状

当前 System Prompt (`COMMERCIAL_RETAIL_PROMPT`) 是泛化的"文创零售专家"角色，没有广西规划馆的本土化知识。

#### 2.4.2 变化

将用户提供的详细业务知识融入 System Prompt。关键改动：

**新增 Domain Knowledge 段**（放在 Role 和 Task 之间）：

```
# Domain Knowledge（广西规划馆文创商城业务特征）
你必须基于以下业务事实进行分析，不可臆造：

1. 核心品类结构：
   - 非遗类：壮锦领带(≈238元)、壮锦双肩包(≈258元) — 高单价高毛利，周转较慢
   - 香氛/文创生活类：花卉系列·富桂擦手巾/桂花擦手巾(≈24.9元) — 低客单高频次，复购率极高
   - 酸野毛绒文创：五福娃娃(≈58元) — 年轻客群偏好，毛利中等
   - SLOW里系列：红包袋等 — 高频低价引流品

2. 结算客群画像：
   - "饭卡支付"占比极高 → 馆内职工、企事业团购、研学夏令营 → 偏好实用中低价文创
   - 微信/支付宝 → 散客/外地游客 → 对特色高价非遗有冲动消费倾向

3. 经营痛点：
   - 退货单直接侵蚀现金流，需定位高频退货单品
   - "手工折扣"占比偏高会系统性拉低整体毛利率
   - 饭卡高流量时段(11:30-13:30)与长尾滞销品空间冲突
```

**新增输出字段**（在原 JSON Schema 中追加）：

```
"decisionFramework": {
  "bundling": {
    "packageName": "非遗雅礼捆绑方案名称",
    "anchorProduct": "高单价非遗锚定商品名称",
    "fillerProduct": "高周转生活填充商品名称",
    "suggestedPrice": 建议捆绑价格,
    "savingsPercent": 比单买节省百分比,
    "rationale": "定价理由"
  },
  "crossSelling": {
    "triggerProduct": "触发商品名称（如五福娃娃）",
    "targetCategory": "引导品类名称（如香氛类）",
    "discountTiers": [
      { "threshold": 门槛金额, "discount": "优惠描述如'满58减5'" }
    ],
    "rationale": "交叉销售理由"
  },
  "slowMovingGovernance": {
    "targetProduct": "滞销品名称",
    "issue": "low_turnover | high_refund | both",
    "suggestedAction": "积分商城上架 | 线下前台专区 | 捆绑清仓 | 暂停采购",
    "detail": "具体操作说明"
  }
}
```

**旧字段保留**：`financialHealth` / `displayAndSpaceOptimization` / `pricingAndBundleStrategy` / `supplyChainControl` 四个维度不变，保证向后兼容。CMS 前端不升级也能正常渲染（忽略新增的 `decisionFramework` 字段）。

### 2.5 编排层 — 启发式降级增强

#### 2.5.1 现状

`getHeuristicFallback()` 已实现 4 维度的规则化降级（财务健康/陈列/定价/供应链）。三决策框架无降级。

#### 2.5.2 变化

在现有 `getHeuristicFallback` 的返回值中追加 `decisionFramework` 字段，规则如下：

```
bundling:
  anchorProduct ← abcMatrix 中 category 含"非遗"的最高 profit 单品
  fillerProduct ← abcMatrix 中 category 含"香氛"或"生活"的最高 quantity 单品
  suggestedPrice ← anchorProduct.price * 0.85（85折捆绑）
  rationale ← "规则引擎基于ABC矩阵自动匹配：A类非遗高毛利锚定品 + 高频生活填充品"

crossSelling:
  triggerProduct ← "五福娃娃"（硬编码默认，后续可从 promoElasticity 取最优触发品）
  targetCategory ← basketCorrelation 中与 "毛绒" 品类的最高共现品类
  discountTiers ← [{threshold:58, discount:"满58减5"}, {threshold:108, discount:"满108减12"}]

slowMovingGovernance:
  targetProduct ← slowMovingProducts[0].name（来自 summary 字段）
  issue ← refundAlerts 中该商品在列 ? "high_refund" : "low_turnover"
  suggestedAction ← refundAlerts 中在列 ? "暂停采购" : "积分商城上架"
```

### 2.6 挂载点清单

> 判据：删了它，feature 在用户/系统视角是否消失？

| # | 挂载点 | 说明 |
|---|--------|------|
| 1 | `retailEngine.calcAggregatedSummary()` | 新增算子的入口方法 |
| 2 | `retailEngine.getCompressedMatrix()` 中的 Promise.all 调用 | summary 算子的调用点 |
| 3 | `CompressedMatrix.summary` 字段 | 数据契约扩展 |
| 4 | `AIDiagnosisResultV2.decisionFramework` 字段 | AI 输出契约扩展 |
| 5 | `COMMERCIAL_RETAIL_PROMPT` 常量 | System Prompt 中的 Domain Knowledge + 新 JSON Schema |
| 6 | `getHeuristicFallback()` 函数返回值 | 三决策规则化降级 |

评价：6 个挂载点，集中在 2 个文件中（retail-engine.service.ts 和 retailDiagnosisService.ts），耦合集中可控。

### 2.7 推进策略

按 paradigm 维度切片，每步有独立退出信号：

```
Step 1: 新增 AggregatedSummary 类型定义
  文件：retail-engine.service.ts（类型区）
  退出：TypeScript 编译通过（npx tsc --noEmit）

Step 2: 实现 calcAggregatedSummary 算子
  文件：retail-engine.service.ts（方法区）
  退出：手动调用一次，返回完整 AggregatedSummary JSON

Step 3: 集成到 getCompressedMatrix
  文件：retail-engine.service.ts（getCompressedMatrix 方法）
  退出：GET /api/retail/matrix 返回含 summary 字段的完整矩阵

Step 4: 升级 System Prompt + JSON Schema
  文件：retailDiagnosisService.ts / retail-ai.controller.ts
  退出：DeepSeek 返回含 decisionFramework 的 JSON（或降级返回含 decisionFramework 的启发式结果）

Step 5: 扩展 getHeuristicFallback
  文件：retailDiagnosisService.ts / retail-ai.controller.ts
  退出：手动断网后 POST /api/retail/diagnosis，返回 source=fallback_heuristic + 含 decisionFramework

Step 6: （可选）新增 GET /api/retail/summary 端点
  文件：retail-ai.controller.ts
  退出：curl 返回独立 summary JSON
```

## 3. 验收契约

### 3.1 功能验收

| # | 验收项 | 输入/触发 | 期望可观察结果 |
|---|--------|----------|--------------|
| F1 | 算子输出正确 | `calcAggregatedSummary(start, end)` | 返回完整 AggregatedSummary，所有数值 > 0（有数据时） |
| F2 | 矩阵集成 | `GET /api/retail/matrix` | 响应含 `summary` 字段 |
| F3 | AI 三决策输出 | `POST /api/retail/diagnosis` (AI可用时) | `source=realtime_ai`，含 `decisionFramework.bundling/crossSelling/slowMovingGovernance` |
| F4 | 降级三决策输出 | `POST /api/retail/diagnosis` (AI不可用时) | `source=fallback_heuristic`，含三决策规则化结果 |
| F5 | 向后兼容 | CMS 前端请求 `POST /api/retail/diagnosis` | 原有 4 个维度字段不变，前端渲染正常 |
| F6 | 手工折扣统计 | 含 `promotionFlag='手工折扣'` 的 PosSale 数据 | `manualDiscountRate > 0` |

### 3.2 边界验收

| # | 验收项 | 条件 | 期望 |
|---|--------|------|------|
| B1 | 空数据 | 时间范围内 PosSale 无数据 | 返回全 0 的 summary，不抛异常 |
| B2 | 纯退货数据 | 时间范围内仅有 quantity < 0 的行 | totalGmv=0, actualPaid=0, refundCount>0 |
| B3 | Token 超限 | summary + 5个已有算子数据 > 8000 字符 | trimPayload 裁剪，优先保留 ABC 和 summary |
| B4 | 品类缺失 | 某品类只有退货无销售 | categoryBreakdown 中 returnRate=100%，quantity=0 |

### 3.3 明确不做（反向核对）

- ❌ 不新增数据库表或字段
- ❌ 不修改已有 5 个算子的计算逻辑
- ❌ 不引入 Gemini 或任何新 AI Provider
- ❌ 不在 User Message 中内嵌业务上下文（已在 System Prompt 中）
- ❌ 不修改 CMS 决策大屏的前端代码
- ❌ 不修改 uni-app 移动端页面

## 4. 部署影响

### 4.1 变更文件

| 文件 | 变更类型 | 影响范围 |
|------|---------|---------|
| `server/src/services/retail-engine.service.ts` | 新增方法 + 扩展类型 | 算子层 |
| `server/src/services/retailDiagnosisService.ts` | 替换常量 + 扩展函数 | Prompt + 降级层 |
| `server/src/controllers/retail-ai.controller.ts` | 替换常量 + 扩展函数 | Prompt + 降级层 |
| `server/src/config/retail-ai.config.ts` | 新增配置项 | 配置层 |
| （可选）`server/src/routes/retail-ai.ts` | 新增路由 | API层 |

### 4.2 回滚方案

- `calcAggregatedSummary` 独立方法 — 从 `getCompressedMatrix` 的 Promise.all 中移除即可回滚
- Prompt 和 Schema 在常量中 — 替换回旧版常量即可回滚
- 无数据库迁移 — 无需回滚数据

### 4.3 风险

- **promotionFlag 字段模糊匹配**：`LIKE '%手工折扣%'` 依赖 POS 导入数据的一致性。如果实际数据是 "手工折让" 或其他变体，会漏统计。减轻措施：在启发式降级中默认 `manualDiscountRate = 0`，不影响其他字段。
- **品类级 profit 推导**：PosSale 有 `profit` 字段但需确认其在 GROUP BY 后能否按品类正确求和。如果不能 → 从 `amount - cost` 推算。成本从 `originalPrice * (1 - profitRate/100)` 反推。
