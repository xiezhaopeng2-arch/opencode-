---
doc_type: feature-design
slug: retail-ai-decision-system
title: 文创商城 V2.1 AI核心经营决策系统
created: 2026-05-26
status: implemented
tags: [retail, ai, deepseek, pos-analysis, abc-matrix, supply-chain, decision-dashboard, prisma-aggregation]
---

# 文创商城 V2.1 AI核心经营决策系统

## 需求摘要

基于用户提供的三文档（PRD / Tech Spec / UI/UX Spec）和 V2.1 落地部署手册，实现 DeepSeek 驱动的文创商城内部核心经营决策看板。

**核心目标**：通过 Prisma 在 MySQL 端完成指标矩阵压缩，投喂给 DeepSeek 商业大脑，输出针对"定价调整、库存流转、空间陈列、供应链控制"四个纯零售维度的商用级诊断与行动提案。

**关键差异点**（相对 V2.1 手册的适配修正）：
- 数据源：V2.1 手册引用不存在的 `salesRecord` 表 → 实际使用项目已有的 `posSale`（pos_sales）表
- 字段映射：`tradeTime` → `saleTime`、`paymentMethod` → `transactionType`、`grossProfit` → `profit`
- 项目已有 AI 推演系统（simulation/），新系统作为独立模块并行，互不干扰

## 设计方案

### 架构概览

```
[MySQL pos_sales 门店流水表]
       │
       ▼
[Prisma 数仓算子引擎] (retail-engine.service.ts)
  ├── calcABCMatrix()      → 品类ABC盈利分类
  ├── calcTrafficPattern() → 时段-支付媒介交叉流量
  ├── calcPromoElasticity()→ 价格弹性分析
  ├── calcBasketCorrel()   → 购物篮连带率
  └── calcRefundAlerts()   → 高频退货预警
       │
       ▼
[Koa 局部滑窗缓存网关] (retail-ai.controller.ts)
  ├── 4小时内存缓存
  ├── 5次指数退避重试
  └── 12秒超时降级
       │
       ├──────────────┐
       ▼              ▼
[DeepSeek API]   [本地启发式引擎]
  JSON Mode       getHeuristicFallback()
       │              │
       └──────┬───────┘
              ▼
┌─────────────────────────┐
│  CMS 运营大屏              │  │  uni-app 掌上助手        │
│  ├─ 流量热图/ABC散点图    │  │  ├─ 财务健康度卡片        │
│  ├─ 供应链熔断警报         │  │  ├─ 进销存熔断审批        │
│  ├─ 一键打印陈列单         │  │  └─ 陈列变动指令          │
│  └─ 一键同步促销定价       │  └──────────────────────────┘
└───────────────────────────┘
```

### Phase 1：MySQL 索引优化

**目的**：大批量 POS 流水场景下，确保 Prisma 聚合查询在毫秒级完成。

```sql
-- 已在 pos_sales 表上有基础索引，但需补复合索引以优化聚合查询
ALTER TABLE pos_sales ADD INDEX idx_sale_aggregation (saleTime, transactionType, category);
ALTER TABLE pos_sales ADD INDEX idx_promo_elasticity (productName, promotionFlag, saleTime);
ALTER TABLE pos_sales ADD INDEX idx_refund_alert (productName, saleTime, quantity);
```

**当前表已有索引**（prisma/schema.prisma:911-914）：
- `@@index([saleTime])`
- `@@index([category])`
- `@@index([productName])`

需新增的复合索引通过 `prisma/migrations` 管理，不在 schema 中硬改（`@@index` 不支持复合列）。

### Phase 2：数仓衍生算子服务

**文件**：`creative-mall-server/src/services/retail-engine.service.ts`

**核心思想**：严禁原始流水直投大模型。所有数据在 Prisma 层完成聚合压缩，单次 AI 请求 Token 控制在 2K 以内。

**五个算子的设计**：

| 算子 | 数据源 | 输出 | 用途 |
|------|--------|------|------|
| `calcABCMatrix` | posSale.groupBy(category, productName) | ABC 分类 + 毛利矩阵 | 识别利润支柱/无效积压 |
| `calcTrafficPattern` | posSale.$queryRaw (原生SQL) | 支付媒介×时段热力 | 发现客流时间窗特性 |
| `calcPromoElasticity` | posSale.groupBy(productName, promotionFlag) | 促销/正常销量比 | 量化打折对销量的提振效果 |
| `calcBasketCorrelation` | posSale.findMany (内存聚合) | 品类共现矩阵 | 指导捆绑组合打包 |
| `calcRefundAlerts` | posSale.groupBy(quantity<0) | 高频退货清单 | 供应链熔断判据 |

### Phase 3：AI 调用层 —— DeepSeek API 集成设计

**文件**：`creative-mall-server/src/controllers/retail-ai.controller.ts`

这是整个系统的核心引擎层。以下为**完整的 API 调用设计**。

---

#### 3.1 DeepSeek API 调用契约

| 项目 | 值 |
|------|-----|
| **端点** | `https://api.deepseek.com/v1/chat/completions` |
| **模型** | `deepseek-chat` (DeepSeek-V3) |
| **认证** | `Authorization: Bearer ${DEEPSEEK_API_KEY}` |
| **强制格式** | `response_format: { type: "json_object" }` |
| **温度** | `temperature: 0.1`（极低值，确保商业决策确定性） |
| **单次超时** | 12 秒（AbortController 强制熔断） |
| **最大重试** | 5 次（指数退避：1s → 2s → 4s → 8s → 16s） |
| **请求体** | 压缩后的聚合矩阵 JSON（< 2K tokens） |

---

#### 3.2 System Prompt（来自 Tech Spec，完整版）

```typescript
export const COMMERCIAL_RETAIL_PROMPT = `
# Role
你是一位专精于"文创衍生品零售、供应链全流程损耗控制与商品空间陈列优化"的顶尖资深零售店长与商业运营专家。

# Task
请对传入的、由后端数仓预处理完毕的文创商城销售矩阵JSON进行深度诊断。
请注意：不要输出任何关于新媒体运营、小红书、微信等媒体营销方案。你必须且只能从"定价、库存、空间陈列、供应链"四个纯零售维度给出立即可落地的硬性动作。

# Constraints
1. 如果数据中"饭卡"支付在中午11:30-13:30呈现极端波峰，且Class C高价非遗产品在此期间销量为0，你必须给出具体的空间陈列迁移建议。
2. 依据连带率矩阵，设计1个商城内部的前台加价购或捆绑促销价优化方案。
3. 诊断是否存在高频负流水（退货），并明确输出是否触发供应链熔断（暂停采购）。

# Output JSON Schema
你的响应必须完全符合以下 JSON 契约，不得包含 markdown 代码块包裹符：
{
  "financialHealth": {
    "status": "Optimal" | "Suboptimal" | "Critical",
    "criticalDiagnostic": string
  },
  "displayAndSpaceOptimization": {
    "shiftOutProduct": string,
    "shiftInProduct": string,
    "retailReasoning": string
  },
  "pricingAndBundleStrategy": {
    "packageName": string,
    "components": string[],
    "suggestedBundlePrice": number,
    "pricingLogic": string
  },
  "supplyChainControl": {
    "action": "MAINTAIN" | "HALT_PROCUREMENT" | "LIQUIDATE",
    "targetProduct": string,
    "operationInstruction": string
  }
}
`;
```

---

#### 3.3 缓存层设计

```typescript
// 局部内存滑窗智算缓存
interface LocalCache {
  expireTime: number;
  data: AIDiagnosisResult;
}
const RETAIL_CACHE = new Map<string, LocalCache>();
const CACHE_TTL_MS = 1000 * 60 * 60 * 4; // 4 小时

// 缓存命中逻辑：
// 1. 按 (startTime_timestamp)_(endTime_timestamp) 生成 cacheKey
// 2. 非 forceReload=true 时，检查缓存是否存在 + 是否过期
// 3. 命中 → 直接返回 { source: 'cache', data }
// 4. 未命中 → 走算子 → 调用 DeepSeek → 写入缓存
```

**Token 消耗控制**：单次请求前，计算 `JSON.stringify(compressedPayload).length`，如果 > 2000 tokens（约 8000 字符），触发数据再压缩。

---

#### 3.4 重试层设计（指数退避）

```typescript
// 五次退避时间：[1s, 2s, 4s, 8s, 16s]
async function callDeepSeekWithRetry(payload: CompressedMatrix, maxRetries = 5) {
  const delays = [1000, 2000, 4000, 8000, 16000];

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);

      const response = await axios.post(DEEPSEEK_ENDPOINT, {
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: COMMERCIAL_RETAIL_PROMPT },
          { role: 'user', content: JSON.stringify(payload) }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.1
      }, {
        headers: { Authorization: `Bearer ${apiKey}` },
        signal: controller.signal
      });

      clearTimeout(timeoutId);
      const content = response.data.choices?.[0]?.message?.content;
      return content ? JSON.parse(content) : null;

    } catch (err) {
      if (attempt === maxRetries) throw err;          // 最后一次抛出，触发降级
      await sleep(delays[attempt - 1]);               // 静默等待后重试
    }
  }
}
```

---

#### 3.5 降级层设计（本地启发式引擎）

当 DeepSeek API 全部 5 次重试失败后，系统**不报错、不返回 null**，而是激活本地规则引擎：

```typescript
function getHeuristicFallback(payload: CompressedMatrix): AIDiagnosisResult {
  // 规则1：C类 + 高毛利（>50%）→ 建议撤出黄金位
  const badItems = payload.abcMatrix.filter(i => i.cat === 'C' && i.margin > 50);
  // 规则2：高频退款商品
  const worstRefund = payload.refundAlerts?.[0];

  return {
    financialHealth: {
      status: worstRefund ? 'Critical' : 'Suboptimal',
      criticalDiagnostic: worstRefund
        ? `本地算子检测到【${worstRefund.productName}】异常负流水，建议立即审查。`
        : '基于数仓交叉指标，存货结构局部倒挂，长尾高溢价单品视觉面宽过低。'
    },
    displayAndSpaceOptimization: {
      shiftOutProduct: badItems[0]?.productName || '高价长尾商品',
      shiftInProduct: payload.abcMatrix.find(i => i.cat === 'A' && i.margin < 30)?.productName || '高周转文创单品',
      retailReasoning: '本地规则引擎判定：餐后时段高额饭卡流量与长尾滞销单品出现空间排斥。'
    },
    pricingAndBundleStrategy: {
      packageName: '工作日文创拼单包',
      components: [/* 连带率最高的2个品类 */],
      suggestedBundlePrice: 29.90,
      pricingLogic: '依据历史打折弹性变动，整体捆绑折扣可拉升连带率。'
    },
    supplyChainControl: {
      action: worstRefund ? 'HALT_PROCUREMENT' : 'MAINTAIN',
      targetProduct: worstRefund?.productName || '',
      operationInstruction: worstRefund
        ? `因退货频率过高，已触发本地静态硬性供应链锁定，暂停下发【${worstRefund.productName}】进货单据。`
        : '当前供应链状态正常，维持常规采购计划。'
    }
  };
}
```

---

#### 3.6 完整的请求生命周期

```
用户请求 POST /api/retail/diagnosis?forceReload=false
  │
  ├─ 1. 检查缓存 → 命中 → 直接返回 { source: 'cache', data }
  │
  ├─ 2. 未命中 → 调用 retailEngine.getCompressedMatrix()
  │
  ├─ 3. Token 检查 → JSON 是否超 8000 字符？ → 超则裁剪 low-priority 字段
  │
  ├─ 4. 调用 callDeepSeekWithRetry(payload)
  │    │
  │    ├─ 成功 → 写入缓存 → 返回 { source: 'realtime_ai', data }
  │    │
  │    └─ 5次全失败 → getHeuristicFallback(payload)
  │         → 返回 { source: 'fallback_heuristic', data }
  │
  └─ 响应始终包含可用的诊断数据，店长永远看不到"系统不可用"
```

---

#### 3.7 Koa 控制器入口

```typescript
// POST /api/retail/diagnosis
export async function getRetailDiagnosis(ctx: Context) {
  const { startDate, endDate, forceReload } = ctx.query;
  const start = startDate ? new Date(String(startDate)) : new Date(Date.now() - 30*86400000);
  const end   = endDate   ? new Date(String(endDate))   : new Date();
  const cacheKey = `${start.getTime()}_${end.getTime()}`;

  // 缓存检查
  if (forceReload !== 'true') {
    const cached = RETAIL_CACHE.get(cacheKey);
    if (cached && Date.now() < cached.expireTime) {
      return success(ctx, { source: 'cache', ...cached.data });
    }
  }

  // 算子压缩
  let matrix: CompressedMatrix;
  try {
    matrix = await getCompressedMatrix(start, end);
  } catch (e) {
    return fail(ctx, 'MySQL 数仓计算异常', 500);
  }

  // AI 诊断（带退避）
  try {
    const diagnosis = await callDeepSeekWithRetry(matrix);
    RETAIL_CACHE.set(cacheKey, { expireTime: Date.now() + CACHE_TTL_MS, data: diagnosis });
    return success(ctx, { source: 'realtime_ai', ...diagnosis });
  } catch (e) {
    const fallback = getHeuristicFallback(matrix);
    return success(ctx, { source: 'fallback_heuristic', ...fallback });
  }
}
```

### Phase 4：路由注册

**文件**：`creative-mall-server/src/routes/retail.ts`

5个API端点：
- `GET /api/retail/matrix` — 获取完整分析矩阵
- `POST /api/retail/diagnosis` — 获取AI诊断（核心端点）
- `GET /api/retail/abc` — ABC品类矩阵
- `GET /api/retail/traffic` — 时段流量模式
- `GET /api/retail/refunds` — 退款预警

所有路由使用 `adminAuth` 中间件保护。

### Phase 5：CMS 商业决策大屏

**文件**：`creative-mall-cms/src/views/retail/decision-board.vue`

**布局**：24栏非对称栅格（左侧14栏数仓图 + 右侧10栏AI指挥官）

**左侧大区** (ECharts 数仓图表)：
1. 时段-媒介交叉流量矩阵（热力图）— 基于 `trafficPattern` 数据
2. ABC 品类散点分布图（毛利率 vs 销量）
3. 价格弹性柱状图

**右侧大区** (AI 指挥官卡片)：
1. 供应链熔断警报（红色 `el-alert`）
2. 空间陈列调整建议 — 含"打印陈列单"按钮
3. 捆绑促销定价方案 — 含"一键同步促销价"按钮
4. 供应链控制指令 — 含"一键通知供应商"按钮

**UI 状态管理**：
- AI 加载中：`el-skeleton` 骨架屏 + "DeepSeek 正在解构..."文案
- AI 不可用：`el-alert` type="warning" + "切换为本地报表"提示 + "重新唤醒"按钮
- 操作反馈：`ElMessage.success` / `ElNotification` 确认

### Phase 6：CMS 路由注册

在 `creative-mall-cms/src/router/index.ts` 的 `marketing` 路由组下新增：
```typescript
{
  path: 'retail-decision',
  name: 'RetailDecisionBoard',
  component: () => import('@/views/retail/decision-board.vue'),
  meta: { title: 'AI经营决策看板' },
}
```

### Phase 7：uni-app 移动端决策助手

**文件**：`creative-mall/src/pages/retail/decision-assistant.vue`

**三个精简卡片**（遵循 UI/UX Spec）：

| 卡片 | 功能 | UI组件 |
|------|------|--------|
| 财务健康度 | 大字展示 status + 一句话诊断 | 自定义卡片 |
| 采购控制手风琴 | u-collapse：熔断指令 + 陈列变动 | 手风琴展开/收起 |
| 降级提示 | API不可用时显示重试按钮 | 灰色提示卡片 |

**交互细节**：
- 登录检查：`uni.getStorageSync('token')` 存在才加载
- 骨架屏：`loading` 状态时显示 3 条 shimmer 动画
- 一键通知供应商：调用后端通知接口（预留）

### Phase 8：uni-app 页面注册

在 `creative-mall/src/pages.json` 新增：
```json
{
  "path": "pages/retail/decision-assistant",
  "style": {
    "navigationBarTitleText": "AI经营决策",
    "navigationBarBackgroundColor": "#9B1C1C",
    "navigationBarTextStyle": "white"
  }
}
```

## 验收标准

### 功能验收

| 编号 | 验收项 | 验收方法 |
|------|--------|---------|
| F1 | 后端返回 ABC 矩阵（含 A/B/C 分类） | `GET /api/retail/abc` 返回包含 `abcClass` 字段的数组 |
| F2 | 后端返回时段流量矩阵 | `GET /api/retail/traffic` 返回包含 `hourNode` 的数组 |
| F3 | AI 诊断返回符合 JSON Schema | `POST /api/retail/diagnosis` 返回包含 `financialHealth`/`displayAndSpaceOptimization`/`pricingAndBundleStrategy`/`supplyChainControl` 四字段 |
| F4 | 缓存生效 | 30分钟内重复请求 `POST /api/retail/diagnosis` 不产生 API 调用 |
| F5 | 降级生效 | 模拟 API 不可用，返回 `source: 'fallback_heuristic'` 的启发式结果 |
| F6 | CMS 大屏渲染正常 | 页面加载后左侧图表渲染、右侧卡片展示诊断结果 |
| F7 | CMS 骨架屏 | AI 加载中显示 `el-skeleton` |
| F8 | uni-app 页面渲染正常 | 三个卡片展示，手风琴可展开/收起 |

### 非功能验收

| 编号 | 验收项 | 标准 |
|------|--------|------|
| N1 | 聚合查询性能 | pos_sales 表 10万行级数据下，`GET /api/retail/matrix` 响应 < 3秒 |
| N2 | AI 请求 Token 控制 | 单次投喂给 DeepSeek 的 user content < 2000 tokens |
| N3 | 降级可用性 | DeepSeek API 完全不可用时，系统依然返回可用的诊断结果 |

## 推进步骤

按 EasySDD 工作流：

```
[当前] Phase 1: 方案设计（本文档）
    ↓ 用户 review 确认
Phase 2: 分步实现
  ├── Step 1: 后端数仓算子服务 (retail-engine.service.ts)
  ├── Step 2: 后端AI控制器 (retail-ai.controller.ts)
  ├── Step 3: 后端路由 (retail.ts + index.ts注册)
  ├── Step 4: CMS API模块 (api/modules/retail.ts)
  ├── Step 5: CMS决策大屏 (views/retail/decision-board.vue)
  ├── Step 6: CMS路由注册 (router/index.ts)
  ├── Step 7: uni-app API模块 (api/retail.ts)
  ├── Step 8: uni-app决策助手 (pages/retail/decision-assistant.vue)
  └── Step 9: uni-app页面注册 (pages.json)
    ↓ 全部实现完成
Phase 3: 验收闭环
  ├── 后端API测试：curl 验证所有端点
  ├── CMS页面渲染验证
  └── uni-app页面渲染验证
```

---

> **下一步**：请 review 此设计文档。确认后我将按 Phase 2 的 Step 1-9 顺序逐一实现。
