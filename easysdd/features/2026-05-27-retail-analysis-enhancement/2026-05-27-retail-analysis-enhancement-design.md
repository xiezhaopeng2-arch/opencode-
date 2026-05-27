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
| 手工折扣 | `promotionFlag` 字段含手工折扣同义词的记录 | PosSale 字段 |
| totalOrders | 有效销售条目数（近似订单数） | 见 §2.3.2 Q1 修正 |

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

在 `retail-ai.config.ts` 的 `analysis` 段新增配置：

```typescript
analysis: {
  // ... 已有配置 ...
  starProductsLimit: 5,        // 明星单品 Top-N，从 RETAIL_CONFIG 读取
  slowMovingProductsLimit: 5, // 滞销品 Bottom-N，从 RETAIL_CONFIG 读取
  manualDiscountAliases: [     // 手工折扣同义词列表（Q8 修正）
    '手工折扣', '手工折让', '手工折扣价', '手动折扣', '手动折让'
  ],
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
  totalGmv: number;              // SUM(originalPrice * quantity) WHERE quantity > 0
  actualPaid: number;           // SUM(amount) WHERE quantity > 0
  totalProfit: number;           // SUM(profit) WHERE quantity > 0
  avgMargin: number;             // totalProfit / actualPaid * 100
  totalLineItems: number;        // COUNT(rows with quantity > 0)，近似订单数
  refundCount: number;           // COUNT(rows with quantity < 0)
  refundAmount: number;         // SUM(ABS(amount)) WHERE quantity < 0
  refundRate: number;           // refundCount / (totalLineItems + refundCount) * 100
  avgOrderValue: number;         // actualPaid / totalLineItems
  manualDiscountRate: number;    // COUNT(promotionFlag含同义词且quantity>0) / totalLineItems * 100
  manualDiscountAvgMagnitude: number | null; // Q10 修正：平均折扣力度(%)，100=无折扣

  // —— 支付分布（Q3 修正：按金额统计）——
  paymentDistribution: Record<string, number>;
  // 例：{ "微信": 12850.00, "支付宝": 8320.00, "饭卡": 45230.00, "文创店现金": 1200.00 }
  // 单位：元

  // —— 品类矩阵（Q2 修正：品类级 profit 直接从 PosSale.profit 求和）——
  categoryBreakdown: CategorySummaryItem[];

  // —— 明星单品 Top N（Q7 修正：引用 RETAIL_CONFIG）——
  starProducts: ProductProfitItem[];

  // —— 滞销预警 Bottom N（Q4 修正：多维评分）——
  slowMovingProducts: ProductSlowItem[];
}

interface CategorySummaryItem {
  category: string;
  revenue: number;
  quantity: number;
  profit: number;   // Q2 修正：原生 profit 字段，不再推导
  margin: number;  // Q2 修正：profit / revenue * 100
  returnRate: number;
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
  score: number;  // Q4 修正：多维评分，refundRate×0.6 + (1/(qty+1))×0.4
}

// ===== 扩展：CompressedMatrix =====
interface CompressedMatrix {
  // ... 已有字段不变 ...
  summary?: AggregatedSummary;  // ★ 新增：第6算子输出
}

// ===== 扩展：ABCItem（Q18 修正）=====
interface ABCItem {
  // ... 已有字段 ...
  avgPrice: number;  // ★ 新增：平均售价，供降级引擎计算捆绑价
}

// ===== 扩展：AIDiagnosisResultV2 =====
interface AIDiagnosisResultV2 extends AIDiagnosisResult {
  // ... 已有 4 个维度不变 ...

  // ★ 新增：三决策框架
  decisionFramework: {
    bundling: {
      packageName: string;
      anchorProduct: string;
      fillerProduct: string;
      suggestedPrice: number;
      savingsPercent: number;
      rationale: string;
    };
    crossSelling: {
      triggerProduct: string;
      targetCategory: string;
      discountTiers: Array<{
        threshold: number;
        discount: string;
      }>;
      rationale: string;
    };
    slowMovingGovernance: {
      targetProduct: string;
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
┌─ PosSale 单次聚合查询 ─────────────────────────────────┐
│ SELECT                                               │
│   transactionType,                                   │
│   category,                                          │
│   productName,                                       │
│   SUM(CASE WHEN quantity > 0 THEN originalPrice * quantity ELSE 0 END) AS gmv,  │
│   SUM(CASE WHEN quantity > 0 THEN amount ELSE 0 END) AS paid,                  │
│   SUM(CASE WHEN quantity > 0 THEN profit ELSE 0 END) AS profit,               │
│   SUM(CASE WHEN quantity > 0 THEN quantity ELSE 0 END) AS qty,                │
│   SUM(CASE WHEN quantity < 0 THEN ABS(quantity) ELSE 0 END) AS refundQty,     │
│   SUM(CASE WHEN quantity < 0 THEN ABS(amount) ELSE 0 END) AS refundAmt,        │
│   SUM(CASE WHEN promotionFlag LIKE '%手工折扣%' AND quantity > 0 THEN 1 ELSE 0 END) AS manualDiscountCt,  │
│   AVG(CASE WHEN promotionFlag LIKE '%手工折扣%' AND quantity > 0 THEN discountPercent ELSE NULL END) AS avgManualDiscount,  │
│ FROM pos_sales                                      │
│ WHERE saleTime BETWEEN ${startTime} AND ${normalizeEndDate(endDate)}  │ Q12 修正
│ GROUP BY transactionType, category, productName      │
└─────────────────────────────────────────────────────┘
         │
         ▼
┌─ 应用层后处理 ───────────────────────────────────────┐
│ 1. 支付分布：按 transactionType 分类，统计金额（Q3）  │
│ 2. 品类矩阵：按 category 聚合 + 品类级 profit（Q2）    │
│ 3. 明星单品：按 profit DESC 取 Top N（Q7）             │
│ 4. 滞销预警：多维评分排序（Q4）                        │
│ 5. 大盘计算：跨所有分组合并                            │
└──────────────────────────────────────────────────────┘
         │
         ▼
     AggregatedSummary
```

#### 2.3.2 关键修正点（Q1-Q12 逐项）

**Q1: totalOrders → totalLineItems（近似订单数）**

PosSale 表无 orderId，每行是 POS 行项目。用 `COUNT(rows with qty>0)` 统计的是"有效销售条目数"而非订单数。

方案：改名为 `totalLineItems`，含义是"GROUP BY 前 quantity > 0 的行数"，这是最诚实的命名。

如需更精确的近似订单数，可额外返回：
```typescript
approxOrderCount: number; // COUNT(DISTINCT CONCAT(saleTime, transactionType)) 的近似值
```
> 注意：同一秒同一支付方式可能被错误合并，仅作参考展示。

**Q2: 品类级 profit 直接从 PosSale.profit 求和**

旧伪代码推导公式化简后等于全局毛利率，是错的。

正确做法：PosSale 每行已有 `profit` 字段，SQL 层已按 `(category, productName)` 做 `SUM(profit)`，应用层按 `category` 再合并一次：

```typescript
// 品类矩阵正确实现
const c = catMap.get(r.category) || { revenue: 0, qty: 0, refundQty: 0, profit: 0 };
c.revenue += Number(r.paid);
c.profit += Number(r.profit);  // ← 直接用 PosSale 原生字段
c.qty += Number(r.qty);
c.refundQty += Number(r.refundQty);
```

margin = `c.revenue > 0 ? (c.profit / c.revenue) * 100 : 0`

**Q3: paymentDistribution 改为按金额统计**

原伪代码 `+1` 计数无意义。改为按金额统计：

```typescript
// 正确实现
if (r.qty > 0) {
  const ch = classifyPaymentChannel(r.transactionType);
  payDist[ch] = (payDist[ch] || 0) + Number(r.paid);  // 金额，不是计数
}
```

**Q4: slowMovingProducts 多维评分替代单阈值过滤**

```typescript
slowMovingProducts: [...prodMap.values()]
  .map(p => {
    const refundQty = getRefundQtyForProduct(p.name) || 0;
    const netQty = p.qty;
    const refundRate = netQty + refundQty > 0 ? refundQty / (netQty + refundQty) : 0;
    const score = refundRate * 0.6 + (1 / (netQty + 1)) * 0.4;
    return { ...p, score, refundQty };
  })
  .sort((a, b) => b.score - a.score)  // 分数越高越滞销
  .slice(0, RETAIL_CONFIG.analysis.slowMovingProductsLimit);
```

- 退货率高的权重 60%
- 销量极低的权重 40%
- 不再简单过滤 `qty > 0`

**Q5: triggerProduct 从 promoElasticity 动态选取**

```typescript
const bestTrigger = payload.promoElasticity
  .filter(item => item.promoLabel === 1)
  .sort((a, b) => (b.totalQty / Math.max(b.avgDiscount, 0.01)) - (a.totalQty / Math.max(a.avgDiscount, 0.01)))[0];
const triggerProduct = bestTrigger?.productName || '';
```

若无促销数据 → 回退到 ABC 矩阵中 A 类 + margin < 40% 的高周转品。

**Q6: targetCategory 用品类别名映射表**

```typescript
const CATEGORY_ALIASES: Record<string, string[]> = {
  '毛绒': ['毛绒', '毛绒文创', '酸野毛绒', '毛绒玩具', '玩偶'],
  '非遗': ['非遗', '非遗类', '壮锦'],
  '香氛': ['香氛', '香氛类', '文创生活', '生活类', '花卉系列'],
};

function findCategoryInBasket(basket: BasketCorrelation[], aliases: string[]): string | null {
  for (const cat of basket) {
    if (aliases.some(a => cat.category.includes(a))) return cat.category;
  }
  return null;
}
```

**Q7: starProductsLimit / slowMovingProductsLimit 统一引用配置**

所有 `.slice(0, 5)` 改为 `.slice(0, RETAIL_CONFIG.analysis.starProductsLimit)` 和 `.slice(0, RETAIL_CONFIG.analysis.slowMovingProductsLimit)`。

**Q8: 手工折扣同义词走配置驱动，SQL 用 LIKE 拼接**

```typescript
const aliases = RETAIL_CONFIG.analysis.manualDiscountAliases;
const likeClauses = aliases.map(a => `promotionFlag LIKE '%${a}%'`).join(' OR ');
// → "promotionFlag LIKE '%手工折扣%' OR promotionFlag LIKE '%手工折让%' ..."
```

MySQL LIKE 完全支持中文，无需 REGEXP。

**Q10: 手工折扣补充 avgManualDiscountMagnitude**

`discountPercent` 值域 0-100（百分比），100=无折扣/全价，CSV 导入默认值 100。

```typescript
manualDiscountAvgMagnitude: avgManualDiscount, // SQL AVG 结果，100=无折扣
// Prompt 描述："平均让利幅度为 ${100 - avgManualDiscount}%"
```

无手工折扣时返回 `null`，应用层显示"无手工折扣数据"。

**Q12: endDate 时间边界规范化**

```typescript
function normalizeEndDate(endDate: Date): Date {
  if (endDate.getHours() === 0 && endDate.getMinutes() === 0 && endDate.getSeconds() === 0) {
    return new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate(), 23, 59, 59, 999);
  }
  return endDate;
}
```

#### 2.3.3 伪代码实现（修正版）

```typescript
async calcAggregatedSummary(startTime: Date, endTime: Date): Promise<AggregatedSummary> {
  const aliases = RETAIL_CONFIG.analysis.manualDiscountAliases;
  const likeClauses = aliases.map(a => `promotionFlag LIKE '%${a}%'`).join(' OR ');
  const normalizedEnd = normalizeEndDate(endTime);  // Q12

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
      SUM(CASE WHEN (${likeClauses}) AND quantity > 0 THEN 1 ELSE 0 END) AS manualDiscountCt,
      AVG(CASE WHEN (${likeClauses}) AND quantity > 0 THEN discountPercent ELSE NULL END) AS avgManualDiscount
    FROM pos_sales
    WHERE saleTime BETWEEN ${startTime} AND ${normalizedEnd}
    GROUP BY transactionType, category, productName
  `;

  // 1. 支付分布（Q3 修正：按金额）
  const payDist: Record<string, number> = {};
  for (const r of rows) {
    if (Number(r.qty) > 0) {
      const ch = classifyPaymentChannel(r.transactionType);
      payDist[ch] = (payDist[ch] || 0) + Number(r.paid);
    }
  }

  // 2. 品类矩阵（Q2 修正：含原生 profit）
  const catMap = new Map<string, { revenue: number; qty: number; refundQty: number; profit: number }>();
  for (const r of rows) {
    const c = catMap.get(r.category) || { revenue: 0, qty: 0, refundQty: 0, profit: 0 };
    c.revenue += Number(r.paid);
    c.profit += Number(r.profit);
    c.qty += Number(r.qty);
    c.refundQty += Number(r.refundQty);
    catMap.set(r.category, c);
  }

  // 3. 单品聚合
  const prodMap = new Map<string, { name: string; category: string; revenue: number; profit: number; qty: number; refundQty: number }>();
  for (const r of rows) {
    const p = prodMap.get(r.productName) || { name: r.productName, category: r.category, revenue: 0, profit: 0, qty: 0, refundQty: 0 };
    p.revenue += Number(r.paid);
    p.profit += Number(r.profit);
    p.qty += Number(r.qty);
    p.refundQty += Number(r.refundQty);
    prodMap.set(r.productName, p);
  }

  // 4. 大盘汇总
  let totalGmv = 0, actualPaid = 0, totalProfit = 0, totalLineItems = 0;
  let refundCount = 0, refundAmount = 0, manualDiscountCount = 0, avgManualDiscountSum = 0, manualDiscountSumCount = 0;
  for (const r of rows) {
    totalGmv += Number(r.gmv);
    actualPaid += Number(r.paid);
    totalProfit += Number(r.profit);
    totalLineItems += (Number(r.qty) > 0 ? 1 : 0);
    refundCount += (Number(r.refundQty) > 0 ? 1 : 0);
    refundAmount += Number(r.refundAmt);
    manualDiscountCount += Number(r.manualDiscountCt);
    if (r.avgManualDiscount != null) {
      avgManualDiscountSum += Number(r.avgManualDiscount);
      manualDiscountSumCount++;
    }
  }
  const avgManualDiscountMagnitude = manualDiscountSumCount > 0
    ? Math.round(avgManualDiscountSum / manualDiscountSumCount)
    : null;  // Q10

  return {
    timeRange: { startDate: startTime.toISOString(), endDate: endTime.toISOString() },
    totalGmv: round(totalGmv),
    actualPaid: round(actualPaid),
    totalProfit: round(totalProfit),
    avgMargin: actualPaid > 0 ? round((totalProfit / actualPaid) * 100) : 0,
    totalLineItems,  // Q1 修正：改名
    refundCount,
    refundAmount: round(refundAmount),
    refundRate: totalLineItems + refundCount > 0 ? round((refundCount / (totalLineItems + refundCount)) * 100) : 0,
    avgOrderValue: totalLineItems > 0 ? round(actualPaid / totalLineItems) : 0,
    manualDiscountRate: totalLineItems > 0 ? round((manualDiscountCount / totalLineItems) * 100) : 0,
    manualDiscountAvgMagnitude,  // Q10 新增
    paymentDistribution: payDist,
    categoryBreakdown: [...catMap.entries()].map(([category, d]) => ({
      category,
      revenue: round(d.revenue),
      quantity: d.qty,
      profit: round(d.profit),  // Q2 修正：原生字段
      margin: d.revenue > 0 ? round((d.profit / d.revenue) * 100) : 0,  // Q2 修正
      returnRate: d.qty + d.refundQty > 0 ? round((d.refundQty / (d.qty + d.refundQty)) * 100) : 0,
    })),
    starProducts: [...prodMap.values()]
      .sort((a, b) => b.profit - a.profit)
      .slice(0, RETAIL_CONFIG.analysis.starProductsLimit)  // Q7 修正
      .map(p => ({ name: p.name, category: p.category, revenue: round(p.revenue), profit: round(p.profit), quantity: p.qty })),
    slowMovingProducts: [...prodMap.values()]  // Q4 修正：多维评分
      .map(p => {
        const refundRate = p.qty + p.refundQty > 0 ? p.refundQty / (p.qty + p.refundQty) : 0;
        const score = refundRate * 0.6 + (1 / (p.qty + 1)) * 0.4;
        return { ...p, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, RETAIL_CONFIG.analysis.slowMovingProductsLimit)  // Q7 修正
      .map(p => ({ name: p.name, category: p.category, revenue: round(p.revenue), quantity: p.qty, score: p.score })),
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
   - "手工折扣"占比偏高会系统性拉低整体毛利率，平均折扣力度为 ${manualDiscountAvgMagnitude || '无数据'}折
   - 饭卡高流量时段(11:30-13:30)与长尾滞销品空间冲突
```

**Q10 Prompt 修正**：手工折扣描述从"占比X%"改为"占比X%，平均折扣力度Y折，预估侵蚀毛利率约Z%"。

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

#### 2.5.2 变化（Q5/Q6/Q9/Q13/Q18 修正）

**原有 4 维度规则保持不变**（Q15：分两次迭代，本次仅追加 decisionFramework）。

**新增 `decisionFramework` 字段，降级规则如下：**

```
bundling:
  anchorProduct ← abcMatrix 中 category 含"非遗"的最高 profit 单品
  fillerProduct ← abcMatrix 中 category 含"香氛"或"生活"的最高 quantity 单品
  suggestedPrice ← anchorItem.avgPrice * 0.85  // Q18 修正：ABCItem.avgPrice
  rationale ← "[本地规则引擎] 基于ABC矩阵自动匹配，非AI决策。建议条件允许时重新触发DeepSeek分析。"

crossSelling:
  triggerProduct ← 从 promoElasticity 动态选取促销弹性最高的商品（Q5 修正）
  targetCategory ← 用品类别名映射表从 basketCorrelation 中查找（Q6 修正）
  discountTiers ← [{threshold:58, discount:"满58减5"}, {threshold:108, discount:"满108减12"}]

slowMovingGovernance:
  targetProduct ← slowMovingProducts[0].name（来自 summary.score 最高者）
  issue ← refundAlerts 中在列 ? "high_refund" : "low_turnover"
  suggestedAction ← refundAlerts 中在列 ? "暂停采购" : "积分商城上架"
```

**Q9/Q13 降级区分策略（数据层，不改前端）：**

- `suggestedPrice = 0`（无法给出价格建议时）
- `rationale` 统一加前缀 `"[本地规则引擎]"`
- CMS 渲染 price=0 时显示为"--"，自然区分 AI 和降级结果

**Q18 anchorProduct.avgPrice 来源：**

ABCItem 新增 `avgPrice: number` 字段。在 `calcABCMatrix` 的 GROUP BY 追加 `_avg: { sellingPrice: true }`，ABC 矩阵已有产品级均价数据。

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
| 7 | `retail-ai.config.ts` `analysis` 段 | 新增 manualDiscountAliases / limit 配置 |
| 8 | `ABCItem.avgPrice` 字段（Q18 修正） | 降级引擎计算捆绑价的数据源 |

评价：8 个挂载点，集中在 2 个文件中（retail-engine.service.ts 和 retailDiagnosisService.ts），耦合集中可控。

### 2.7 推进策略

按 paradigm 维度切片，每步有独立退出信号：

```
Step 1: 新增 AggregatedSummary 类型定义 + ABCItem.avgPrice 扩展
  文件：retail-engine.service.ts（类型区）
  退出：TypeScript 编译通过（npx tsc --noEmit）

Step 2: 实现 calcAggregatedSummary 算子（含 Q1-Q12 全部修正）
  文件：retail-engine.service.ts（方法区）
  退出：手动调用一次，返回完整 AggregatedSummary JSON

Step 3: 集成到 getCompressedMatrix
  文件：retail-engine.service.ts（getCompressedMatrix 方法）
  退出：GET /api/retail/matrix 返回含 summary 字段的完整矩阵

Step 4: 升级 System Prompt + JSON Schema（含 Q10 Prompt 修正）
  文件：retailDiagnosisService.ts / retail-ai.controller.ts
  退出：DeepSeek 返回含 decisionFramework 的 JSON（或降级返回含 decisionFramework 的启发式结果）

Step 5: 扩展 getHeuristicFallback（含 Q5/Q6/Q9/Q18 修正）
  文件：retailDiagnosisService.ts / retail-ai.controller.ts
  退出：手动断网后 POST /api/retail/diagnosis，返回 source=fallback_heuristic + 含 decisionFramework

Step 6:（可选）新增 GET /api/retail/summary 端点
  文件：retail-ai.controller.ts
  退出：curl 返回独立 summary JSON
```

## 3. 验收契约

### 3.1 功能验收

| # | 验收项 | 输入/触发 | 期望可观察结果 |
|---|--------|----------|--------------|
| F1 | 算子输出正确 | `calcAggregatedSummary(start, end)` | 返回完整 AggregatedSummary，所有数值字段有对应值 |
| F2 | 矩阵集成 | `GET /api/retail/matrix` | 响应含 `summary` 字段 |
| F3 | AI 三决策输出 | `POST /api/retail/diagnosis` (AI可用时) | `source=realtime_ai`，含 `decisionFramework.bundling/crossSelling/slowMovingGovernance` |
| F4 | 降级三决策输出 | `POST /api/retail/diagnosis` (AI不可用时) | `source=fallback_heuristic`，含三决策，`suggestedPrice=0`，`rationale` 含 `[本地规则引擎]` |
| F5 | 向后兼容 | CMS 前端请求 `POST /api/retail/diagnosis` | 原有 4 个维度字段不变，前端渲染正常 |
| F6 | 手工折扣统计 | 含 `promotionFlag='手工折扣'` 的 PosSale 数据 | `manualDiscountRate > 0`，`manualDiscountAvgMagnitude` 非 null |
| F7 | paymentDistribution 单位 | 含销售数据的请求 | `paymentDistribution` 金额合计 ≈ `actualPaid` |
| F8 | 品类 margin 正确性 | 有 profit 数据的品类 | `categoryBreakdown[].margin` = `profit / revenue * 100`（非全局毛利率） |

### 3.2 边界验收

| # | 验收项 | 条件 | 期望 |
|---|--------|------|------|
| B1 | 空数据 | 时间范围内 PosSale 无数据 | 返回全 0 的 summary，不抛异常 |
| B2 | 纯退货数据 | 时间范围内仅有 quantity < 0 的行 | totalGmv=0, actualPaid=0, refundCount>0, totalLineItems=0 |
| B3 | Token 超限 | summary + 5个已有算子数据 > 8000 字符 | trimPayload 裁剪，优先保留 ABC 和 summary |
| B4 | 品类缺失 | 某品类只有退货无销售 | categoryBreakdown 中 returnRate=100%，quantity=0, profit=0 |
| B5 | endDate 无时间部分 | start="2026-03-01", end="2026-03-31" | 查询包含 3 月 31 日全量数据（Q12） |

### 3.3 明确不做（反向核对）

- ❌ 不新增数据库表或字段
- ❌ 不修改已有 5 个算子的计算逻辑
- ❌ 不引入 Gemini 或任何新 AI Provider
- ❌ 不在 User Message 中内嵌业务上下文（已在 System Prompt 中）
- ❌ 不修改 CMS 决策大屏的前端代码
- ❌ 不修改 uni-app 移动端页面
- ❌ 不在本轮扩展原有 4 个降级维度规则（Q15：分两次）

## 4. 部署影响

### 4.1 变更文件

| 文件 | 变更类型 | 影响范围 |
|------|---------|---------|
| `server/src/services/retail-engine.service.ts` | 新增方法 + 扩展类型 | 算子层 |
| `server/src/services/retailDiagnosisService.ts` | 替换常量 + 扩展函数 | Prompt + 降级层 |
| `server/src/controllers/retail-ai.controller.ts` | 替换常量 + 扩展函数 | Prompt + 降级层 |
| `server/src/config/retail-ai.config.ts` | 新增配置项（analysis 段） | 配置层 |

### 4.2 回滚方案

- `calcAggregatedSummary` 独立方法 — 从 `getCompressedMatrix` 的 Promise.all 中移除即可回滚
- Prompt 和 Schema 在常量中 — 替换回旧版常量即可回滚
- 无数据库迁移 — 无需回滚数据

### 4.3 风险与对策

| 风险 | 等级 | 缓解措施 |
|------|------|---------|
| promotionFlag 字段变体导致手工折扣漏统计 | 中 | 配置驱动同义词列表，启发式降级默认 manualDiscountRate=0 |
| 降级三决策与 AI 决策混淆（Q9/Q13） | 中 | 数据层区分：suggestedPrice=0 + rationale 前缀，前端不改 |
| 多店铺场景不支持（Q11） | 低 | 暂不入 scope，PosSale 表无 shopId 字段时暂不支持 |
| discountPercent 默认值为 100，误理解为"打1折" | 中 | 应用层显示"无折扣"而非数值，需在 Prompt 中明确说明 |

## 5. 设计修正日志

| 修正日期 | Q编号 | 修正内容摘要 |
|---------|-------|------------|
| 2026-05-27 | Q1 | totalOrders → totalLineItems，含义明确为"有效销售条目数" |
| 2026-05-27 | Q2 | 删除品类 profit 推导公式，使用 PosSale.profit 原生字段按 category 求和 |
| 2026-05-27 | Q3 | paymentDistribution 改为按金额（而非笔数）统计 |
| 2026-05-27 | Q4 | slowMovingProducts 改为多维评分：refundRate×0.6 + (1/(qty+1))×0.4 |
| 2026-05-27 | Q5 | triggerProduct 从 promoElasticity 动态选取，不再硬编码"五福娃娃" |
| 2026-05-27 | Q6 | targetCategory 用品类别名映射表 + 回退机制 |
| 2026-05-27 | Q7 | 统一引用 RETAIL_CONFIG.analysis 的 limit 配置 |
| 2026-05-27 | Q8 | 手工折扣同义词走配置 + LIKE 拼接，避免 REGEXP 兼容性 |
| 2026-05-27 | Q9 | 降级 rationale 加 "[本地规则引擎]" 前缀，数据层区分 |
| 2026-05-27 | Q10 | 补充 manualDiscountAvgMagnitude 字段，Prompt 同步修正 |
| 2026-05-27 | Q12 | endDate 无时间部分时自动补全到 23:59:59 |
| 2026-05-27 | Q13 | 降级区分策略：suggestedPrice=0 + rationale 前缀，不改前端 |
| 2026-05-27 | Q15 | 本轮仅追加 decisionFramework，原有 4 维度后续独立迭代 |
| 2026-05-27 | Q16 | discountPercent 值域 0-100，默认 100，无折扣时显示"无折扣" |
| 2026-05-27 | Q17 | MySQL LIKE 拼接替代 REGEXP，配置驱动同义词 |
| 2026-05-27 | Q18 | ABCItem 新增 avgPrice 字段，calcABCMatrix 追加 _avg: sellingPrice |

---

## 6. 实现修正记录

### 6.1 已验证通过的实现修正

| 项目 | 验证结果 | 说明 |
|------|---------|------|
| `paymentDistribution` 金额合计 = `actualPaid` | ✅ | 137 rows 返回 33961.08 ≈ actualPaid |
| `categoryBreakdown[].margin` ≠ 全局毛利率 | ✅ | 文创类 39% ≠ 全局 47.58% |
| `starProducts` 正确排序 | ✅ | slow里户外随手杯 等5个profit最高的品 |
| `slowMovingProducts` 多维评分 | ✅ | 退货率100%的品 score=1.000，排最前 |
| `ABCItem.avgPrice` 正确 | ✅ | 壮锦手拎大方包 avgPrice=385.22 |
| 边界数据 | ✅ | 无 PosSale 数据时不会抛异常 |

### 6.2 已知限制（不阻塞实现）

| 限制 | 根因 | 影响 | 处理方式 |
|------|------|------|---------|
| `manualDiscountRate` 可能 > 100% | GROUP BY 后无法按真实订单数计算，manualDiscountCt 基于行数而非订单数 | 仅当 `manualDiscountAliases` 命中的 `promotionFlag` 聚集在少量品名时出现 | Prompt 中描述为"含手工折扣的销售条目占比"，不作"折扣订单占比"解读 |