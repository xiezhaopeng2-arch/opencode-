---
doc_type: feature-design
title: 数据统计报表模块
version: 1.0
created: 2026-04-21
updated: 2026-04-21
status: draft
feature_dir: easysdd/features/2026-04-21-data-statistics
slug: data-statistics
type: backend-api + frontend-integration + database
tags: [statistics, dashboard, api, prisma, reports]
---

# 数据统计报表模块设计方案

## 需求摘要

根据 PRODUCT_ROADMAP.md 第一阶段要求，需要为广西规划馆文创商城实现数据统计报表模块，包括：

1. **销售统计API**：销售额、订单量、客单价等统计接口
2. **用户统计API**：用户数、新增用户、活跃用户等统计接口  
3. **商品统计API**：商品销量、库存、浏览量等统计接口
4. **Dashboard数据对接**：CMS管理后台Dashboard显示真实统计数据
5. **统计数据定时计算**：使用定时任务预计算统计数据，减少实时查询压力

## 当前状态

| 层级 | 状态 | 说明 |
|------|------|------|
| CMS Dashboard UI | ✅ 已完成 | `creative-mall-cms/src/views/dashboard/index.vue` 有统计卡片UI |
| Dashboard数据 | ❌ 硬编码 | 当前使用硬编码数据（orderCount: 128, salesAmount: '12,580.00'） |
| 统计API接口 | ❌ 缺失 | 无统计相关controller/service/route |
| 定时计算任务 | ❌ 缺失 | 无定时任务预计算统计数据 |
| 统计数据表 | ❌ 缺失 | 无专门的统计数据存储表 |

## 设计方案

### 1. 数据库层 — 新增统计相关表

在 `prisma/schema.prisma` 中添加：

```prisma
// 每日统计数据表（预计算结果）
model DailyStat {
  id          Int      @id @default(autoincrement())
  date        DateTime @unique           // 统计日期（只存日期部分）
  type        String                      // 统计类型：sales/user/product
  data        Json     @db.Json          // 统计数据JSON
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([date])
  @@index([type])
}

// 销售统计详细数据
model SalesStat {
  id          Int      @id @default(autoincrement())
  date        DateTime @unique           // 统计日期
  orderCount  Int      @default(0)       // 订单数量
  salesAmount Float    @default(0)       // 销售额
  avgAmount   Float    @default(0)       // 客单价
  refundCount Int      @default(0)       // 退款订单数
  refundAmount Float   @default(0)       // 退款金额
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([date])
}

// 用户统计详细数据
model UserStat {
  id          Int      @id @default(autoincrement())
  date        DateTime @unique           // 统计日期
  totalUsers  Int      @default(0)       // 总用户数
  newUsers    Int      @default(0)       // 新增用户数
  activeUsers Int      @default(0)       // 活跃用户数（有订单的用户）
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([date])
}

// 商品统计详细数据
model ProductStat {
  id          Int      @id @default(autoincrement())
  date        DateTime @unique           // 统计日期
  totalProducts Int    @default(0)       // 总商品数
  activeProducts Int   @default(0)       // 在售商品数
  totalSales  Int      @default(0)       // 总销量
  lowStockCount Int    @default(0)       // 库存预警商品数
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([date])
}
```

**设计理由**：
- 使用独立的统计表存储预计算结果，避免每次查询都扫描原始订单/用户/商品表
- 按日期和类型建立索引，支持快速查询历史统计数据
- 使用JSON字段存储详细统计数据，便于扩展
- 分离销售、用户、商品统计表，提高查询性能

### 2. 后端API设计

#### 2.1 Service层 — `src/services/statService.ts`

```typescript
// 获取今日统计数据
async function getTodayStats(): Promise<{
  sales: SalesStat
  users: UserStat
  products: ProductStat
}>

// 获取指定日期范围的销售统计
async function getSalesStats(startDate: Date, endDate: Date): Promise<SalesStat[]>

// 获取指定日期范围的用户统计
async function getUserStats(startDate: Date, endDate: Date): Promise<UserStat[]>

// 获取指定日期范围的商品统计
async function getProductStats(startDate: Date, endDate: Date): Promise<ProductStat[]>

// 获取Dashboard概览数据
async function getDashboardOverview(): Promise<{
  today: { orderCount: number, salesAmount: number, newUsers: number, productCount: number }
  yesterday: { orderCount: number, salesAmount: number, newUsers: number, productCount: number }
  trends: { orderTrend: number, salesTrend: number, userTrend: number }
}>

// 计算并保存指定日期的统计数据（定时任务调用）
async function calculateDailyStats(date: Date): Promise<void>

// 批量计算历史统计数据
async function calculateHistoricalStats(startDate: Date, endDate: Date): Promise<void>
```

#### 2.2 Controller层 — `src/controllers/statController.ts`

```typescript
export const statController = {
  // GET /api/stats/dashboard - 获取Dashboard概览数据
  async getDashboardOverview(ctx)

  // GET /api/stats/sales - 获取销售统计数据
  async getSalesStats(ctx)

  // GET /api/stats/users - 获取用户统计数据
  async getUserStats(ctx)

  // GET /api/stats/products - 获取商品统计数据
  async getProductStats(ctx)

  // POST /api/stats/calculate - 手动触发统计计算（管理员操作）
  async triggerCalculation(ctx)
}
```

#### 2.3 Route层 — `src/routes/stat.ts`

```
GET    /api/stats/dashboard    → 获取Dashboard概览数据
GET    /api/stats/sales        → 获取销售统计数据（支持日期范围参数）
GET    /api/stats/users        → 获取用户统计数据（支持日期范围参数）
GET    /api/stats/products     → 获取商品统计数据（支持日期范围参数）
POST   /api/stats/calculate    → 手动触发统计计算
```

#### 2.4 注册到主路由

在 `src/routes/index.ts` 中添加：
```typescript
import statRoutes from './stat';
router.use('/api/stats', statRoutes.routes(), statRoutes.allowedMethods());
```

### 3. 定时任务设计

#### 3.1 定时任务服务 — `src/services/schedulerService.ts`

```typescript
import cron from 'node-cron'

// 每天凌晨1点执行昨日统计数据计算
cron.schedule('0 1 * * *', async () => {
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  await calculateDailyStats(yesterday)
})

// 每周一凌晨2点执行上周数据汇总
cron.schedule('0 2 * * 1', async () => {
  const lastWeekStart = new Date()
  lastWeekStart.setDate(lastWeekStart.getDate() - 7)
  const lastWeekEnd = new Date()
  lastWeekEnd.setDate(lastWeekEnd.getDate() - 1)
  await calculateHistoricalStats(lastWeekStart, lastWeekEnd)
})
```

#### 3.2 统计计算逻辑

**销售统计计算**：
- 查询指定日期的订单数据（status != 5 且 != 7）
- 计算订单数量、销售额、客单价
- 查询退款订单（status = 5 或 7）
- 计算退款数量、退款金额

**用户统计计算**：
- 查询总用户数
- 查询指定日期新增用户（createdAt在当天）
- 查询活跃用户（当天有订单的用户）

**商品统计计算**：
- 查询总商品数
- 查询在售商品数（status = 1）
- 查询总销量（所有商品sales字段求和）
- 查询库存预警商品（stock < 10）

### 4. 前端对接

#### 4.1 新增API模块 — `src/api/modules/statistics.ts`

```typescript
import request from '../request'

// 获取Dashboard概览数据
export const getDashboardOverview = () => request.get('/api/stats/dashboard')

// 获取销售统计数据
export const getSalesStats = (params: { startDate: string, endDate: string }) =>
  request.get('/api/stats/sales', { params })

// 获取用户统计数据
export const getUserStats = (params: { startDate: string, endDate: string }) =>
  request.get('/api/stats/users', { params })

// 获取商品统计数据
export const getProductStats = (params: { startDate: string, endDate: string }) =>
  request.get('/api/stats/products', { params })
```

#### 4.2 修改 `creative-mall-cms/src/views/dashboard/index.vue`

- 替换硬编码数据为API调用
- 添加数据加载状态
- 添加错误处理
- 添加趋势显示（与昨日对比）
- 添加图表展示（可选）

### 5. 数据初始化

#### 5.1 初始化脚本

创建 `scripts/init-stats.ts`：
```typescript
// 初始化历史统计数据（从项目开始至今）
async function initHistoricalStats() {
  const startDate = new Date('2024-01-01') // 项目开始日期
  const endDate = new Date()
  await calculateHistoricalStats(startDate, endDate)
}
```

#### 5.2 种子数据

在 `prisma/seed.ts` 中添加初始化统计表的逻辑。

## 测试设计

| 测试项 | 方式 | 验收标准 |
|--------|------|----------|
| 数据库迁移 | `npx prisma migrate dev` | 统计相关表创建成功 |
| GET /api/stats/dashboard | Postman/curl | 返回今日和昨日统计数据，包含趋势 |
| GET /api/stats/sales?startDate=2024-01-01&endDate=2024-01-31 | Postman/curl | 返回指定日期范围销售统计 |
| GET /api/stats/users?startDate=2024-01-01&endDate=2024-01-31 | Postman/curl | 返回指定日期范围用户统计 |
| GET /api/stats/products | Postman/curl | 返回商品统计数据 |
| POST /api/stats/calculate | Postman/curl | 触发统计计算，数据更新 |
| Dashboard页面加载 | 浏览器访问 | 显示真实统计数据，非硬编码数据 |
| 定时任务执行 | 等待凌晨1点或手动触发 | 自动计算昨日统计数据 |

## 推进步骤

| 步骤 | 内容 | 预估时间 | 验证方式 |
|------|------|----------|----------|
| 1 | Prisma schema添加统计相关模型 | 20min | `npx prisma migrate dev`成功 |
| 2 | 实现statService.ts（统计计算逻辑） | 45min | 单元测试/手动调用 |
| 3 | 实现statController.ts + stat.ts路由 | 20min | curl测试接口 |
| 4 | 注册路由到index.ts | 5min | 接口可访问 |
| 5 | 实现schedulerService.ts定时任务 | 30min | 定时任务配置正确 |
| 6 | CMS新增statistics API模块 | 15min | TypeScript编译通过 |
| 7 | 修改dashboard/index.vue对接API | 30min | Dashboard显示真实数据 |
| 8 | 创建数据初始化脚本 | 20min | 历史数据初始化成功 |
| 9 | 端到端验证 | 15min | 完整流程跑通 |

## 风险与注意事项

1. **性能考虑**：统计计算可能涉及大量数据查询，建议在低峰期执行（凌晨）
2. **数据一致性**：定时任务执行期间，如果有新订单产生，需要考虑数据一致性问题
3. **历史数据**：项目已有历史数据，需要初始化脚本计算历史统计数据
4. **错误处理**：统计计算失败时需要记录日志，并支持手动重试
5. **缓存策略**：Dashboard数据可以考虑使用Redis缓存，减少数据库查询压力
6. **数据安全**：统计API需要管理员认证，不能公开访问

## 扩展性考虑

1. **图表支持**：后续可以添加ECharts等图表库，展示趋势图
2. **导出功能**：支持导出统计报表为Excel/PDF
3. **实时统计**：对于关键指标（如实时销售额），可以考虑WebSocket推送
4. **多维度统计**：支持按商品分类、用户等级等多维度统计