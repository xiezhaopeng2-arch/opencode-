---
doc_type: issue-fix
date: 2026-05-28
slug: retail-dashboard-v2-fix
changes: [1-fix-money-symbol, 2-comp-boundary, 3-top5-color, 4-high-refund-ban, 5-prompt-redline, 6-ai-chat-panel]
status: done
round: A+B
---

# 修复记录：零售大盘汇总模块 v2 优化 Round A + B

> Round A + B（2026-05-28）— 6 项改动全部完成

## 改动 1：成交笔数 ¥ 符号修复

**文件**：`creative-mall-cms/src/views/retail/retail-dashboard.vue`

**修改位置**：L63

**修改前**：
```html
<div class="kpi-value">¥{{ formatMoney(summary!.totalLineItems) }}<span class="kpi-unit"> 笔</span></div>
```

**修改后**：
```html
<div class="kpi-value">{{ summary!.totalLineItems }}<span class="kpi-unit"> 笔</span></div>
```

**验收**：KPI 横条第二格（成交笔数）显示纯数字 + "笔"，无 ¥ 符号。

---

## 改动 2：环比边界条件处理

**文件**：`creative-mall-cms/src/views/retail/retail-dashboard.vue`

**修改位置**：KPI 卡片 4 项的环比展示条件（L52-L94 附近）

**修改前**：
```html
<div class="kpi-comp" v-if="comparison">
  ...
</div>
```

**修改后**（4 处全部更新）：
```html
<!-- 实收金额 -->
<div class="kpi-comp" v-if="comparison && comparison.actualPaid > 0">
<!-- 成交笔数 -->
<div class="kpi-comp" v-if="comparison && comparison.totalLineItems > 0">
<!-- 客单价 -->
<div class="kpi-comp" v-if="comparison && comparison.avgOrderValue > 0">
<!-- 毛利额 -->
<div class="kpi-comp" v-if="comparison && comparison.totalProfit > 0">
```

**验收**：上期基数为 0 时，环比显示区不渲染（相当于显示 "—"），而不是显示 "+3.58万"。

**数据语义说明**：
- `comparison` 为 null（无上期数据）：环比区不渲染
- `comparison.actualPaid > 0` 为 false（上期为 0 但本期有值）：环比区不渲染
- `comparison.actualPaid > 0` 为 true：正常显示环比数字

---

## 改动 3：利润排名 Top5 颜色语义

**文件**：`creative-mall-cms/src/views/retail/retail-dashboard.vue`

**修改位置**：L145（el-progress :color 属性）

**修改前**：
```html
:color="idx === 0 ? '#f56c6c' : idx === 1 ? '#e6a23c' : '#67c23a'"
```

**修改后**：
```html
:color="'#6366f1'"
```

**验收**：Top5 排名进度条全部使用统一 indigo 色，不再以颜色区分名次。健康状态由风险品标签（退货率 > 20% → 红色 / 周转正常 → 绿色 / 低周转 → 黄色）承载语义。

---

## 改动 5：Prompt 注入 25% 高退货红线

**文件**：`creative-mall-server/src/services/retailDiagnosisService.ts`

**修改位置**：`COMMERCIAL_RETAIL_PROMPT` 常量 Constraints 段

**修改后**（新增第 5 条）：
```
5. 【高退货率红线】如果某商品退货率 >= 25%，绝对禁止推荐"捆绑清仓"或"降价促销"。
   这通常是物理品质瑕疵的信号。你必须优先提出"控损质检/暂停采购"指令，
   严禁将该商品与热销品捆绑，避免二次客诉。
```

**验收**：DeepSeek 返回的 `slowMovingGovernance.suggestedAction` 对退货率 >= 25% 的商品永远不是 `捆绑清仓`。

---

## 改动 4：高退货品禁止捆绑推荐（Heuristic 兜底）

**文件**：`creative-mall-server/src/services/retailDiagnosisService.ts`

**修改位置**：`getHeuristicFallback` 函数内 `slowMovingGovernance.suggestedAction`

**关键变量提升到函数顶部**：
```typescript
const productRefundRate = slowProd?.refundRate ?? 0;  // 产品自身退货率（来自 slowMovingProducts）
const HIGH_REFUND_THRESHOLD = 25;
```

**修改后**：
```typescript
suggestedAction: ((): '积分商城上架' | '线下前台专区' | '捆绑清仓' | '暂停采购' => {
  if (productRefundRate >= HIGH_REFUND_THRESHOLD) return '暂停采购';
  if (slowRefund) return '暂停采购';
  return '积分商城上架';
})(),
```

**三层防线说明**：
1. **改动 5（Prompt）**：DeepSeek 层禁止推荐捆绑清仓
2. **改动 4（Heuristic）**：Fallback 兜底强制暂停采购
3. **改动 4（Controller 后处理）**：AI 返回结果二次纠偏

---

## 改动 4（补充）：Controller 后处理纠偏

**文件**：`creative-mall-server/src/controllers/retail-ai.controller.ts`

**修改位置**：`getRetailDiagnosis` 函数，AI 结果返回前

**修改后**：
```typescript
const df = result.diagnosis.decisionFramework;
if (df?.slowMovingGovernance?.suggestedAction === '捆绑清仓') {
  const slowProd = result.matrix.summary?.slowMovingProducts?.find(
    p => p.name === df.slowMovingGovernance.targetProduct,
  );
  if (slowProd && (slowProd.refundRate ?? 0) >= 25) {
    df.slowMovingGovernance.suggestedAction = '暂停采购';
    df.slowMovingGovernance.detail += ' [系统纠偏：退货率超25%，禁止捆绑清仓]';
  }
}
```

**验收**：DeepSeek 返回"捆绑清仓"时，如果对应产品退货率 >= 25%，自动覆盖为"暂停采购"并追加纠偏标记。

---

## 改动 6（升级）：AI 零售顾问对话面板

### 需求确认

用户选择 ABA 方案：
- **角色**：零售顾问（复用 COMMERCIAL_RETAIL_PROMPT 业务上下文）
- **历史**：文件持久化（`logs/chat/YYYY-MM-DD.json`）
- **隔离**：共享对话（所有账号看到同一历史）

### 6.1 后端对话服务

**新增**：`retailDiagnosisService.ts` 底部新增对话逻辑

- `CHAT_SYSTEM_PROMPT` — 零售顾问角色定义（广西规划馆业务上下文，约束不推新媒体）
- `appendChatMessage()` / `getChatHistory()` — 文件日志读写
- `callDeepSeekChat()` — 复用 DeepSeek 调用链（带重试）
- `chatWithRetailAI()` — 主入口，带错误兜底

### 6.2 对话端点

**修改**：`feedbackController.ts` 新增两个方法

- `POST /api/retail/chat` — 发送消息，AI 响应，返回 `reply`
- `GET /api/retail/chat` — 获取对话历史（最多 100 条）

**修改**：`routes/feedback.ts` 路由注册

### 6.3 CMS 对话面板

**重写**：`feedback.vue` → 聊天 UI

- 消息气泡（左：AI 助理 / 右：用户）
- Ctrl+Enter 发送
- 页面加载时自动拉取历史
- `renderMarkdown()` 简单渲染（加粗 / 代码块）

### 6.4 API 层

**新增**：`retail.ts` 新增两个方法

- `chatWithAI({ message })` → `POST /api/retail/chat`
- `getChatHistory(limit)` → `GET /api/retail/chat`

---

## 质量门禁

| 门禁 | 结果 |
|------|------|
| TypeScript server | 0 errors |
| TypeScript CMS | 0 errors |
| Build server | ✅ |
| Build CMS | ✅ (2503 modules) |

---

## 相关决策点（已确认）

- `refundAlerts[].refundRate` ≠ `slowMovingProducts[].refundRate`
  - 前者：退货次数 / 全店总退货次数（比例）
  - 后者：退款件数 / (销售件数 + 退款件数) × 100（产品自身退货率）
- 改动 4 判断必须用后者
- 对话日志存储路径：`logs/chat/YYYY-MM-DD.json`，每行一条 JSON
- 对话共享：所有账号看到相同历史（不按账号隔离）
- AI 数据注入：每次对话自动附带近30天零售数据（KPI + Top5 + 风险品），AI 回答带真实数据

---

## 附录：AI 对话数据增强（2026-05-28 追加）

### 改动内容

原版 `chatWithRetailAI` 只传文字历史，没有零售数据上下文，导致 AI 只能给出通用建议。

**升级后**：
- 每次调用 DeepSeek 前，先查 `calcAggregatedSummary`（近30天）
- 将 KPI + Top5 利润 + 风险品注入 `CHAT_SYSTEM_PROMPT`
- AI 回复时直接引用真实数据

### 数据注入模板示例

```
## 当前近30天零售数据摘要
- 时间范围：2026-04-28 ~ 2026-05-28
- 成交笔数：1,248 笔
- 实收金额：¥89,324.50
- 毛利额：¥23,456.78（毛利率 26.3%）
- 退货率：3.2%（40笔，退款 ¥2,856.00）
- 客单价：¥71.6

### 利润贡献 Top5（按利润额排序）
1. 壮锦双肩包 — 利润 ¥4,560.00（占比 19.5%）
2. 壮锦领带 — 利润 ¥3,200.00（占比 13.7%）
3. 富桂擦手巾 — 利润 ¥2,100.00（占比 9.0%）
...

### 风险品预警
- 钥匙扣：退货率 66.7%，销量 6件，风险标签：[高退货]
- 五福娃娃：退货率 15.2%，销量 48件，风险标签：[滞销]
```

### 新增文件

无（全部复用现有模块）

### 修改文件

- `retailDiagnosisService.ts`：新增 `callDeepSeekChatWithData()`、`buildInjectedDataPrompt()`
- `retailDiagnosisService.ts`：`CHAT_SYSTEM_PROMPT` 增加 `{INJECTED_DATA}` 占位符，运行时替换