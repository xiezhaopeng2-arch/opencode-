---
doc_type: feature-design
feature_slug: dashboard-realtime
status: draft
created: 2026-05-12
author: AI
reviewed: false
---

# 仪表盘实时数据改造 - 设计方案

## 1. 需求摘要

**当前问题**：CMS 仪表盘（`creative-mall-cms/src/views/dashboard/index.vue`）中，顶部 4 个统计卡片已经通过 API 获取实时数据，但**待处理事项**和**最近订单**两个区域仍然是硬编码的 demo 数据。

**目标**：将待处理事项（待付款订单、待发货订单、待处理退款、库存预警）和最近订单列表改为从后端 API 获取实时数据。

## 2. 现状分析

### 2.1 前端已有能力

| 模块 | 状态 | 说明 |
|------|------|------|
| 顶部统计卡片 | ✅ 已实时 | 通过 `getDashboardOverview()` 调用 `/api/stats/dashboard` |
| 待处理事项 | ❌ 硬编码 | `pendingTasks` 数组写死 count 值 |
| 最近订单 | ❌ 硬编码 | `recentOrders` ref 写死 4 条数据 |

### 2.2 后端已有能力

| API | 路径 | 说明 |
|-----|------|------|
| Dashboard 概览 | `GET /api/stats/dashboard` | 返回 today/yesterday/trends，statService 中已有 lowStockCount 计算逻辑 |
| 订单列表 | `GET /api/admin/orders` | 支持 status 筛选和分页 |

### 2.3 关键发现

`statService.getDashboardOverview()` 内部已经计算了 `lowStockCount`（在 `getProductStat` 中），但没有返回给前端。同时，待处理事项需要的 4 个 count 值都可以通过查询订单表获得。

## 3. 设计方案

### 3.1 后端改造：扩展 Dashboard API

**方案**：在 `getDashboardOverview` 的返回中增加 `pendingTasks` 和 `recentOrders` 字段，让前端一次调用获取所有仪表盘数据。

**改动文件**：
- `creative-mall-server/src/services/statService.ts` — 增加查询逻辑
- `creative-mall-server/src/controllers/statController.ts` — 无需改动（直接透传）
- `creative-mall-cms/src/api/modules/statistics.ts` — 更新 TypeScript 类型定义

**后端改动详情**：

在 `statService.ts` 的 `getDashboardOverview()` 方法中，增加以下查询：

```typescript
// 查询各状态订单数量
const [pendingPayCount, pendingShipCount, refundingCount] = await Promise.all([
  prisma.order.count({ where: { status: 1 } }),
  prisma.order.count({ where: { status: 2 } }),
  prisma.order.count({ where: { status: 5 } }),
])

// 查询最近 5 条订单
const recentOrders = await prisma.order.findMany({
  orderBy: { createdAt: 'desc' },
  take: 5,
  select: {
    orderNo: true,
    receiver: true,  // 收货人即买家
    payAmount: true,
    status: true,
  },
})
```

**返回结构扩展**：

```typescript
export interface DashboardOverview {
  today: { ... }
  yesterday: { ... }
  trends: { ... }
  // 新增
  pendingTasks: {
    pendingPay: number    // 待付款
    pendingShip: number   // 待发货
    refunding: number     // 退款中
    lowStock: number      // 库存预警
  }
  recentOrders: Array<{
    orderNo: string
    buyer: string         // receiver 映射为 buyer
    amount: number        // payAmount 映射为 amount
    status: number
  }>
}
```

### 3.2 前端改造

**改动文件**：
- `creative-mall-cms/src/views/dashboard/index.vue` — 接入新字段
- `creative-mall-cms/src/api/modules/statistics.ts` — 更新类型定义

**前端改动详情**：

1. `pendingTasks` 从 `const` 改为 `ref`，在 `loadDashboardData` 中赋值
2. `recentOrders` 直接使用 API 返回的数据
3. 删除硬编码数据

```typescript
// pendingTasks 改为 ref
const pendingTasks = ref([
  { id: 1, name: '待付款订单', count: 0, icon: 'Wallet', path: '/order/list?status=1' },
  { id: 2, name: '待发货订单', count: 0, icon: 'Box', path: '/order/list?status=2' },
  { id: 3, name: '待处理退款', count: 0, icon: 'RefreshLeft', path: '/order/list?status=5' },
  { id: 4, name: '库存预警', count: 0, icon: 'Warning', path: '/product/list' },
])

// 在 loadDashboardData 中更新
const data = await getDashboardOverview()
pendingTasks.value[0].count = data.pendingTasks.pendingPay
pendingTasks.value[1].count = data.pendingTasks.pendingShip
pendingTasks.value[2].count = data.pendingTasks.refunding
pendingTasks.value[3].count = data.pendingTasks.lowStock
recentOrders.value = data.recentOrders
```

### 3.3 改动范围总结

| 文件 | 改动类型 | 说明 |
|------|----------|------|
| `server/src/services/statService.ts` | 修改 | getDashboardOverview 增加 pendingTasks 和 recentOrders 查询 |
| `cms/src/api/modules/statistics.ts` | 修改 | DashboardOverview 类型增加新字段 |
| `cms/src/views/dashboard/index.vue` | 修改 | 接入实时数据，删除硬编码 |

**不涉及**：
- 不需要新增 API 路由
- 不需要修改数据库 schema
- 不需要改动订单/商品列表页面

## 4. 验收标准

### 4.1 功能验收

- [ ] 仪表盘加载时，待处理事项 4 个 count 值显示真实数据（非 0 且非硬编码值）
- [ ] 最近订单列表显示真实订单数据（订单号、买家、金额、状态）
- [ ] 点击待处理事项的"去处理"按钮能正确跳转到对应筛选条件的订单列表页
- [ ] 点击"查看全部"能跳转到订单列表页
- [ ] 数据加载失败时有错误提示（已有 ElMessage.error）

### 4.2 数据准确性验收

- [ ] 待付款订单数 = 数据库中 status=1 的订单总数
- [ ] 待发货订单数 = 数据库中 status=2 的订单总数
- [ ] 待处理退款数 = 数据库中 status=5 的订单总数
- [ ] 库存预警数 = 数据库中 stock<10 且 isDelete=false 的商品数
- [ ] 最近订单按创建时间倒序排列，最多显示 5 条

### 4.3 边界情况

- [ ] 数据库无订单时，待处理事项显示 0，最近订单显示空表格
- [ ] 数据库无商品时，库存预警显示 0
- [ ] API 请求失败时，显示错误提示，不阻断页面渲染

## 5. 推进步骤

1. **后端**：修改 `statService.ts`，在 `getDashboardOverview` 中增加 pendingTasks 和 recentOrders 查询
2. **前端类型**：更新 `statistics.ts` 中的 `DashboardOverview` 接口定义
3. **前端视图**：修改 `dashboard/index.vue`，接入实时数据
4. **自测**：启动后端和 CMS，验证仪表盘数据显示正确
5. **验收**：用户确认数据准确
