# 商业推演与自动化执行 Agent（Commercial Strategy Agent）部署与集成技术白皮书

> **版本**: 1.0.0  
> **状态**: Plan / Draft  
> **适用范围**: `creative-mall-server` 后端服务  
> **数据依赖**: `scripts/data/cleaned_data.json`（历史数据静态资产），实时 MySQL + Redis  
> **关联服务**: Koa 中间件链 / Prisma ORM / ioredis / node-cron / 营销模块 / 状态机模块  

---

## 目录

1. [系统概述与架构总览](#1-系统概述与架构总览)
2. [Agent 运行时架构](#2-agent-运行时架构)
3. [数据管道与特征工程](#3-数据管道与特征工程)
4. [推演引擎核心](#4-推演引擎核心)
5. [动作执行与 Guardrails 安全风控](#5-动作执行与-guardrails-安全风控)
6. [集成接口与契约](#6-集成接口与契约)
7. [部署与运维](#7-部署与运维)
8. [监控与可观测性](#8-监控与可观测性)
9. [安全与合规](#9-安全与合规)
10. [实施路线图](#10-实施路线图)
11. [附录：数据模型扩展](#11-附录数据模型扩展)

---

## 1. 系统概述与架构总览

### 1.1 定位与职责

**Commercial Strategy Agent（CSA）** 是部署在 `creative-mall-server` 中的一个常驻后台 Agent，以推演引擎为核心，周期性摄取线上运行时数据与离线历史数据资产，输出商业策略建议并在 Guardrails 保护下执行可控自动化动作。

### 1.2 核心能力矩阵

| 能力域 | 描述 | 数据源 | 执行方式 |
|--------|------|--------|---------|
| **品类洞察** | 品类销售额/毛利/孤岛率分析，识别高潜力品类与衰退品类 | `cleaned_data.json` + `OrderItem` + `Product` | 推演报告 |
| **时段优化** | 14:00-15:00 等高客流低转化时段的精准促销推荐 | `PosSale` 时序数据 | 自动创建限时促销 |
| **定价诊断** | 商品毛利率异常检测，折扣深度合理性评估 | `Product.price` vs `PosSale.sellingPrice` | 预警+建议 |
| **库存推演** | 安全库存水位、滞销品清理建议 | `Product.stock` + `OrderItem` | 预警推送 |
| **用户价值分层** | 基于 LTV 的 RFM 分析与推荐营销动作 | `Order` + `UserPoints` | 定向优惠券发放 |
| **活动效果归因** | 促销/秒杀/拼团 ROI 自动计算与对比 | `Promotion` + `OrderItem` | 推演报告 |

### 1.3 架构总览（分层模型）

```
┌──────────────────────────────────────────────────────────────────┐
│                    API / WebSocket 接入层                         │
│     GET /api/strategy/report   POST /api/strategy/execute         │
│     WS  /api/strategy/events                                     │
├──────────────────────────────────────────────────────────────────┤
│                    Agent 编排层                                   │
│  ┌──────────┐  ┌──────────────┐  ┌───────────────────────────┐   │
│  │ Scheduler│  │ Event Trigger│  │ On-Demand API Handler     │   │
│  │ (cron)   │  │ (Webhook)    │  │                           │   │
│  └────┬─────┘  └──────┬───────┘  └───────────┬───────────────┘   │
│       └───────────────┼───────────────────────┘                   │
│                       ▼                                           │
│              ┌──────────────────┐                                 │
│              │  Agent 主循环    │                                 │
│              │  (StrategyLoop)  │                                 │
│              └────────┬─────────┘                                 │
├───────────────────────┼──────────────────────────────────────────┤
│         ┌─────────────┼─────────────┐                             │
│         ▼             ▼             ▼                             │
│  ┌────────────┐ ┌──────────┐ ┌──────────────┐                    │
│  │ 推演引擎   │ │ 验证层   │ │ 动作执行器   │                    │
│  │ (Phase 1) │→│ (Phase 2)│→│ (Phase 3)    │                    │
│  │ 策略生成   │ │ Guardrails│ │ 可控执行     │                    │
│  └────────────┘ └──────────┘ └──────────────┘                    │
├──────────────────────────────────────────────────────────────────┤
│                    数据层                                         │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────┐      │
│  │ Redis Cache  │  │ Prisma ORM   │  │ cleaned_data.json  │      │
│  │ (策略缓存)   │  │ (MySQL)      │  │ (静态资产加载)     │      │
│  └──────────────┘  └──────────────┘  └────────────────────┘      │
└──────────────────────────────────────────────────────────────────┘
```

### 1.4 设计原则

| 原则 | 说明 |
|------|------|
| **推演与执行分离** | 推演引擎只生成策略建议（Phase 1），验证层（Phase 2）打分分级，执行器（Phase 3）只在特定级别以上自动执行 | 
| **所有动作可回滚** | 每个自动化动作都产生完整审计轨迹，支持人工一键回滚 |
| **最低权限原则** | Agent 的动作执行器只访问完成策略所需的极简 API 集，且有独立鉴权 Key |
| **渐进式部署** | 先旁路模式（仅报告），再开启有限自动，最终完全自动 |

---

## 2. Agent 运行时架构

### 2.1 文件布局

```
creative-mall-server/src/
├── agent/                              # Agent 根目录（新建）
│   ├── index.ts                        # Agent 模块入口（导出所有顶层 API）
│   ├── StrategyAgent.ts                # Agent 主类 - 编排三阶段主循环
│   │
│   ├── engine/                         # 推演引擎目录
│   │   ├── StrategyEngine.ts           # 引擎主入口
│   │   ├── analyzers/                  # 分析器（单维度分析单元）
│   │   │   ├── CategoryAnalyzer.ts     # 品类分析器
│   │   │   ├── TimeSlotAnalyzer.ts     # 时段分析器
│   │   │   ├── PricingAnalyzer.ts      # 定价分析器
│   │   │   ├── InventoryAnalyzer.ts    # 库存分析器
│   │   │   └── UserValueAnalyzer.ts    # 用户价值分析器
│   │   ├── reporters/                  # 推演产出格式化
│   │   │   ├── InsightReport.ts        # 洞察报告生成
│   │   │   └── ActionProposal.ts       # 行动提案生成
│   │   └── models/                     # 内部数据模型
│   │       └── types.ts                # 推演类型定义
│   │
│   ├── guardrails/                     # 验证与风控层
│   │   ├── GuardrailsValidator.ts      # 验证主逻辑
│   │   ├── rules/                      # 验证规则集
│   │   │   ├── PriceRule.ts            # 定价变更红线和黄线
│   │   │   ├── PromotionRule.ts        # 促销叠加风险检测
│   │   │   ├── InventoryRule.ts        # 库存安全边界
│   │   │   └── UserImpactRule.ts       # 用户感知风险（过度营销检测）
│   │   └── RiskScorer.ts              # 风险评分与分级
│   │
│   ├── executor/                       # 动作执行器
│   │   ├── ActionExecutor.ts           # 执行器主入口
│   │   ├── handlers/                   # 具体动作处理器
│   │   │   ├── PriceChangeHandler.ts   # 调价处理器
│   │   │   ├── PromotionCreateHandler.ts  # 创建促销处理器
│   │   │   ├── CouponDispatchHandler.ts   # 优惠券发放处理器
│   │   │   └── NotificationHandler.ts     # 消息通知处理器
│   │   └── RollbackManager.ts          # 回滚管理器
│   │
│   ├── loader/                         # 数据加载
│   │   ├── HistoricalDataLoader.ts     # 加载 cleaned_data.json 静态资产
│   │   ├── LiveDataCollector.ts        # 实时数据收集（DB查询）
│   │   └── DataPipeline.ts            # 数据管道编排
│   │
│   ├── scheduler/                      # 定时调度
│   │   ├── AgentScheduler.ts           # Agent 定时任务注册
│   │   └── schedules.ts               # 调度配置常量
│   │
│   ├── routes/                         # Agent 专属路由
│   │   ├── report.ts                   # 推演报告查询
│   │   ├── execute.ts                  # 手动执行动作
│   │   └── history.ts                  # 执行历史查询
│   │
│   └── __tests__/                      # 单元测试
│       ├── engine.test.ts
│       ├── guardrails.test.ts
│       └── executor.test.ts
│
├── types/agent.ts                      # 新增 Agent 全局类型
```

### 2.2 Agent 主循环（`StrategyAgent.ts`）

```typescript
// 伪代码描述 Agent.run() 的主循环结构
class StrategyAgent {
  async run(): Promise<StrategyReport> {
    // Phase 1: 数据收集与推演
    const context = await this.dataPipeline.collect();
    const proposals = await this.strategyEngine.analyze(context);
    
    // Phase 2: 验证与风险分级
    const validated = await this.guardrails.evaluate(proposals);
    
    // Phase 3: 执行高可信动作 + 记录中/低可信建议
    const executionResult = await this.executor.execute(
      validated.filter(p => p.riskLevel === 'low')
    );
    await this.storeProposals(
      validated.filter(p => p.riskLevel !== 'low')
    );
    
    return this.buildReport(context, validated, executionResult);
  }
}
```

### 2.3 启动生命周期

Agent 在 `app.ts` 中像 `schedulerService.init()` 一样初始化：

```typescript
// app.ts 新增
import { agentService } from './agent';

// 在 schedulerService.init() 之后
agentService.init();
```

`agentService.init()` 做三件事：

1. **加载历史数据资产**：`HistoricalDataLoader.load()` 读取 `cleaned_data.json` 到内存/Redis
2. **注册定时推演任务**：`AgentScheduler.register()` 注册多个 cron 任务
3. **预热策略缓存**：首次运行全量推演作为基线

### 2.4 线程/并发模型

| 组件 | 并发策略 | 说明 |
|------|---------|------|
| 主循环 `run()` | `async/await` 单线程 | 按三个阶段顺序执行，不并发 |
| 分析器 | `Promise.all()` | 多个分析器在数据就绪后并发执行 |
| 规则验证 | 串行 | 验证规则有优先级依赖，黄线规则先于红线规则 |
| 动作执行 | 队列串行 | 防止并发动作导致状态冲突，使用内存队列 + Redis 分布式锁 |

---

## 3. 数据管道与特征工程

### 3.1 数据资产拓扑

```
┌─────────────────────────────────────────────────────────────┐
│                     DataPipeline                            │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Step 1: 加载离线历史资产                               │   │
│  │  cleaned_data.json → DataLake (内存 Map<Date, DayData>) │   │
│  ├──────────────────────────────────────────────────────┤   │
│  │  Step 2: 收集在线实时数据                               │   │
│  │  Prisma (Order, OrderItem, PosSale, Product, ...)      │   │
│  ├──────────────────────────────────────────────────────┤   │
│  │  Step 3: 特征融合                                     │   │
│  │  离线基线 + 实时趋势 → FeatureVector                    │   │
│  ├──────────────────────────────────────────────────────┤   │
│  │  Step 4: 缓存策略                                     │   │
│  │  Redis (特征缓存 TTL=15min, 报告缓存 TTL=1h)          │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

### 3.2 历史数据资产加载器（`HistoricalDataLoader.ts`）

**职责**：
- 服务启动时一次性加载 `scripts/data/cleaned_data.json`
- 校验 JSON Schema 完整性
- 转换为内部 `HistoricalDayData[]` 类型
- 写入 Redis 持久化（防止每次重启重新加载）

**数据模型**：

```typescript
interface HistoricalDayData {
  date: string;                      // "2024-03-01"
  summary: {
    netRevenue: number;              // 净营收
    grossProfit: number;             // 总毛利
    grossMargin: number;             // 毛利率
    orderCount: number;              // 订单数
    avgOrderValue: number;           // 客单价
    categoryIsolationRate: number;   // 品类孤岛率
  };
  hourlySlots: Array<{
    hour: number;                    // 0-23
    revenue: number;
    orderCount: number;
    visitorCount: number;
    conversionRate: number;
    idleRate: number;                // 空转率
  }>;
  categoryBreakdown: Array<{
    categoryName: string;
    revenue: number;
    profit: number;
    orderCount: number;
    isolationScore: number;          // 孤岛度
    crossSellRate: number;           // 关联购买率
  }>;
  topProducts: Array<{
    productName: string;
    revenue: number;
    quantity: number;
  }>;
}
```

### 3.3 实时数据收集器（`LiveDataCollector.ts`）

**收集周期**（在一次 `run()` 中）：

| 数据 | 查询目标 | 聚合方式 | 预估耗时 |
|------|---------|---------|---------|
| 今日订单快照 | `Order` WHERE `createdAt >= today` | `groupBy` 状态 + 金额 | < 50ms |
| 今日 POS 明细 | `PosSale` WHERE `saleTime >= today` | 原始行 | < 30ms |
| 商品库存预警 | `Product` WHERE `stock < threshold` | count | < 20ms |
| 进行中促销 | `Promotion` WHERE `status = active` | 全部字段 | < 20ms |
| 品类维度聚合 | `OrderItem` + `Product.categoryId` | `groupBy` | < 200ms |
| 用户活跃度 | `UserBehaviorLog` WHERE `createdAt >= today` | `groupBy` action | < 100ms |
| Redis 缓存访问 | 热点指标键 | `get()` / `mget()` | < 5ms |

**优化策略**：
- 高频低延迟查询（商品库存、促销状态）走 Redis 缓存
- 低频高延迟查询（品类聚合）设置结果缓存 TTL=5min
- 历史基线数据走内存 Map 访问，零 I/O

### 3.4 数据 Schema 验证与熔断

`cleaned_data.json` 必须在启动时通过严格的 Schema 验证：

| 验证项 | 熔断策略 | 校验级别 |
|--------|---------|---------|
| 文件存在性 | 启动失败 | FATAL |
| JSON 解析 | 启动失败 | FATAL |
| 必要字段完整性 | 启动失败 | FATAL |
| 日期连续性 | WARN + 跳过缺失日期 | WARN |
| 数值范围（营收>0, 毛利率0-1等） | ERROR + 单日剔除 | ERROR |
| 时间跨度（至少 30 天） | WARN | WARN |

```typescript
// 验证核心逻辑（伪代码）
const validationResult = validateSchema(cleanedData, SCHEMA_DEF);
switch (validationResult.level) {
  case 'FATAL': throw new Error('数据资产损坏，Agent 无法启动');
  case 'ERROR': logger.warn(`第 ${day.date} 天数据异常`, errors); break;
  case 'WARN':  logger.warn(`数据质量问题`, warnings); break;
}
```

---

## 4. 推演引擎核心

### 4.1 引擎架构

```
StrategyEngine.run(context)
│
├─► CategoryAnalyzer.analyze(historical, live)
│    产出: CategoryInsight[] (含孤岛率、增长率、利润贡献)
│
├─► TimeSlotAnalyzer.analyze(historical, live)
│    产出: TimeSlotInsight[] (含空转率、转化率峰值谷值)
│
├─► PricingAnalyzer.analyze(products, posSales)
│    产出: PricingInsight[] (毛利率异常、折扣偏离)
│
├─► InventoryAnalyzer.analyze(products, orderItems)
│    产出: InventoryInsight[] (滞销品、缺货风险)
│
├─► UserValueAnalyzer.analyze(users, orders, points)
│    产出: UserValueInsight[] (RFM 分层、沉默唤醒建议)
│
└─► InsightReport.build(allInsights)
      + ActionProposal.build(highPriorityInsights)
      产出: StrategyReport
```

### 4.2 品类分析器（`CategoryAnalyzer.ts`）

**输入**：`HistoricalDayData.categoryBreakdown` + 今日 `OrderItem.product.categoryId` 聚合

**计算逻辑**：

| 指标 | 公式 | 驱动策略 |
|------|------|---------|
| 品类孤岛率 | 该品类销售额 / (总销售额 - 跨品类订单) | 孤岛率高 → 交叉推荐 |
| 品类利润率 | 品类毛利 / 品类营收 | 高利润低营收 → 主推 |
| 品类趋势斜率 | 最近 7 日日均营收 / 前 7 日日均营收 - 1 | 负斜率 → 促销 |
| 品类渗透率 | 购买该品类的用户数 / 总活跃用户数 | 低渗透高利润 → 拉新 |
| 品类集中度（HHI） | Σ(子品类份额²) | HHI > 0.25 → 过度集中，有风险 |

**产出**：`Array<{ categoryName, isolationRate, profitMargin, trendSlope, penetrationRate, hhi, actionPriority }>`

**关键业务逻辑**：
- 当 `isolationRate > 0.7` 且 `trendSlope < 0` → 标记为**红色孤岛品类**，触发交叉捆绑策略
- 当 `profitMargin > 0.4` 且 `penetrationRate < 0.1` → 标记为**高价值低渗透品类**，触发曝光增强策略
- 当 `hhi > 0.25` → 生成品类结构风险预警

### 4.3 时段分析器（`TimeSlotAnalyzer.ts`）

**输入**：`HistoricalDayData.hourlySlots` + 今日各时段聚合数据

**核心洞察逻辑**：

```
对于每个时段 slot:
  idleScore = slot.visitorCount > threshold 
    ? slot.orderCount / slot.visitorCount   // 高客流低转化
    : 0

  如果 idleScore < 0.05 且 slot.visitorCount > 日均客流 120%:
    → 标记为 "空转时段"，生成时段促销提案

  如果 idleScore > 0.2 且 slot.visitorCount > 日均客流:
    → 标记为 "黄金时段"，建议维持投放
```

**典型场景**：14:00-15:00 时段 visitorCount 达到峰值但 idleScore 极低 → 生成 "限时 2 小时品类折扣" 提案

**产出**：`Array<{ hour, visitorCount, orderCount, idleScore, suggestion: 'idle' | 'golden' | 'normal' }>`

### 4.4 定价分析器（`PricingAnalyzer.ts`）

**输入**：`Product.price, salePrice` + `PosSale.sellingPrice, profitRate`

**异常检测**：

```typescript
interface PricingAnomaly {
  productId: number;
  productName: string;
  /** 当前毛利率 */
  currentMargin: number;
  /** 品类平均毛利率 */
  categoryAvgMargin: number;
  /** 偏离标准差倍数 */
  deviationSigma: number;
  /** 建议动作 */
  suggestion: 'raise_price' | 'lower_price' | 'review_cost' | 'none';
  /** 推荐目标价 */
  suggestedPrice?: number;
}
```

**规则集**：

| 条件 | 判定 | 动作 |
|------|------|------|
| `currentMargin < categoryAvgMargin - 2σ` | 毛利率显著偏低 | 建议提价或审查成本 |
| `currentMargin > categoryAvgMargin + 2σ` | 毛利率显著偏高 | 建议降价或检查定价错误 |
| `discountPercent > 0.3` 且 `profitRate < 0.1` | 折扣过深 | 促销预警 |
| `price != salePrice` 且差值 > 30% | 标售价脱离 | 定价一致性警告 |

### 4.5 ActionProposal 生成机制

所有分析器的产出经过 `ActionProposal.build()` 聚合和优先级排序：

```typescript
interface ActionProposal {
  id: string;                           // uuid
  type: 'price_change' | 'promotion_create' | 
        'coupon_dispatch' | 'notification' | 'report_only';
  title: string;
  description: string;
  analyzerSource: string;               // 来源分析器
  priority: number;                     // 1-100, 高
  riskLevel: 'low' | 'medium' | 'high'; // 初始风险评级
  params: Record<string, unknown>;      // 执行参数
  estimatedImpact: {                    // 预期影响
    revenueUplift?: number;
    profitImpact?: number;
    confidence: number;                 // 0-1
  };
}
```

**优先级排序算法**：

```
score = priority_weight * impact_weight * confidence_weight
其中:
  priority_weight  = action.priority / 100
  impact_weight    = abs(estimatedImpact.revenueUplift || 0) / 基准营收
  confidence_weight = estimatedImpact.confidence
```

---

## 5. 动作执行与 Guardrails 安全风控

### 5.1 验证层架构

```
ActionProposal[]
      │
      ▼
┌──────────────────────────────────────────┐
│          GuardrailsValidator             │
│  ┌────────────────────────────────────┐  │
│  │  Phase 2-A: 静态规则验证           │  │
│  │  PriceRule.check(proposal)         │  │
│  │  PromotionRule.check(proposal)     │  │
│  │  InventoryRule.check(proposal)     │  │
│  │  UserImpactRule.check(proposal)    │  │
│  │  → PASS / WARN / BLOCK             │  │
│  └────────────────────────────────────┘  │
│  ┌────────────────────────────────────┐  │
│  │  Phase 2-B: 风险评分               │  │
│  │  RiskScorer.score(proposal)        │  │
│  │  → { finalRisk, reasons }          │  │
│  └────────────────────────────────────┘  │
│  ┌────────────────────────────────────┐  │
│  │  Phase 2-C: 分级路由               │  │
│  │  low    → 自动执行 (Auto)          │  │
│  │  medium → 待审批队列 (Pending)     │  │
│  │  high   → 拒绝+报告 (Rejected)     │  │
│  └────────────────────────────────────┘  │
└──────────────────────────────────────────┘
```

### 5.2 规则定义（`rules/`）

每条规则实现统一接口：

```typescript
interface GuardrailRule {
  name: string;
  description: string;
  check(proposal: ActionProposal, context: RuleContext): Promise<RuleResult>;
}

interface RuleResult {
  decision: 'PASS' | 'WARN' | 'BLOCK';
  reason: string;
  details?: Record<string, unknown>;
}
```

**规则明细**：

| 规则 | 类 | BLOCK 条件 | WARN 条件 | 影响 |
|------|-----|-----------|-----------|------|
| 单次调价上限 | `PriceRule` | 幅度 > ±30% | 幅度 > ±15% | 防止价格剧烈波动 |
| 日累计调价范围 | `PriceRule` | 单日调价品类 > 30% | 单日调价品类 > 15% | 防止全品类震荡 |
| 促销深度上限 | `PromotionRule` | 折扣 > 50% | 折扣 > 30% | 保护毛利率 |
| 促销叠加数量 | `PromotionRule` | 叠加促销 > 3 个 | 叠加促销 > 2 个 | 防止优惠冗余 |
| 库存耗尽风险 | `InventoryRule` | 促销后库存为负 | 促销后库存 < 安全水位 | 防止超卖 |
| 同一用户触达频次 | `UserImpactRule` | 单用户日触达 > 5 次 | 单用户日触达 > 3 次 | 防止营销骚扰 |
| 优惠券面额上限 | `CouponRule*` | 面额 > 订单金额 50% | 面额 > 订单金额 30% | 保护订单价值 |

### 5.3 风险评分器（`RiskScorer.ts`）

```
finalRisk = max(
  staticBlockWeight,      // 如果有 BLOCK 结果 → 1.0
  weightedWarnScore,      // 所有 WARN 结果的加权
  0.0
)

riskLevel:
  finalRisk >= 0.7  → 'high'
  finalRisk >= 0.3  → 'medium'
  otherwise         → 'low'
```

### 5.4 动作执行器（`ActionExecutor.ts`）

**执行链路**：

```
ActionExecutor.execute(proposals[])
  │
  ├─► 获取 Redis 分布式锁 (key: "agent:executor:lock", TTL: 30s)
  │     获取失败 → 说明另一个实例正在执行，跳过本轮
  │
  ├─► 遍历 low-risk proposals，逐条执行
  │    ├─► 写入执行日志到数据库 (AgentActionLog)
  │    ├─► preCheck: 再次检查条件是否仍满足
  │    ├─► 调用对应 Handler
  │    │    ├─► PriceChangeHandler.handle(params)
  │    │    │     → 调用 productService.updatePrice(productId, newPrice)
  │    │    ├─► PromotionCreateHandler.handle(params)
  │    │    │     → 调用 promotionService.createActivity(params)
  │    │    ├─► CouponDispatchHandler.handle(params)
  │    │    │     → 调用 couponService.issueToUsers(userIds, couponTemplateId)
  │    │    └─► NotificationHandler.handle(params)
  │    │          → 调用 messageService.sendBatch(userIds, title, content)
  │    ├─► 记录结果 (success / fail) 到 AgentActionLog
  │    └─► 释放锁
  │
  ├─► 将 medium-risk proposals 写入待审批表
  │    → AgentApprovalQueue (需要 CMS 管理员审批)
  │
  └─► 生成执行摘要
```

### 5.5 回滚管理器（`RollbackManager.ts`）

**回滚触发器**：

| 触发方式 | 接口 | 说明 |
|---------|------|------|
| API 调用 | `POST /api/strategy/rollback/:actionId` | 管理员手动回滚 |
| 自动条件 | 执行后 24h 内 ROI 为负 | 定时任务检测 |
| 阈值告警 | 毛利率或订单量异常下跌 | 实时数据反馈 |

**回滚动作表**：

| 原动作 | 回滚动作 | 风险 |
|--------|---------|------|
| 价格上调 | 恢复原价 | 低 |
| 价格下调 | 恢复原价 | 低 |
| 创建促销 | 结束促销 | 中（用户感知） |
| 发放优惠券 | 不可撤回，仅记录 | 高（补偿方案） |
| 发送通知 | 不可撤回 | 高（后续无扰） |

### 5.6 审批队列模块

`AgentApprovalQueue` 存储 medium-risk 提案，CMS 管理员通过 CMS 页面审批：

```typescript
// Prisma 新增模型
model AgentApprovalItem {
  id          Int      @id @default(autoincrement())
  proposalId  String   @unique
  type        String   // price_change / promotion_create / coupon_dispatch / notification
  title       String
  description String   @db.Text
  params      Json
  riskScore   Float
  status      String   @default("pending") // pending / approved / rejected
  createdBy   String   @default("agent")
  approvedBy  Int?     // adminId
  approvedAt  DateTime?
  rejectReason String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([status])
  @@index([createdAt])
  @@map("agent_approval_queue")
}
```

---

## 6. 集成接口与契约

### 6.1 新 Prisma 模型（Agent 专属）

需在 `schema.prisma` 中新增以下模型：

```prisma
// ==================== Agent 推演与审计模型 ====================

/// Agent 周期执行报告摘要
model AgentRunLog {
  id          Int      @id @default(autoincrement())
  runAt       DateTime @default(now())
  duration    Int      // 执行耗时(ms)
  status      String   @default("success") // success / partial / failed
  summary     Json     // 本次运行摘要（各分析器结果条数、异常检出的数量等）
  proposalCount Int    @default(0) // 本次生成的提案数
  executedCount Int    @default(0) // 自动执行数
  approvedCount  Int   @default(0) // 待审批数
  rejectedCount  Int   @default(0) // 拒绝数
  errors      Json?    // 执行过程中的错误

  @@index([runAt])
  @@map("agent_run_logs")
}

/// Agent 动作执行记录
model AgentActionLog {
  id          Int      @id @default(autoincrement())
  runLogId    Int?     // 关联的 RunLog
  proposalId  String   @unique
  type        String   // price_change / promotion_create / coupon_dispatch / notification
  title       String
  description String?  @db.Text
  params      Json     // 执行参数快照
  riskLevel   String   // low / medium / high
  guardrailResult Json? // 验证层的判定结果
  status      String   @default("pending") // pending / executing / success / failed / rolled_back
  resultData  Json?    // 执行结果（如新的 price、新的 promotionId 等）
  errorMessage String? // 失败原因
  executedAt  DateTime?
  rolledBackAt DateTime?
  rollbackResult Json?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([type])
  @@index([status])
  @@index([createdAt])
  @@map("agent_action_logs")
}

/// Agent 当前积累的推演结论（未执行的 medium/high risk）
model AgentInsightStore {
  id          Int      @id @default(autoincrement())
  insightType String   // category / timeslot / pricing / inventory / user_value
  title       String
  description String   @db.Text
  metrics     Json     // 关键指标快照
  priority    Int      @default(50) // 1-100
  status      String   @default("active") // active / dismissed / implemented
  dismissedAt DateTime?
  implementedAt DateTime?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([insightType])
  @@index([status])
  @@index([priority])
  @@map("agent_insight_store")
}
```

### 6.2 RESTful API 接口

Agent 新增以下 API 端点，注册到 `/api/strategy/*` 前缀：

#### 6.2.1 报告查询

| 方法 | 路径 | 功能 | 鉴权 | 缓存 |
|------|------|------|------|------|
| `GET` | `/api/strategy/report/latest` | 获取最新推演报告全文 | `adminAuth` | TTL=5min |
| `GET` | `/api/strategy/report/history` | 历史推演报告列表（分页） | `adminAuth` | TTL=1min |
| `GET` | `/api/strategy/report/:id` | 指定报告详情 | `adminAuth` | TTL=10min |

#### 6.2.2 提案与审批

| 方法 | 路径 | 功能 | 鉴权 |
|------|------|------|------|
| `GET` | `/api/strategy/proposals` | 待审批提案列表 | `adminAuth` |
| `GET` | `/api/strategy/proposals/:id` | 提案详情 | `adminAuth` |
| `POST` | `/api/strategy/proposals/:id/approve` | 审批通过 | `adminAuth` |
| `POST` | `/api/strategy/proposals/:id/reject` | 审批拒绝 | `adminAuth` |
| `POST` | `/api/strategy/execute` | 手动触发执行（指定分析器） | `adminAuth` |

#### 6.2.3 回滚与审计

| 方法 | 路径 | 功能 | 鉴权 |
|------|------|------|------|
| `GET` | `/api/strategy/actions` | 执行记录列表（分页） | `adminAuth` |
| `GET` | `/api/strategy/actions/:id` | 执行记录详情 | `adminAuth` |
| `POST` | `/api/strategy/actions/:id/rollback` | 回滚指定动作 | `adminAuth` |

#### 6.2.4 控制与管理

| 方法 | 路径 | 功能 | 鉴权 |
|------|------|------|------|
| `GET` | `/api/strategy/status` | Agent 运行状态 | `adminAuth` |
| `POST` | `/api/strategy/toggle` | 启用/暂停 Agent | `adminAuth` |
| `POST` | `/api/strategy/config` | 更新 Agent 配置 | `adminAuth` |

#### 6.2.5 推演洞察查询

| 方法 | 路径 | 功能 | 鉴权 |
|------|------|------|------|
| `GET` | `/api/strategy/insights` | 当前活跃洞察列表 | `adminAuth` |
| `GET` | `/api/strategy/insights/:type` | 按类型筛选（category/timeslot/...） | `adminAuth` |

### 6.3 WebSocket 事件推送

```
WS /api/strategy/events

服务端推送事件:
├─> { type: 'NEW_REPORT', reportId, summary }
├─> { type: 'NEW_PROPOSAL', proposalId, type, priority, riskLevel }
├─> { type: 'ACTION_EXECUTED', actionId, type, status, resultData }
├─> { type: 'ACTION_FAILED', actionId, type, error }
├─> { type: 'GUARDRAIL_BLOCK', proposalId, rule, reason }
└─> { type: 'AGENT_STATUS', status: 'running' | 'idle' | 'paused' | 'error' }
```

### 6.4 与现有系统的集成点

| 现有模块 | 集成方式 | 方向 |
|---------|---------|------|
| `schedulerService` | `AgentScheduler` 在其 `init()` 后注册 | Agent → Scheduler |
| `productService` | `PriceChangeHandler` 调用 `updateProduct()` | Executor → Service |
| `promotionService` | `PromotionCreateHandler` 调用 | Executor → Service |
| `couponService` | `CouponDispatchHandler` 调用 `issueToUsers()` | Executor → Service |
| `messageService` | `NotificationHandler` 调用 `sendBatch()` | Executor → Service |
| `statService` | 读取 `getDashboardOverview()` 和 `getSalesDetail()` | Analyzer → Service |
| `marketingAnalyticsController` | 复用其数据聚合逻辑 | Analyzer → Controller |
| `redis` | 缓存特征、报告、分布式锁 | 全层 |
| DailyStat / SalesStat / MarketingStat | 读取已聚合的统计指标 | Analyzer → Prisma |

---

## 7. 部署与运维

### 7.1 配置清单

新增 `.env` 配置项：

```bash
# ==================== Agent 配置 ====================

# 数据资产路径（relative to creative-mall-server root）
AGENT_DATA_ASSET_PATH=../scripts/data/cleaned_data.json

# Agent 启用开关（true/false）
AGENT_ENABLED=true

# 自动执行开关（true/false）
AGENT_AUTO_EXECUTE=false

# 风险等级阈值
AGENT_RISK_AUTO_THRESHOLD=0.3       # < 此值自动执行
AGENT_RISK_BLOCK_THRESHOLD=0.7      # >= 此值拒绝

# 调度周期（cron 表达式）
AGENT_SCHEDULE_FULL="0 */4 * * *"   # 每4小时全量推演
AGENT_SCHEDULE_QUICK="*/30 * * * *" # 每30分钟快速检测（仅库存+时段）

# Redis 缓存 TTL（秒）
AGENT_CACHE_TTL_FEATURE=900         # 特征缓存 15min
AGENT_CACHE_TTL_REPORT=3600         # 报告缓存 1h

# Guardrails
AGENT_MAX_PRICE_CHANGE_PCT=30      # 单次调价最大百分比
AGENT_MAX_DAILY_PRICE_CATEGORIES=3 # 每日最多调价品类数
AGENT_MAX_DISCOUNT_PCT=50          # 最大折扣百分比
AGENT_MAX_PROMO_OVERLAP=3          # 最大促销叠加数
AGENT_USER_DAILY_TOUCH_LIMIT=5     # 单用户日触达上限

# 监控与告警 Webhook（可选）
AGENT_ALERT_WEBHOOK_URL=
```

**生产环境安全要求**：
- `AGENT_AUTO_EXECUTE` 默认 `false`，首次上线后观察不少于 7 天再开启
- `AGENT_RISK_AUTO_THRESHOLD` 生产环境初始值设为 `0.15`（更保守）

### 7.2 初始化流程

```
┌─────────┐     ┌────────────────────┐     ┌─────────────┐
│ app.ts  │────→│ agentService.init() │────→│ config check │
└─────────┘     └────────┬───────────┘     └──────┬──────┘
                         │                        │
                         │  enabled=false ────────┤ → logger.info("Agent disabled")
                         │                        │
                         │  enabled=true           │
                         ▼                        ▼
                   ┌──────────────────────────────────────┐
                   │  HistoricalDataLoader.load()          │
                   │  → 验证 JSON Schema                   │
                   │  → 写入 Redis                         │
                   └──────────────┬───────────────────────┘
                                  │
                                  ▼
                   ┌──────────────────────────────────────┐
                   │  AgentScheduler.register()            │
                   │  → 全量推演 cron                       │
                   │  → 快速检测 cron                       │
                   │  → 回滚检测 cron（24h 后检测 ROI）    │
                   └──────────────┬───────────────────────┘
                                  │
                                  ▼
                   ┌──────────────────────────────────────┐
                   │  首次预热：Agent.run() 全量推演       │
                   │  → 生成基线报告                        │
                   │  → 缓存到 Redis                       │
                   └──────────────┬───────────────────────┘
                                  │
                                  ▼
                   ┌──────────────────────────────────────┐
                   │  logger.info("Agent initialized")     │
                   └──────────────────────────────────────┘
```

### 7.3 环境分区策略

| 环境 | `AGENT_AUTO_EXECUTE` | `AGENT_RISK_AUTO_THRESHOLD` | 调度频率 | 数据资产 |
|------|---------------------|---------------------------|---------|---------|
| **开发** | `false` | `0.3` | 每1小时 | Mock 数据 |
| **测试** | `false` | `0.3` | 每2小时 | 脱敏历史数据 |
| **预发** | `true`（仅 low risk） | `0.15` | 每4小时 | 真实数据子集 |
| **生产** | `true`（low + 部分 medium） | `0.3` | 每4小时 | 全量数据 |

### 7.4 分布式部署注意事项

当 `creative-mall-server` 部署为多实例时：

| 组件 | 策略 | 实现 |
|------|------|------|
| cron 调度 | 单实例执行 | Redis 分布式锁 + `agent:executor:lock` key，持有锁的实例执行 |
| 数据缓存 | 共享 | Redis 集中缓存，所有实例读取同一份 |
| WebSocket | 实例广播 | 使用 Redis Pub/Sub 在实例间转发事件 |
| 回滚检查 | 单实例 | 依赖锁机制 |

---

## 8. 监控与可观测性

### 8.1 核心指标（Metrics）

通过 `AgentRunLog` 和 `AgentActionLog` 可直接查询的指标：

| 指标 | 数据来源 | 告警阈值 |
|------|---------|---------|
| 推演周期耗时 | `AgentRunLog.duration` | > 30s → WARN, > 60s → CRITICAL |
| 提案生成率 | `AgentRunLog.proposalCount` | = 0 持续 3 轮 → WARN（可能数据异常） |
| 自动执行成功率 | `AgentActionLog WHERE status = 'success'` / total | < 80% → WARN |
| Guardrail 拦截率 | `AgentActionLog WHERE riskLevel = 'high'` / total | > 50% → INFO（正常，Agent 在探索边界） |
| 回滚触发率 | `AgentActionLog WHERE status = 'rolled_back'` / total | > 10% → CRITICAL（策略质量差） |
| 数据资产新鲜度 | `cleaned_data.json` 最后修改时间 | > 30 天 → WARN |

### 8.2 日志规范

```
[AGENT] [RUN]       runId=xxx | duration=12345ms | proposals=7 | executed=2 | approved=3 | rejected=2
[AGENT] [PROPOSAL]  proposalId=xxx | type=price_change | priority=85 | risk=low | action=raise Product#42 to ¥29.9
[AGENT] [GUARDRAIL] proposalId=xxx | rule=PriceRule | decision=BLOCK | reason="单次调价超过30%上限"
[AGENT] [EXECUTE]   actionId=xxx | type=promotion_create | status=success | promotionId=99
[AGENT] [ROLLBACK]  actionId=xxx | reason="24h ROI为负" | status=success
[AGENT] [ERROR]     phase=engine | analyzer=CategoryAnalyzer | error="数据库连接超时"
```

### 8.3 健康检查端点

Agent 在 `/api/strategy/status` 返回健康信息：

```json
{
  "status": "running",
  "uptime": 3600,
  "lastRunAt": "2026-05-20T10:00:00Z",
  "lastRunDuration": 12345,
  "lastRunProposals": 7,
  "lastRunExecuted": 2,
  "pendingApprovals": 3,
  "dataAssetLoaded": true,
  "dataAssetDays": 61,
  "dataAssetNewest": "2024-04-30",
  "autoExecuteEnabled": false,
  "errors": []
}
```

### 8.4 熔断与降级

| 场景 | 行为 | 恢复方式 |
|------|------|---------|
| `cleaned_data.json` 加载失败 | Agent 以降级模式启动（仅在线数据） | 修复资产文件后重启 |
| Redis 不可用 | 特征缓存降级为内存 LRU，分布式锁降级为单实例 | Redis 恢复后自动切换 |
| 数据库查询持续超时 | 跳过本轮推演，记录错误到 `AgentRunLog` | 下一周期自动重试 |
| Guardrail 规则连续 BLOCK > 10 次 | 自动进入 "冻结模式"（暂停所有自动执行），通知管理员 | 人工审查后解除 |

```typescript
// 熔断状态机
type CircuitState = 'CLOSED'    // 正常工作
                 | 'HALF_OPEN' // 试探性恢复
                 | 'OPEN';     // 熔断开启

const circuitBreaker = {
  state: 'CLOSED' as CircuitState,
  failureCount: 0,
  threshold: 5,                 // 连续 5 次失败触发
  halfOpenAttempts: 2,
  resetTimeout: 300000,         // 5 分钟后尝试恢复
};
```

---

## 9. 安全与合规

### 9.1 鉴权模型

所有 Agent 管理 API 均使用 `adminAuth` 中间件，自动继承 JWT Token 验证链。

| 角色 | 可执行操作 |
|------|-----------|
| `super_admin` | 全部 Agent 操作：配置、审批、执行、回滚 |
| `admin` | 查看报告、审批提案、手动执行、回滚 |
| `viewer` | 仅查看报告和洞察 |

### 9.2 Agent 操作审计

每一条 Agent 执行的动作都记录完整的审计轨迹：

```typescript
interface AuditTrail {
  actionId: string;
  timestamp: Date;
  actor: 'agent' | { adminId: number; adminName: string };
  action: string;              // 动作类型
  before: Record<string, unknown>;  // 执行前快照
  after: Record<string, unknown>;   // 执行后快照
  guardrailResult: RuleResult[];     // 验证层结果
  status: 'success' | 'failed' | 'rolled_back';
}
```

### 9.3 敏感数据保护

| 数据类型 | 处理方式 |
|---------|---------|
| 用户手机号 | Agent 不读取；UserImpactRule 仅使用 `userId` |
| 支付信息 | Agent 完全不接触 `Payment` 表 |
| 定价策略 | 存储在 `AgentActionLog.params` 中，仅管理员可查 |
| 历史销售数据 | `cleaned_data.json` 为内部静态资产，不对外暴露 |

### 9.4 操作限速

```
┌─────────────────────────────────────────┐
│             Rate Limiter                 │
├─────────────────────────────────────────┤
│  价格变更:  单日最多 5 个品类            │
│  促销创建:  单日最多 3 个                │
│  消息推送:  单日最多 2 次广播            │
│  全局:      单轮最多执行 10 个 low-risk  │
└─────────────────────────────────────────┘
```

---

## 10. 实施路线图

### Phase A — 基础设施（Week 1-2）

- [x] 代码仓库目录结构建立 (`agent/`)
- [x] Prisma 新增 Agent 专属模型 & 迁移
- [x] `DataLoader` + Schema 校验
- [x] 配置项 + 初始化流程
- [ ] 单元测试覆盖率 ≥ 80%（核心层）
- [ ] 集成测试：数据管道加载验证

### Phase B — 推演引擎（Week 3-4）

- [ ] `CategoryAnalyzer` 完整实现（含孤岛率、趋势斜率）
- [ ] `TimeSlotAnalyzer` 完整实现
- [ ] `PricingAnalyzer` 完整实现
- [ ] `InsightReport` + `ActionProposal` 生成
- [ ] 单元测试覆盖率 ≥ 90%（分析器层）

### Phase C — Guardrails & 执行器（Week 5-6）

- [ ] `PriceRule` + `PromotionRule` + `InventoryRule` + `UserImpactRule`
- [ ] `RiskScorer` + 分级路由
- [ ] `PriceChangeHandler` + `PromotionCreateHandler`
- [ ] `RollbackManager`
- [ ] Guardrails 测试 (边界条件全覆盖)

### Phase D — 集成与部署（Week 7-8）

- [ ] REST API 路由注册 + 鉴权
- [ ] WebSocket 事件通道
- [ ] CMS 审批页面集成（由 agent-2 实现）
- [ ] 预发环境部署 + 7 天观察
- [ ] 生产环境灰度部署

---

## 11. 附录：数据模型扩展

### 11.1 Prisma Schema 补充语句

将第 6.1 节中的三个模型插入到现有 `schema.prisma` 的末尾（`PosSale` 模型之后，`PaymentStatus` 枚举之前）。

### 11.2 安装新增依赖

```bash
cd creative-mall-server
# Agent 核心无额外依赖，复用已有 koa, prisma, redis, cron
# 如果需要 LLM 辅助（可选），追加：
npm install openai
```

### 11.3 代码注入点位汇总

| 文件 | 修改类型 | 内容 |
|------|---------|------|
| `src/app.ts` | 新增 import + init 调用 | `import { agentService } from './agent'; agentService.init();` |
| `src/routes/index.ts` | 新增路由注册 | `import strategyRoutes from '../agent/routes'; router.use('/api/strategy', strategyRoutes.routes());` |
| `prisma/schema.prisma` | 新增 3 个模型 | 见 6.1 节 |
| `.env` | 新增配置项 | 见 7.1 节 |
| `src/config/index.ts` | 新增 agent 配置字段 | 读取 `process.env.AGENT_*` |

---

> **白皮书编制完成**  
> 下一步建议：加载 `easysdd-feature` Skill，启动 Phase A 的分步实现。  
> 关键决策点：是否需要在 Phase A 之前先部署 `cleaned_data.json` 到服务器？  
> （注：`cleaned_data.json` 当前未在仓库中找到，需确认数据资产交付状态。）
