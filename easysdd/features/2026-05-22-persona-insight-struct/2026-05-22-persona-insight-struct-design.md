---
doc_type: feature-design
slug: persona-insight-struct
title: 画像AI洞察结构化重构 - 从字符串到强类型JSON
created: 2026-05-22
status: approved
tags: [simulation, refactor, types, ai-insight]
---

# 画像AI洞察结构化重构

## 需求摘要

### 现状问题

| 层次 | 文件 | 当前状态 | 问题 |
|------|------|---------|------|
| 设计文档 | `docs/simulation_types.ts` | `AiInsightJson` 已定义结构化类型 | **未被实际使用** |
| 运行时 Server | `creative-mall-server/src/simulation/types.ts` | `Persona.aiInsight` 是 `string` | **类型不一致** |
| 运行时兜底 | `proposalService.ts` 第 41-46 行 | `STATIC_INSIGHTS: Record<string, string>` | **纯文本，无结构** |
| CMS 前端 | `creative-mall-cms/src/types/index.ts` | `Persona`/`AiInsightJson` 未定义 | **类型缺失** |

现有 `enrichPersonasWithAiInsights` 输出字符串兜底，分析维度单一（仅"驱动力+策略+避免"），且**缺少真实POS数据支撑**（无"饭卡"、无非遗真实品类、无价格带信息）。

### 期望目标

将 `aiInsight` 从字符串升级为结构化 `AiInsightJson`，并用**真实3-4月POS数据优化**的兜底 JSON 替代纯文本 `STATIC_INSIGHTS`。

---

## 设计方案

### 核心类型定义

**新增类型（`server/src/simulation/types.ts`）**：

```typescript
// 结构化 AI 洞察结果
export interface AiInsightJson {
  userValueScore: number        // 商业价值评分 1-100
  swot: {
    strengths: string[]     // 优势
    weaknesses: string[]     // 劣势
    opportunities: string[]  // 机会
    threats: string[]       // 威胁
  }
  recommendedPricing: string    // 价格区间建议（含PSM分析）
  growthStrategy: string        // 增长策略
}

// Persona.aiInsight 类型升级：string → AiInsightJson
export interface Persona {
  // ... 现有字段 ...
  aiInsight?: AiInsightJson | string  // 兼容旧字符串
}
```

**CMS 前端类型（`cms/src/types/index.ts`）**：

```typescript
export interface AiInsightJson {
  userValueScore: number
  swot: { strengths: string[]; weaknesses: string[]; opportunities: string[]; threats: string[] }
  recommendedPricing: string
  growthStrategy: string
}

export interface Persona {
  id: number
  name: string
  avgOrderValue: number
  priceElasticity: number
  upt: number
  avgGrossMargin: number
  repurchaseRate: number
  returnRate: number
  aiInsight?: AiInsightJson
}
```

### 文件变更清单

| 操作 | 文件路径 | 说明 |
|------|---------|------|
| 新建 | `server/src/simulation/services/aiEnrichService.ts` | 独立服务文件：`FALLBACK_INSIGHTS` + `enrichPersonasWithAI` |
| 修改 | `server/src/simulation/types.ts` | 新增 `AiInsightJson` 接口 |
| 修改 | `server/src/simulation/services/proposalService.ts` | 删除旧兜底，更新调用新服务 |
| 修改 | `creative-mall-cms/src/types/index.ts` | 新增 `Persona`/`AiInsightJson` 类型 |
| 新建 | `easysdd/features/YYYY-MM-DD-persona-insight-struct/` | 方案文档 |

### 服务设计

**新文件 `aiEnrichService.ts`**：

```typescript
// 核心常量：基于3-4月POS真实数据的结构化兜底
const FALLBACK_INSIGHTS: Record<string, AiInsightJson> = {
  '高客单文化消费': {
    userValueScore: 92,
    swot: {
      strengths: ['偏好"非遗类"高单价商品(如258元壮锦双肩包)', '贡献绝大部分高毛利(45%+)业绩'],
      weaknesses: ['消费频次低，极度依赖文化场景触发', '对服务与文创产品内涵要求极高'],
      opportunities: ['推出更高端壮锦/非遗联名伴手礼盒', '开展线下VIP文化体验沙龙'],
      threats: ['包装或品质下降极易产生永久性流失']
    },
    recommendedPricing: '¥200-¥300（如非遗织锦系列）。对绝对价格脱敏，更看重文化稀缺性。',
    growthStrategy: '推行跨品类Bundling，如购买非遗包袋赠送香氛擦手巾，提升UPT。'
  },
  '日常冲动消费': {
    userValueScore: 65,
    swot: {
      strengths: ['对"文创类"小件(19元挂件、58元酸野娃娃)转化极快', '人群基数庞大'],
      weaknesses: ['品牌忠诚度低', '单次AOV仅¥30-¥60'],
      opportunities: ['利用低门槛香氛/盲盒拉升进店转化率'],
      threats: ['极易被景区竞品低价策略分流']
    },
    recommendedPricing: '¥19-¥58。需制造强视觉冲击，迎合"平替"和"悦己"心理。',
    growthStrategy: '高峰时段推送短平快Discount，加速盲盒、钥匙扣等浅库存周转。'
  },
  '批量采购': {
    userValueScore: 85,
    swot: {
      strengths: ['单次UPT极大', '大量"饭卡"结算的政企客户'],
      weaknesses: ['受线下会议/节日节点周期性影响极大', '对整体开票折扣率要求苛刻'],
      opportunities: ['开发企业定制礼盒（针对SLOW里系列）', '打通B端大客户阶梯返利系统'],
      threats: ['容易被专业礼品定制公司的渠道直销拦截']
    },
    recommendedPricing: '¥100-¥300套装均价。对单品毛利可让步(降至30%)，用总价规模换利润。',
    growthStrategy: '主打Upsell，"满X件享批发大客户价"，锁定政企与企事业单位预算。'
  },
  '价格敏感': {
    userValueScore: 40,
    swot: {
      strengths: ['对"手工折扣"标识响应极快', '能快速消化尾货与瑕疵品'],
      weaknesses: ['退货风险高', '自然复购率几乎为零'],
      opportunities: ['作为临期文创/过季周边的"清道夫"'],
      threats: ['过度迎合会拉低整体品牌调性']
    },
    recommendedPricing: '¥10-¥30极限区间。纯粹的低价驱动型群体。',
    growthStrategy: '限制核心高毛利资源投入，仅季度末清仓时定向推送特价池商品。'
  }
}

// 主函数：enrichPersonasWithAI
export async function enrichPersonasWithAI(personas: Persona[]): Promise<Persona[]> {
  // 1. 尝试调用 LLM（如配置了 API_KEY）
  // 2. 失败时返回 FALLBACK_INSIGHTS 结构化数据
  // 3. 未知画像名兜底到默认结构
}
```

### 兼容性策略

由于 `Persona.aiInsight` 可能已在 DB 中存储旧格式字符串，采用**双态兼容**：

```typescript
// aiInsight 字段类型：AiInsightJson | string
// 读取时统一做兼容处理
function parseInsight(raw: AiInsightJson | string | undefined): AiInsightJson {
  if (!raw) return DEFAULT_FALLBACK
  if (typeof raw === 'string') {
    // 旧字符串格式 → 降级为只含 growthStrategy 的兼容结构
    return { userValueScore: 50, swot: {...}, recommendedPricing: '暂无', growthStrategy: raw }
  }
  return raw
}
```

### 依赖关系

```
proposalService.ts（现有）
    │
    ├─ 调用 getBaselineFromDB()
    ├─ 删除 STATIC_INSIGHTS（兜底旧数据）
    └─ 调用 enrichPersonasWithAI（新建函数）

新建 aiEnrichService.ts
    ├─ FALLBACK_INSIGHTS（结构化兜底，真实POS数据）
    └─ enrichPersonasWithAI(personas[])

CMS前端
    └─ types/index.ts 新增 Persona + AiInsightJson
```

---

## 验收标准

1. **类型检查**：`server/src/simulation/types.ts` 中 `AiInsightJson` 接口包含 `userValueScore`/`swot`/`recommendedPricing`/`growthStrategy`
2. **CMS类型**：`cms/src/types/index.ts` 中导出 `Persona` 和 `AiInsightJson`
3. **兜底数据**：4个画像（高客单文化消费/日常冲动消费/批量采购/价格敏感）的 `FALLBACK_INSIGHTS` 包含真实POS数据特征（壮锦/酸野/饭卡/SLOW里）
4. **API 兼容**：`enrichPersonasWithAI` 返回 `{ ...p, aiInsight: AiInsightJson }`，旧字符串兜底走兼容路径
5. **无新增编译错误**：Server 和 CMS 均 TypeScript 编译通过
6. **不退化**：现有 `enrichPersonasWithAiInsights` 调用方无需修改（除非要使用新字段）

---

## 推进步骤

1. **Server 类型**：在 `types.ts` 新增 `AiInsightJson`，修改 `Persona.aiInsight` 类型
2. **新建服务**：创建 `aiEnrichService.ts`，迁移 `FALLBACK_INSIGHTS` + `enrichPersonasWithAI`
3. **清理旧代码**：`proposalService.ts` 删除 `STATIC_INSIGHTS`，改为 import 新服务
4. **CMS类型**：在 `cms/src/types/index.ts` 补充 `Persona`/`AiInsightJson`
5. **编译验证**：Server 和 CMS 均通过 `tsc --noEmit`

---

## 不做什么

- 不修改 `BaselineReport` 或 `Proposal` 等其他类型
- 不改 `personas.vue` 等前端展示组件（UI适配是后续任务）
- 不修改 DB schema（ai_insight 字段继续存 TEXT，string/json 均可兼容）
