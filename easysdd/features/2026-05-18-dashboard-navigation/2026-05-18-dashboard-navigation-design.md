---
doc_type: feature-design
feature_slug: dashboard-navigation
status: draft
created: 2026-05-18
author: AI Agent
tags: [cms, dashboard, navigation, sales-detail]
---

# 仪表盘卡片导航与销售详情功能设计

## 1. 需求摘要

### 1.1 用户故事
作为 CMS 管理员，我希望：
- 点击仪表盘上的统计卡片（今日订单、今日销售额、新增用户、在售商品）能够跳转到对应的详情页面
- 能够查看商城的销售情况，特别是点击"今日销售额"时能看到详细的销售数据

### 1.2 核心需求
1. **卡片点击跳转**：4 个统计卡片均可点击，跳转到对应模块的列表页
2. **销售详情页面**：新增销售详情页面，**默认展示全部销售数据**，支持按日期筛选

### 1.3 成功标准
- 点击任意统计卡片能正确跳转
- 销售详情页面能正确展示全部销售数据，支持日期筛选
- 不影响现有仪表盘功能

## 2. 设计方案

### 2.1 卡片点击跳转映射

| 卡片 | 跳转路径 | 目标页面 | 说明 |
|------|---------|---------|------|
| 今日订单 | `/admin/order/list?date=today` | 订单列表页 | 筛选今日订单 |
| 今日销售额 | `/admin/sales/detail` | 销售详情页 | **新增页面**，默认展示全部销售数据 |
| 新增用户 | `/admin/user/list?date=today` | 用户列表页 | 筛选今日新增 |
| 在售商品 | `/admin/product/list?status=on_sale` | 商品列表页 | 筛选在售商品 |

### 2.2 前端改造

#### 2.2.1 修改 `dashboard/index.vue`

**改动点 1：为 stat-card 添加点击样式和事件**

```vue
<!-- 原代码 -->
<el-card shadow="hover" class="stat-card">

<!-- 新代码 -->
<el-card shadow="hover" class="stat-card clickable" @click="handleCardClick('orders')">
```

**改动点 2：添加卡片点击处理函数**

```ts
// 新增函数
function handleCardClick(cardType: string) {
  const routes: Record<string, string> = {
    orders: '/order/list?date=today',
    sales: '/sales/detail',
    users: '/user/list?date=today',
    products: '/product/list?status=on_sale',
  }
  if (routes[cardType]) {
    router.push(routes[cardType])
  }
}
```

**改动点 3：添加点击样式**

```scss
.stat-card {
  // 现有样式...
  
  &.clickable {
    cursor: pointer;
    transition: transform 0.2s, box-shadow 0.2s;
    
    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    }
  }
}
```

### 2.3 销售详情页面

#### 2.3.1 新建文件 `src/views/sales/Detail.vue`

页面结构：
```
SalesDetail
├── 页面标题：销售详情
├── 日期筛选器（可选，默认不筛选，展示全部数据）
├── 销售概览卡片
│   ├── 总销售额
│   ├── 订单数
│   ├── 客单价
│   └── 退款金额
├── 销售趋势图（ECharts）
└── 销售明细表格（支持分页）
    ├── 订单号
    ├── 商品名称
    ├── 买家
    ├── 金额
    ├── 支付方式
    ── 下单时间
```

#### 2.3.2 API 接口

**新增后端接口**：`GET /stats/sales/detail`

请求参数：
```ts
{
  date?: string       // 格式 YYYY-MM-DD，不传则查询全部数据
  startDate?: string  // 格式 YYYY-MM-DD，日期范围起始（可选）
  endDate?: string    // 格式 YYYY-MM-DD，日期范围结束（可选）
  page?: number       // 页码，默认 1
  pageSize?: number   // 每页条数，默认 20
}
```

响应结构：
```ts
interface SalesDetail {
  summary: {
    totalSales: number      // 总销售额
    orderCount: number      // 订单数
    avgOrderValue: number   // 客单价
    refundAmount: number    // 退款金额
  }
  trend: Array<{
    hour: number            // 小时 0-23
    sales: number           // 该小时销售额
    orders: number          // 该小时订单数
  }>
  items: Array<{
    orderNo: string         // 订单号
    productName: string     // 商品名称
    buyer: string           // 买家昵称
    amount: number          // 金额
    payMethod: string       // 支付方式
    createdAt: string       // 下单时间
  }>
}
```

### 2.4 路由配置

在 `src/router/index.ts` 中添加：

```ts
{
  path: 'sales/detail',
  name: 'SalesDetail',
  component: () => import('@/views/sales/Detail.vue'),
  meta: { title: '销售详情', icon: 'DataAnalysis' },
}
```

### 2.5 后端改造

#### 2.5.1 新增 Controller

文件：`creative-mall-server/src/controllers/stats.controller.ts`

```ts
export const getSalesDetail = async (ctx: Context) => {
  const { date, startDate, endDate, page = 1, pageSize = 20 } = ctx.query
  
  // 如果传入了具体日期，转换为日期范围
  let queryStartDate = startDate
  let queryEndDate = endDate
  if (date) {
    queryStartDate = date
    queryEndDate = date
  }
  
  // 查询逻辑...
  // 不传日期参数时查询全部数据
  // 传日期参数时按日期范围筛选
  
  ctx.body = {
    code: 200,
    data: {
      summary: salesDetail.summary,
      trend: salesDetail.trend,
      items: salesDetail.items,
      pagination: { page, pageSize, total }
    },
  }
}
```

#### 2.5.2 新增路由

文件：`creative-mall-server/src/routes/stats.routes.ts`

```ts
router.get('/sales/detail', statsController.getSalesDetail)
```

## 3. 验收标准

### 3.1 功能验收
- [ ] 点击"今日订单"卡片跳转到订单列表页，且筛选今日订单
- [ ] 点击"今日销售额"卡片跳转到销售详情页，默认展示全部销售数据
- [ ] 点击"新增用户"卡片跳转到用户列表页，且筛选今日新增
- [ ] 点击"在售商品"卡片跳转到商品列表页，且筛选在售商品
- [ ] 销售详情页默认展示全部销售数据（不限日期）
- [ ] 销售详情页支持按单个日期筛选
- [ ] 销售详情页支持按日期范围筛选
- [ ] 销售详情页正确展示销售概览数据
- [ ] 销售详情页正确展示销售趋势图
- [ ] 销售明细表格支持分页

### 3.2 交互验收
- [ ] 卡片 hover 时有视觉反馈（上移 + 阴影加深）
- [ ] 卡片鼠标指针变为手型
- [ ] 点击卡片有明确的跳转行为

### 3.3 数据验收
- [ ] 销售数据与仪表盘显示数据一致
- [ ] 销售明细表格数据完整准确
- [ ] 趋势图数据正确渲染

## 4. 推进步骤

### Step 1：后端 API 开发
1. 创建 `getSalesDetail` Controller 方法
2. 添加路由配置
3. 编写单元测试

### Step 2：前端路由配置
1. 在 router 中添加销售详情页路由

### Step 3：仪表盘卡片改造
1. 为 stat-card 添加 clickable 样式类
2. 添加 @click 事件处理
3. 实现 handleCardClick 函数

### Step 4：销售详情页开发
1. 创建 Detail.vue 页面文件
2. 实现页面布局和组件
3. 集成 ECharts 趋势图
4. 实现日期筛选功能

### Step 5：联调测试
1. 前后端联调
2. 功能验收测试
3. 修复问题

## 5. 技术决策

### 5.1 为什么不创建独立的 StatCard 组件？
当前仪表盘只有 4 个卡片，且结构简单，抽取组件会增加复杂度。如果后续卡片数量增加或样式差异化变大，再考虑重构为组件。

### 5.2 销售详情页放在哪里？
放在 `/admin/sales/detail` 路径下，与订单、商品等模块平级。这样便于后续扩展其他销售相关页面（如销售报表、销售分析等）。

### 5.3 日期筛选如何实现？
使用 Element Plus 的 `el-date-picker` 组件，**默认不传日期参数，展示全部数据**。用户可选择单个日期或日期范围进行筛选，选择后重新请求 API 获取过滤后的数据。

## 6. 风险与注意事项

### 6.1 风险
- 后端可能需要关联查询订单、商品、用户多张表，性能需要注意
- 销售明细表格数据量大时需要分页

### 6.2 注意事项
- 确保跳转时携带正确的筛选参数
- 销售详情页需要处理空数据状态
- 趋势图需要处理无数据情况

## 7. 相关文件清单

### 需要修改的文件
- `creative-mall-cms/src/views/dashboard/index.vue`
- `creative-mall-cms/src/router/index.ts`
- `creative-mall-server/src/routes/stats.routes.ts`
- `creative-mall-server/src/controllers/stats.controller.ts`

### 需要新建的文件
- `creative-mall-cms/src/views/sales/Detail.vue`
- `creative-mall-cms/src/api/modules/sales.ts`（可选，可复用 statistics.ts）
