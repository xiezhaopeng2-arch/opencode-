---
doc_type: feature-design
slug: dashboard-v2
title: 大盘汇总模块 v2 — 商业级经营分析增强
created: 2026-05-28
status: draft
summary: >
  基于店长视角诊断，补齐7项缺失的商业分析能力：目标管理、移动均线、
  报表导出(PDF+Excel)、存货周转、促销ROI、客户价值分析、首页Dashboard增强。
  分三轮推进，不破坏已有算子6+零售仪表盘。
tags: [dashboard, retail-analytics, kpi, export, customer-ltv]
depends_on: retail-analysis-enhancement
---

# 大盘汇总模块 v2 — 商业级经营分析增强

## 需求摘要

当前系统（2026-05-27 经三轮迭代完成）的零售分析能力已覆盖：6算子聚合引擎、差额拆解、客群分群、
ABC品类矩阵、AI商业诊断。但店长视角诊断暴露7项缺口——这些不是"锦上添花"，而是真实店长每天
做决策时需要的硬信息。

本次增强按三轮推进，每轮产出独立可验收的增量。

## 0. 术语约定

| 术语 | 含义 | 来源 |
|------|------|------|
| 移动均线(MA) | 7日/30日销售额滑动平均值 | 新概念 |
| 完成率 | 当前值 / 月度目标 × 100% | 新概念 |
| 目标配置 | 月度经营目标（销售额/客单价/退货率上限/毛利率底线） | 新表 target_config |
| 周转天数 | 平均库存 / 日均销量 | 新算子 |
| 促销ROI | 促销期增量毛利 - 促销让利成本 | 新算子 |
| 复购率 | 购买≥2次的用户 / 总购买用户 | 新算子 |
| 流失预警 | 最近一次购买距今 > 90天且有历史消费的用户 | 新算子 |

## 1. 决策与约束

### 1.1 放置位置

| 新增内容 | 放置位置 | 理由 |
|---------|---------|------|
| 目标配置CRUD | `targetService.ts` + `targetController.ts` + 新路由 `/api/stats/targets` | 独立服务，不属于已有statService |
| 移动均线 | `statService.ts` 新增 `getMovingAverage()` 方法 | 是对已有统计查询的增强 |
| 报表导出 | `reportExportService.ts` + `reportExportController.ts` + 新路由 `/api/export/*` | 全新子系统，PDF生成用 puppeteer |
| 存货周转 | `retail-engine.service.ts` 新增 `calcInventoryTurnover()` 算子 | 与已有算子平级 |
| 促销ROI | `retail-engine.service.ts` 新增 `calcPromoROI()` 算子 | 已有算子3(促销弹性)的兄弟 |
| 客户价值 | `customerAnalyticsService.ts` + `customerController.ts` + 新路由 `/api/stats/customers` | 全新分析维度 |
| 前端页面 | 见第2节改动清单 | — |

> 判定原则：与已有 statService/retailEngine 逻辑耦合的加方法；全新维度的建独立服务。

### 1.2 不做什么

- ❌ 不建实时数据流（所有计算基于已有定时统计 + 按需查询）
- ❌ 不改 Prisma schema 中已有表结构（只新增 model）
- ❌ 不做移动端适配（用户端不暴露这些页面）
- ❌ 不做数据钻取/下钻（点击KPI卡片跳转到已有详情页即可）
- ❌ 不做多店铺/多门店（当前单店场景）
- ❌ 报表不接第三方BI（PowerBI/Tableau）

### 1.3 目标管理的建议

用户问"目标值是硬编码还是后台配置页"——**建议：后台配置页，但极简设计。**

理由：
1. 文创商城有明显的淡旺季（节假日 vs 工作日、旅游季 vs 淡季），每月目标不同
2. 管理员（店长）需要不依赖开发就能调整目标
3. 但这不是 KPI 考核系统，不要做成复杂的指标树

具体方案：
- 一张 `target_config` 表，按月存储 5 个数字
- 一个 CMS 配置页（`system/targets.vue`），一个表单搞定
- 默认值兜底：当月无配置时用上月值，上月也无则用最近3个月均值
- 页面上仅展示"完成率"一个衍生指标，不搞"达成进度条/趋势对比/部门拆解"

### 1.4 报表导出：PDF + Excel 都要

用户确认两个都要。分工：

| 格式 | 场景 | 技术方案 |
|------|------|---------|
| PDF | 管理层汇报、打印张贴 | puppeteer 渲染 HTML 模板 → PDF |
| Excel | 财务二次加工、数据透视 | exceljs 流式生成 .xlsx |

两个端点：
- `POST /api/export/report` { format: 'pdf'|'xlsx', dateRange, sections[] }
- sections 可选：`['kpi', 'trend', 'category', 'product', 'customer']`

### 1.5 复杂度档位

走默认档位。无 SDK 暴露、无高并发需求、无实时计算。所有查询为 Prisma 单次聚合，
不需要消息队列/缓存层。

## 2. 名词层与编排层

### 2.1 名词层 — 新增类型

```typescript
// === 目标管理 ===
interface TargetConfig {
  id: number;
  year: number;          // 2026
  month: number;         // 5 (1-12)
  salesTarget: number;   // 月度销售目标（元）
  orderTarget: number;   // 月度订单目标（笔）
  avgOrderTarget: number;// 客单价目标（元）
  refundRateCap: number; // 退货率上限（%）
  marginFloor: number;   // 毛利率底线（%）
  createdAt: Date;
  updatedAt: Date;
}

interface TargetCompletion {
  metric: string;        // 'sales' | 'orders' | 'avgOrder' | 'refundRate' | 'margin'
  current: number;       // 当前值
  target: number;        // 目标值
  completionRate: number;// 完成率 0-100，退货率是反向的（越低越好）
  direction: 'higher_better' | 'lower_better'; // 正向/反向指标
  status: 'ahead' | 'on_track' | 'behind';
}

// === 移动均线 ===
interface MovingAverage {
  date: string;
  daily: number;         // 当日值
  ma7: number;           // 7日均线
  ma30: number;          // 30日均线
}

// === 存货周转 ===
interface InventoryTurnover {
  productName: string;
  category: string;
  currentStock: number;  // 当前库存
  dailyAvgSales: number; // 日均销量（近30天）
  turnoverDays: number;  // 周转天数 = 库存/日均销量
  status: 'healthy' | 'warning' | 'critical'; // <30天/30-60天/>60天
}

// === 促销ROI ===
interface PromoROI {
  productName: string;
  promoName: string;     // 促销活动名称
  promoPeriod: { start: string; end: string };
  incrementalRevenue: number;  // 增量收入（促销期-基线期）
  incrementalProfit: number;   // 增量毛利
  discountCost: number;  // 让利成本（原价×销量 - 折后×销量）
  netBenefit: number;    // 净收益 = 增量毛利 - 让利成本
  roi: number;           // ROI = 净收益 / 让利成本（>1 赚钱，<1 亏钱）
}

// === 客户价值 ===
interface CustomerAnalytics {
  totalBuyers: number;        // 总购买用户数
  repurchaseRate: number;     // 复购率（%）
  avgLTV: number;             // 平均客户生命周期价值（元）
  churnWarningCount: number;  // 流失预警用户数（>90天未购买）
  topBuyers: Array<{          // TOP5高价值客户
    userId: number;
    nickname: string;
    totalSpent: number;
    orderCount: number;
    lastOrderDate: string;
  }>;
}

// === 报表导出 ===
interface ExportRequest {
  format: 'pdf' | 'xlsx';
  dateRange: { startDate: string; endDate: string };
  sections: Array<'kpi' | 'trend' | 'category' | 'product' | 'customer'>;
}
```

### 2.2 编排层 — 主流程图

```
                    ┌─────────────────────┐
                    │   CMS 首页 Dashboard  │
                    │   (dashboard/index)   │
                    └──────────┬──────────┘
                               │
            ┌──────────────────┼──────────────────┐
            ▼                  ▼                   ▼
   ┌────────────────┐  ┌──────────────┐  ┌────────────────┐
   │ /api/stats/     │  │ /api/stats/  │  │ /api/stats/    │
   │ dashboard       │  │ targets      │  │ customers      │
   │ (增强版)        │  │ (新增CRUD)   │  │ (新增)         │
   └───────┬────────┘  └──────┬───────┘  └───────┬────────┘
           │                  │                   │
   ┌───────▼────────┐  ┌──────▼───────┐  ┌───────▼────────┐
   │ statService     │  │ targetService│  │ customer       │
   │ +grossMargin    │  │ (新建)       │  │ Analytics      │
   │ +movingAvg      │  │              │  │ Service (新建) │
   │ +targetComp     │  │              │  │                │
   └───────┬────────┘  └──────┬───────┘  └───────┬────────┘
           │                  │                   │
   ┌───────▼──────────────────▼───────────────────▼────────┐
   │                    Prisma / MySQL                      │
   │  Order + PosSale + Product + User + target_config     │
   └───────────────────────────────────────────────────────┘


   ┌─────────────────────┐     ┌──────────────────────┐
   │ 零售仪表盘 (retail)  │     │ 报表导出              │
   │ retail-dashboard     │     │ /api/export/report    │
   └──────────┬──────────┘     └──────────┬───────────┘
              │                           │
   ┌──────────▼──────────┐     ┌──────────▼───────────┐
   │ retail-engine        │     │ reportExportService   │
   │ +calcInventoryTurn   │     │ (新建)                │
   │ +calcPromoROI        │     │ puppeteer + exceljs   │
   └─────────────────────┘     └───────────────────────┘
```

### 2.3 挂载点清单

按"删了它 feature 是否消失"判据收紧：

| # | 挂载点 | 登记位置 |
|---|--------|---------|
| 1 | `/api/stats/dashboard` 响应新增 `grossMargin`、`targetCompletion`、`movingAvg` 字段 | statService |
| 2 | `/api/stats/targets` 路由组（GET/POST/PUT/DELETE） | routes/index.ts |
| 3 | `/api/retail/turnover` 新端点 | retail-ai.ts |
| 4 | `/api/retail/promo-roi` 新端点 | retail-ai.ts |
| 5 | `/api/stats/customers` 新端点 | stat.ts |
| 6 | `/api/export/report` 新端点 | routes/index.ts |
| 7 | CMS 路由注册 `views/report/export.vue`、`views/customer/analytics.vue`、`views/system/targets.vue` | router/index.ts |
| 8 | CMS 侧边栏菜单加"经营报表"、"客户分析"入口 | layout/Sidebar.vue |

共 8 个挂载点，在 4-8 的正常区间上限。各挂载点均为独立注册，互不耦合。

### 2.4 推进策略（三轮）

```
Round 1（止血 — P1）          Round 2（补基础 — P1+P2）      Round 3（精细化 — P2+P3）
┌─────────────────────┐      ┌─────────────────────┐      ┌─────────────────────┐
│ 后端：               │      │ 后端：               │      │ 后端：               │
│ statService          │      │ targetService(新)    │      │ retail-engine        │
│  +grossMargin        │      │  +CRUD全方法         │      │  +calcInventoryTurn  │
│  +getMovingAverage   │      │ reportExportServ(新) │      │  +calcPromoROI       │
│  +getTargetCompletion│      │  +generatePDF        │      │ customerAnalytics(新)│
│                      │      │  +generateExcel      │      │  +getRepurchaseRate  │
│ 前端：               │      │                      │      │  +getLTV             │
│ dashboard/index.vue  │      │ 前端：               │      │  +getChurnWarning    │
│  +趋势箭头+毛利率     │      │ system/targets.vue(新)│     │                      │
│ sales/Detail.vue     │      │ report/export.vue(新) │     │ 前端：               │
│  +MA线toggle          │      │ 首页+零售仪表盘       │      │ customer/analytics   │
│                      │      │  +完成率显示          │      │  .vue (新)           │
│ DB：无变更            │      │ retail-dashboard    │      │                      │
│                      │      │  +周转天数卡片        │      │ DB：无变更            │
│ 退出信号：           │      │                      │      │                      │
│ 首页KPI带↑↓和完成率   │      │ DB：                 │      │ 退出信号：           │
│ 趋势图有MA线          │      │ Prisma新增           │      │ 促销活动能算净赚还是亏 │
│                      │      │ target_config model  │      │ 客户页显示复购率+流失  │
│                      │      │ export_record model  │      │                      │
│                      │      │                      │      │                      │
│                      │      │ 退出信号：           │      │                      │
│                      │      │ 设定目标后能看到完成率 │      │                      │
│                      │      │ 能下载PDF+Excel报表   │      │                      │
└─────────────────────┘      └─────────────────────┘      └─────────────────────┘
```

## 3. 验收契约

### 3.1 Round 1 验收场景

**场景 1A：首页 Dashboard 不再是裸数字**
```
给定：今日销售额 ¥12,500，昨日 ¥10,000，今日毛利率 35%
当：店员打开 CMS 首页
则：
  - 销售额卡片显示 "¥12,500 ↑ +25%"（绿色箭头）
  - 新增毛利卡片显示 "毛利率 35.0%"
  - 新增用户卡片显示趋势箭头
```

**场景 1B：趋势图支持移动均线**
```
给定：近30天销售数据有波动
当：在销售详情页点击"7日均线"toggle
则：折线图上出现第二条平滑的MA7线
当：点击"30日均线"toggle
则：出现第三条更平滑的MA30线
当：关闭toggle
则：MA线消失，恢复原始折线
```

**场景 1C：MA数据不足时的边界处理**
```
给定：只有3天的销售数据
当：请求7日均线
则：前6天返回 null，不画线，不报错
```

### 3.2 Round 2 验收场景

**场景 2A：目标管理完整流程**
```
给定：5月目标：销售额 ¥150,000，客单价 ¥80，退货率上限 5%
当：在 CMS 系统设置 > 目标管理 填写并保存
则：target_config 表插入一条记录
当：返回首页 Dashboard
则：- 销售额卡片显示 "¥12,500 / ¥150,000 (8.3%)" → 红色"落后"
    - 客单价卡片显示 "¥82.5 / ¥80 (103.1%)" → 绿色"超额"
    - 退货率 3.2% vs 上限 5% → 绿色"健康"
```

**场景 2B：目标未配置时的兜底**
```
给定：当月无 target_config 记录
当：请求完成率
则：取上月目标值；上月也无 → 取近3月均值；全部无 → 显示"未设定目标"
```

**场景 2C：PDF报表导出**
```
给定：选择日期范围 2026-05-01 ~ 2026-05-28，勾选 KPI+品类+商品
当：点击"导出PDF"
则：puppeteer渲染HTML模板 → 生成PDF → 浏览器下载
验证：PDF包含 KPI汇总表、品类饼图、商品Top10表格
```

**场景 2D：Excel报表导出**
```
给定：同样参数
当：点击"导出Excel"
则：exceljs流式生成 .xlsx → 浏览器下载
验证：每个section一个sheet，数据可做透视表
```

### 3.3 Round 3 验收场景

**场景 3A：存货周转天数**
```
给定：壮锦领带库存 50 条，近30天日均销量 0.8 条
当：查询 /api/retail/turnover
则：周转天数 = 50/0.8 = 63 天，状态 "warning"（>60天）
```

**场景 3B：促销ROI**
```
给定：五福娃娃 5月1-7日 8折促销，销量从日均3件→8件，让利 ¥12/件
当：查询 /api/retail/promo-roi
则：增量毛利 = (8-3)×7×(58×0.8-成本)，让利 = 8×7×12
    净收益 = 增量毛利 - 让利成本
    若净收益>0 → ROI > 1 → "本次活动盈利"
```

**场景 3C：客户复购率**
```
给定：总购买用户 320 人，购买≥2次的 45 人
当：查询 /api/stats/customers
则：复购率 = 45/320 = 14.1%
    LTV = 所有用户总消费 / 320
    流失预警 = 最近购买>90天 的用户列表
```

### 3.4 明确不做（反向核对）

- [ ] 没有实时 websocket 推送 → 确认无 socket.io 依赖
- [ ] 没有用户端暴露 → 确认新路由全在 CMS 权限下
- [ ] 没有修改 PosSale 表 → grep 确认无 ALTER TABLE
- [ ] 没有删除任何已有 API 字段 → 回归套件确认
- [ ] 报表导出不超 30 秒 → 用 5000 条数据测试

## 4. 跨层纪律

### 4.1 错误语义

| 场景 | 返回 |
|------|------|
| 目标不存在 | `{ completionRate: null, status: 'no_target' }` 不报错 |
| 导出数据为空 | 生成空报表（PDF: "所选范围内无数据"；Excel: 空sheet） |
| MA数据不足 | 对应日期返回 null，前端跳过画线 |
| Prisma 查询超时 | 500 Internal Error + "数据量过大，请缩小日期范围" |

### 4.2 幂等性

- `POST /api/stats/targets` 同月重复提交 → upsert（唯一键 year+month）
- `POST /api/export/report` 每次生成新文件，不做去重缓存（数据实时性优先）

### 4.3 可观测点

每个新端点打印结构化日志：
```
[Stats] GET /api/stats/dashboard enhanced → 耗时 45ms
[Export] POST /api/export/report pdf → 文件 1.2MB → 耗时 8.3s
[Retail] GET /api/retail/turnover → 返回 23 条 → 耗时 120ms
```

### 4.4 依赖清单

| 依赖 | 用途 | 安装方式 |
|------|------|---------|
| puppeteer | PDF 渲染 | `npm i puppeteer` (server) |
| exceljs | Excel 生成 | `npm i exceljs` (server) |
| echarts | 前端图表已有 | 无需新增 |

puppeteer 备选方案：若 WSL 环境 Chromium 启动失败 → 降级为 `html-pdf` 或 `pdfkit`。
此项在 Round 2 Step 2.3 实施时检测 WSL 兼容性后再定。

---

## 附录：Prisma Schema 新增

```prisma
// 目标配置表
model TargetConfig {
  id              Int      @id @default(autoincrement())
  year            Int
  month           Int
  salesTarget     Float    @default(0)
  orderTarget     Int      @default(0)
  avgOrderTarget  Float    @default(0)
  refundRateCap   Float    @default(5.0)
  marginFloor     Float    @default(30.0)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@unique([year, month])
}

// 导出记录表（审计用）
model ExportRecord {
  id          Int      @id @default(autoincrement())
  format      String   // 'pdf' | 'xlsx'
  sections    String   // JSON array: '["kpi","trend"]'
  dateStart   DateTime
  dateEnd     DateTime
  fileSize    Int      // 字节
  operatorId  Int?
  createdAt   DateTime @default(now())
}
```
