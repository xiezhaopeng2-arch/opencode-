---
doc_type: feature-design
title: 积分管理功能模块
version: 1.0
created: 2026-04-21
updated: 2026-04-21
status: approved
feature_slug: 2026-04-21-points-management
---

# 积分管理功能模块 - 设计方案

## 1. 需求摘要

### 1.1 背景
当前项目中积分相关的基础设施已部分就绪：
- **数据库**: `User.points` 字段和 `PointsRecord` 模型已定义
- **后端**: 订单确认收货时自动发放积分（`orderService.confirmReceive`），但无独立积分 API
- **前端小程序**: 无积分页面、无资产展示入口
- **CMS**: `marketing/points.vue` 页面存在但为 mock 数据，无后端对接

### 1.2 PRD 需求映射
| PRD 条目 | 内容 | 本功能覆盖 |
|---------|------|-----------|
| MKT-001 | 积分系统规则 | ✅ 完整实现 |
| UC-003 | 个人中心资产展示区（积分/卡券/余额） | ✅ 完整实现 |
| UC-004 | 工具菜单网格（积分商城入口） | ✅ 入口占位 |
| UC-007 | 积分页面（余额+流水明细） | ✅ 完整实现 |

### 1.3 积分规则（V1）
| 规则 | 值 |
|------|-----|
| 获取方式 | 订单完成后按实付金额 1元=1积分 |
| 单笔上限 | 1000积分 |
| 消耗方式 | V1暂不实现积分商城，预留数据结构 |
| 有效期 | 永久有效 |

### 1.4 不做范围（Non-goals）
- 积分商城兑换功能（V1.5规划）
- 签到领积分（V1.5规划）
- 积分抵扣订单金额（V1.5规划）
- 会员等级与积分联动（V2规划）

## 2. 技术实现方案

### 2.1 后端 API 设计

#### 2.1.1 新增 Service: `pointService.ts`

```typescript
// creative-mall-server/src/services/pointService.ts

export interface PointsRecordQuery {
  page: number;
  pageSize: number;
  changeType?: string; // order/signin/exchange/refund
}

export const pointService = {
  // 获取用户积分余额
  async getBalance(userId: number): Promise<number>
  
  // 获取积分流水（分页）
  async getRecords(userId: number, query: PointsRecordQuery): Promise<{
    list: PointsRecord[];
    pagination: { page, pageSize, total, totalPages };
  }>
  
  // 发放积分（内部调用，订单完成时触发）
  async awardPoints(userId: number, orderId: number, points: number, remark: string): Promise<void>
  
  // 扣减积分（V1.5预留）
  async deductPoints(userId: number, points: number, changeType: string, remark: string): Promise<void>
}
```

#### 2.1.2 新增 Controller: `pointController.ts`

```typescript
// creative-mall-server/src/controllers/pointController.ts

export const pointController = {
  // GET /api/points/balance - 获取积分余额
  async getBalance(ctx)
  
  // GET /api/points/records - 获取积分流水
  async getRecords(ctx)
}
```

#### 2.1.3 新增 Routes: `points.ts`

```typescript
// creative-mall-server/src/routes/points.ts

router.get('/balance', pointController.getBalance);
router.get('/records', pointController.getRecords);
```

#### 2.1.4 修改 `orderService.confirmReceive`

将现有的积分发放逻辑抽离为调用 `pointService.awardPoints`，确保：
- 单笔订单积分上限 1000
- 积分发放和流水记录在同一事务中

### 2.2 前端小程序设计

#### 2.2.1 新增页面: `pages/points/index.vue`

页面结构：
```
┌─────────────────────────────┐
│  积分余额（大字展示）         │
│  1,680                      │
│  [积分明细]  [赚积分]        │
├─────────────────────────────┤
│  积分流水列表                │
│  ┌─────────────────────────┐│
│  │ 2024-03-15  订单奖励    ││
│  │              +30        ││
│  ├─────────────────────────┤│
│  │ 2024-03-14  积分兑换    ││
│  │              -500       ││
│  └─────────────────────────┘│
│  （下拉加载更多）            │
└─────────────────────────────┘
```

#### 2.2.2 新增 API: `api/points.ts`

```typescript
// creative-mall/src/api/points.ts
export function getPointsBalance()
export function getPointsRecords(params: { page, pageSize, changeType? })
```

#### 2.2.3 修改 `pages/user/index.vue`

在个人中心添加资产展示区（积分/卡券/余额三列）和工具菜单（积分商城入口）。

### 2.3 CMS 管理后台

修改 `views/marketing/points.vue`，对接真实 API：
- 积分规则设置表单对接后端配置接口（V1可先用本地存储）
- 积分明细表格对接 `GET /api/points/records`（支持按用户筛选）

### 2.4 数据库变更

**无需新增表或字段**。现有 `PointsRecord` 模型已满足 V1 需求：
- `type`: 1=获取, 2=消耗
- `changeType`: "order" | "signin" | "exchange" | "refund"
- `orderId`: 关联订单
- `remark`: 备注

**需要新增索引**以提升流水查询性能：
```prisma
model PointsRecord {
  // ...existing fields...
  @@index([userId, createdAt])
  @@index([userId, changeType])
}
```

## 3. 实现步骤

### Phase 1: 后端 API（优先级：高）
1. 创建 `pointService.ts` - 积分业务逻辑
2. 创建 `pointController.ts` - 积分控制器
3. 创建 `routes/points.ts` - 路由注册
4. 修改 `app.ts` - 注册积分路由
5. 修改 `orderService.ts` - 重构积分发放逻辑
6. 更新 Prisma schema - 添加索引
7. 执行 `prisma generate` 和 `prisma db push`

### Phase 2: 前端小程序（优先级：高）
8. 创建 `api/points.ts` - 积分 API 封装
9. 创建 `pages/points/index.vue` - 积分页面
10. 修改 `pages.json` - 注册积分页面路由
11. 修改 `pages/user/index.vue` - 添加资产展示和入口

### Phase 3: CMS 管理后台（优先级：中）
12. 修改 `views/marketing/points.vue` - 对接真实数据
13. 修改 `api/modules/marketing.ts` - 添加积分相关 API

### Phase 4: 验收测试
14. 测试积分发放流程（下单→支付→确认收货→积分到账）
15. 测试积分流水查询
16. 测试个人中心资产展示

## 4. 测试设计

### 4.1 单元测试
| 测试用例 | 输入 | 预期输出 |
|---------|------|---------|
| 积分发放-正常 | orderId=1, payAmount=100 | 用户积分+100，流水记录type=1 |
| 积分发放-上限 | orderId=2, payAmount=2000 | 用户积分+1000（上限），流水记录 |
| 积分发放-零金额 | orderId=3, payAmount=0 | 不发放积分 |
| 积分流水-分页 | page=1, pageSize=10 | 返回前10条记录 |
| 积分流水-筛选 | changeType="order" | 只返回订单相关记录 |
| 积分余额查询 | userId=1 | 返回当前积分余额 |

### 4.2 集成测试
| 测试场景 | 步骤 | 验证点 |
|---------|------|--------|
| 完整购物积分流程 | 下单→支付→确认收货 | 积分正确增加，流水正确记录 |
| 退款场景 | 已获积分的订单申请退款 | V1暂不处理积分回退（V1.5） |

### 4.3 前端测试
| 测试项 | 验证点 |
|-------|--------|
| 积分页面加载 | 余额正确显示，流水列表正确渲染 |
| 空状态 | 无积分流水时显示空状态提示 |
| 分页加载 | 下拉加载更多正常 |
| 个人中心入口 | 点击积分跳转到积分页面 |

## 5. API 接口规格

### 5.1 GET /api/points/balance
**请求**: 无参数（需要鉴权）
**响应**:
```json
{
  "code": 0,
  "data": {
    "balance": 1680
  }
}
```

### 5.2 GET /api/points/records
**请求参数**:
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | number | 是 | 页码，从1开始 |
| pageSize | number | 是 | 每页条数 |
| changeType | string | 否 | 筛选类型: order/signin/exchange/refund |

**响应**:
```json
{
  "code": 0,
  "data": {
    "list": [
      {
        "id": 1,
        "type": 1,
        "points": 30,
        "changeType": "order",
        "orderId": 123,
        "remark": "订单奖励",
        "createdAt": "2024-03-15T10:30:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 10,
      "total": 50,
      "totalPages": 5
    }
  }
}
```

## 6. 风险与注意事项

1. **积分并发安全**: 积分增减使用 Prisma 的 `increment` 操作，天然支持并发安全
2. **事务一致性**: 积分发放和流水记录必须在同一事务中
3. **退款积分回退**: V1暂不处理，V1.5需要补充退款时积分回退逻辑
4. **CMS 积分规则**: V1阶段积分规则（1元=1积分）硬编码在代码中，CMS设置界面为占位

## 7. 实现状态（2026-04-21 更新）

### 7.1 已完成功能
✅ **后端服务层**: `pointService.ts` 已实现，包含：
- `getBalance()` - 获取用户积分余额
- `getRecords()` - 获取积分流水（分页）
- `awardPoints()` - 发放积分（含单笔上限1000积分控制）
- `deductPoints()` - 扣减积分（V1.5预留）
- `exchangeCoupon()` - 积分兑换优惠券（完整实现）
- `getExchangeableCoupons()` - 获取可兑换优惠券列表
- `getExchangeRecords()` - 获取用户积分兑换记录

✅ **后端控制器层**: `pointController.ts` 已实现，包含：
- `getBalance` - 获取积分余额接口
- `getRecords` - 获取积分流水接口

✅ **后端路由层**: `points.ts` 已实现，包含：
- `GET /api/points/balance` - 获取积分余额（需鉴权）
- `GET /api/points/records` - 获取积分流水（需鉴权）

✅ **前端API层**: `api/points.ts` 已实现，包含：
- `getPointsBalance()` - 获取积分余额
- `getPointsRecords()` - 获取积分流水

✅ **前端页面层**: `pages/points/index.vue` 已实现，包含：
- 积分余额展示（大字展示）
- 积分流水列表（下拉加载更多）
- 积分明细和兑换优惠券入口

✅ **CMS管理后台**: `marketing/points.vue` 已实现，包含：
- 积分规则设置界面（V1展示）
- 积分明细表格（支持按用户筛选）
- 分页功能

✅ **数据库变更**: Prisma schema已添加索引：
- `@@index([userId, createdAt])`
- `@@index([userId, changeType])`

✅ **订单集成**: `orderService.confirmReceive` 已重构，调用 `pointService.awardPoints` 发放积分

✅ **积分兑换功能**: 已完整实现积分兑换优惠券功能，包含：
- `pointExchangeController.ts` - 积分兑换控制器
- `pointsExchange.ts` - 积分兑换路由
- `api/pointsExchange.ts` - 前端积分兑换API
- `pages/points-exchange/index.vue` - 兑换页面
- `pages/points-exchange/records.vue` - 兑换记录页面

### 7.2 待完善功能
⏳ **CMS管理端API**: 当前CMS使用用户端API获取积分数据，需要实现管理端专用API
⏳ **积分规则动态配置**: 当前积分规则硬编码在代码中，需要实现动态配置功能
⏳ **退款积分回退**: V1.5规划，需要在退款时自动回退已发放的积分

### 7.3 代码质量
- ✅ TypeScript严格模式
- ✅ 错误处理完善
- ✅ 事务安全保证
- ✅ 并发安全处理
- ✅ API文档完整
