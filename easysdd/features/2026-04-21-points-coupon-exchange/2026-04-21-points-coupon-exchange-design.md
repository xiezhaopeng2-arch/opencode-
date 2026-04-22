---
doc_type: feature-design
title: 积分兑换优惠券功能
version: 1.0
created: 2026-04-21
status: completed
feature_slug: 2026-04-21-points-coupon-exchange
---

# 积分兑换优惠券功能 - 设计方案

## 1. 需求摘要

### 1.1 背景
当前项目中积分系统和优惠券系统已部分就绪：
- **积分系统**：`pointService.ts` 已实现积分发放和扣减功能，`PointsRecord` 模型支持 `changeType: "exchange"` 类型
- **优惠券系统**：`Coupon` 和 `UserCoupon` 模型存在，但缺少积分兑换相关字段和管理功能
- **前端小程序**：无积分兑换优惠券页面
- **CMS**：无优惠券管理功能

### 1.2 PRD 需求映射
| PRD 条目 | 内容 | 本功能覆盖 |
|---------|------|-----------|
| MKT-002 | 积分兑换优惠券功能 | ✅ 完整实现 |
| UC-008 | 积分商城页面 | ✅ 完整实现 |
| UC-009 | 优惠券兑换记录 | ✅ 完整实现 |

### 1.3 积分兑换规则（V1.5）
| 规则 | 值 |
|------|-----|
| 兑换方式 | 使用积分兑换优惠券 |
| 兑换限制 | 每个优惠券有兑换数量限制 |
| 积分扣除 | 兑换成功后立即扣除相应积分 |
| 优惠券发放 | 兑换成功后自动发放到用户账户 |
| 有效期 | 优惠券有效期由管理员设置 |

### 1.4 不做范围（Non-goals）
- 积分抵扣订单金额（V2规划）
- 积分转赠功能（V2规划）
- 积分签到获取（V2规划）
- 会员等级与积分联动（V2规划）

## 2. 技术实现方案

### 2.1 数据库变更

#### 2.1.1 扩展 Coupon 模型
```prisma
model Coupon {
  id            Int       @id @default(autoincrement())
  code          String    @unique
  name          String
  discountType  String    // fixed or percentage
  discountValue Float     // using Float instead of Decimal for now
  minAmount     Float
  startTime     DateTime
  endTime       DateTime
  usageLimit    Int
  usedCount     Int       @default(0)
  status        String    // active, inactive, expired
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  
  // 新增积分兑换字段
  pointsRequired Int      @default(0)  // 兑换所需积分（0表示不可兑换）
  isExchangeable Boolean  @default(false) // 是否可兑换
  exchangeLimit  Int      @default(0)  // 兑换数量限制（0表示无限）
  exchangedCount Int      @default(0)  // 已兑换数量
  
  userCoupons   UserCoupon[]
  orders        Order[]
}
```

#### 2.1.2 新增 PointsExchangeRecord 模型
```prisma
model PointsExchangeRecord {
  id         Int      @id @default(autoincrement())
  userId     Int
  couponId   Int
  points     Int      // 消耗积分数量
  status     String   // success, failed, pending
  remark     String?
  createdAt  DateTime @default(now())
  
  user       User     @relation(fields: [userId], references: [id])
  coupon     Coupon   @relation(fields: [couponId], references: [id])
  
  @@index([userId, createdAt])
  @@index([couponId])
}
```

### 2.2 后端 API 设计

#### 2.2.1 扩展 Service: `pointService.ts`
```typescript
// 扩展现有的 pointService.ts
export const pointService = {
  // ... 现有方法
  
  /**
   * 积分兑换优惠券
   */
  async exchangeCoupon(
    userId: number,
    couponId: number,
  ): Promise<{
    success: boolean;
    message: string;
    userCouponId?: number;
  }>
  
  /**
   * 获取可兑换的优惠券列表
   */
  async getExchangeableCoupons(): Promise<{
    list: Array<{
      id: number;
      name: string;
      discountType: string;
      discountValue: number;
      minAmount: number;
      pointsRequired: number;
      exchangeLimit: number;
      exchangedCount: number;
      startTime: string;
      endTime: string;
    }>;
  }>
  
  /**
   * 获取用户积分兑换记录
   */
  async getExchangeRecords(
    userId: number,
    query: { page: number; pageSize: number }
  ): Promise<{
    list: Array<{
      id: number;
      couponId: number;
      couponName: string;
      points: number;
      status: string;
      createdAt: string;
    }>;
    pagination: {
      page: number;
      pageSize: number;
      total: number;
      totalPages: number;
    };
  }>
}
```

#### 2.2.2 新增 Controller: `pointExchangeController.ts`
```typescript
// creative-mall-server/src/controllers/pointExchangeController.ts
export const pointExchangeController = {
  // GET /api/points/exchangeable-coupons - 获取可兑换的优惠券列表
  async getExchangeableCoupons(ctx)
  
  // POST /api/points/exchange-coupon - 积分兑换优惠券
  async exchangeCoupon(ctx)
  
  // GET /api/points/exchange-records - 获取积分兑换记录
  async getExchangeRecords(ctx)
}
```

#### 2.2.3 新增 Routes: `pointsExchange.ts`
```typescript
// creative-mall-server/src/routes/pointsExchange.ts
router.get('/exchangeable-coupons', pointExchangeController.getExchangeableCoupons);
router.post('/exchange-coupon', pointExchangeController.exchangeCoupon);
router.get('/exchange-records', pointExchangeController.getExchangeRecords);
```

#### 2.2.4 扩展优惠券管理功能
```typescript
// 扩展 couponController.ts
export const couponController = {
  // ... 现有方法
  
  // POST /api/coupons/admin/create - 创建优惠券（包含积分兑换字段）
  async createCoupon(ctx)
  
  // PUT /api/coupons/admin/:id - 更新优惠券
  async updateCoupon(ctx)
  
  // DELETE /api/coupons/admin/:id - 删除优惠券
  async deleteCoupon(ctx)
  
  // GET /api/coupons/admin/list - 获取优惠券列表
  async getCouponList(ctx)
}
```

### 2.3 前端小程序设计

#### 2.3.1 新增页面: `pages/points-exchange/index.vue`
页面结构：
```
┌─────────────────────────────┐
│  积分余额（大字展示）         │
│  1,680                      │
│  [兑换记录]  [赚积分]        │
├─────────────────────────────┤
│  可兑换优惠券列表            │
│  ┌─────────────────────────┐│
│  │ 满100减10优惠券          ││
│  │ 需要：100积分            ││
│  │ [立即兑换]               ││
│  ├─────────────────────────┤│
│  │ 满200减30优惠券          ││
│  │ 需要：250积分            ││
│  │ [立即兑换]               ││
│  └─────────────────────────┘│
│  （下拉加载更多）            │
└─────────────────────────────┘
```

#### 2.3.2 新增 API: `api/pointsExchange.ts`
```typescript
// creative-mall/src/api/pointsExchange.ts
export function getExchangeableCoupons()
export function exchangeCoupon(couponId: number)
export function getExchangeRecords(params: { page: number; pageSize: number })
```

#### 2.3.3 修改 `pages/points/index.vue`
在积分页面添加"兑换优惠券"入口按钮。

### 2.4 CMS 管理后台

#### 2.4.1 新增优惠券管理页面
- 创建优惠券页面：支持设置积分兑换字段
- 编辑优惠券页面：支持修改积分兑换字段
- 优惠券列表页面：显示积分兑换统计

#### 2.4.2 新增 API: `api/modules/coupon.ts`
```typescript
// CMS API
export function createCoupon(data: CouponFormData)
export function updateCoupon(id: number, data: CouponFormData)
export function deleteCoupon(id: number)
export function getCouponList(params: CouponQueryParams)
```

## 3. 实现步骤

### Phase 1: 数据库变更（优先级：高）
1. 修改 `schema.prisma` - 扩展 Coupon 模型
2. 新增 `PointsExchangeRecord` 模型
3. 执行 `prisma generate` 和 `prisma db push`
4. 创建数据库迁移脚本

### Phase 2: 后端 API（优先级：高）
5. 扩展 `pointService.ts` - 添加积分兑换方法
6. 创建 `pointExchangeController.ts` - 积分兑换控制器
7. 创建 `routes/pointsExchange.ts` - 积分兑换路由
8. 扩展 `couponController.ts` - 添加优惠券管理功能
9. 更新 `app.ts` - 注册新路由

### Phase 3: 前端小程序（优先级：中）
10. 创建 `api/pointsExchange.ts` - 积分兑换 API 封装
11. 创建 `pages/points-exchange/index.vue` - 积分兑换页面
12. 修改 `pages.json` - 注册积分兑换页面路由
13. 修改 `pages/points/index.vue` - 添加兑换入口

### Phase 4: CMS 管理后台（优先级：中）
14. 创建优惠券管理页面
15. 修改 `api/modules/coupon.ts` - 添加优惠券管理 API
16. 对接积分兑换配置功能

### Phase 5: 验收测试（优先级：低）
17. 测试积分兑换优惠券流程
18. 测试优惠券管理功能
19. 测试积分扣除和流水记录
20. 测试前端页面交互

## 4. 测试设计

### 4.1 单元测试
| 测试用例 | 输入 | 预期输出 |
|---------|------|---------|
| 积分兑换-正常 | userId=1, couponId=1 | 兑换成功，积分扣除，优惠券发放 |
| 积分兑换-余额不足 | userId=1, couponId=1 (积分不足) | 兑换失败，提示积分不足 |
| 积分兑换-库存不足 | userId=1, couponId=1 (已兑完) | 兑换失败，提示库存不足 |
| 优惠券创建-积分兑换 | 创建可兑换优惠券 | 优惠券创建成功，包含积分字段 |
| 优惠券列表-可兑换 | 查询可兑换优惠券 | 返回可兑换优惠券列表 |

### 4.2 集成测试
| 测试场景 | 步骤 | 验证点 |
|---------|------|--------|
| 完整兑换流程 | 查看可兑换列表 → 兑换优惠券 → 查看兑换记录 | 积分正确扣除，优惠券正确发放 |
| 优惠券管理流程 | 创建优惠券 → 设置积分兑换 → 编辑优惠券 → 删除优惠券 | 优惠券管理功能正常 |
| 并发兑换测试 | 多个用户同时兑换同一优惠券 | 库存正确扣减，无超兑 |

### 4.3 前端测试
| 测试项 | 验证点 |
|-------|--------|
| 积分兑换页面加载 | 可兑换优惠券列表正确显示 |
| 兑换操作 | 点击兑换后弹出确认框，确认后兑换成功 |
| 积分余额显示 | 兑换后积分余额正确更新 |
| 兑换记录查看 | 兑换记录列表正确显示 |
| 空状态 | 无可用优惠券时显示空状态提示 |

## 5. API 接口规格

### 5.1 GET /api/points/exchangeable-coupons
**请求**: 无参数（需要鉴权）
**响应**:
```json
{
  "code": 0,
  "data": {
    "list": [
      {
        "id": 1,
        "name": "满100减10优惠券",
        "discountType": "fixed",
        "discountValue": 10,
        "minAmount": 100,
        "pointsRequired": 100,
        "exchangeLimit": 100,
        "exchangedCount": 25,
        "startTime": "2024-04-01T00:00:00Z",
        "endTime": "2024-04-30T23:59:59Z"
      }
    ]
  }
}
```

### 5.2 POST /api/points/exchange-coupon
**请求参数**:
```json
{
  "couponId": 1
}
```
**响应**:
```json
{
  "code": 0,
  "data": {
    "success": true,
    "message": "兑换成功",
    "userCouponId": 123
  }
}
```

### 5.3 GET /api/points/exchange-records
**请求参数**:
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | number | 是 | 页码，从1开始 |
| pageSize | number | 是 | 每页条数 |

**响应**:
```json
{
  "code": 0,
  "data": {
    "list": [
      {
        "id": 1,
        "couponId": 1,
        "couponName": "满100减10优惠券",
        "points": 100,
        "status": "success",
        "createdAt": "2024-04-21T10:30:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 10,
      "total": 5,
      "totalPages": 1
    }
  }
}
```

## 6. 风险与注意事项

1. **并发安全**：积分兑换使用事务确保数据一致性，防止超兑
2. **库存管理**：优惠券兑换数量限制需要精确控制
3. **积分扣除**：兑换失败时需要回滚积分扣除
4. **优惠券有效期**：兑换的优惠券需要继承原优惠券的有效期
5. **数据一致性**：积分扣除、优惠券发放、兑换记录需要在同一事务中
6. **性能优化**：可兑换优惠券列表需要缓存，避免频繁查询数据库