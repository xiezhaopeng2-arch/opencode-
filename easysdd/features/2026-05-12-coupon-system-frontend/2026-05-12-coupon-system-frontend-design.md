---
doc_type: feature-design
title: 卡券系统前端
version: 1.0
created: 2026-05-12
status: accepted
---

# 卡券系统前端设计方案

## 1. 功能概述
### 1.1 功能描述
实现完整的卡券系统前端功能，包括用户端的卡券查看、绑定、使用功能，以及商家端的卡券管理功能，解决当前卡券系统前端缺失的问题。

### 1.2 业务价值
- 完成营销资产模块，提升用户粘性
- 提供储值卡支付功能，增加支付方式
- 提升用户体验，提供便捷的卡券管理
- 提高运营效率，提供卡券管理工具

### 1.3 技术栈
- 前端：uni-app + Vue3 + TypeScript + uView-plus（用户端）
- 后端：Node.js + Koa + TypeScript
- 数据库：MySQL + Prisma ORM
- CMS：Vue3 + Element Plus（商家端）

## 2. 技术方案
### 2.1 用户端卡券功能
#### 2.1.1 卡券列表页面 (`/pages/card/list.vue`)
**功能**：
- 显示用户所有储值卡
- 显示卡券状态（正常、冻结、过期）
- 显示卡券余额
- 显示卡券有效期
- 提供绑定新卡入口

**UI组件**：
- 卡券卡片组件
- 卡券状态标签
- 余额显示组件
- 有效期显示组件
- 绑定按钮

**页面逻辑**：
```typescript
// 卡券状态枚举
enum CardStatus {
  ACTIVE = 'active',     // 正常
  FROZEN = 'frozen',     // 冻结
  EXPIRED = 'expired',   // 过期
  CANCELLED = 'cancelled' // 已作废
}
```

#### 2.1.2 卡券详情页面 (`/pages/card/detail.vue`)
**功能**：
- 显示卡券详细信息
- 显示余额和交易记录
- 显示有效期和状态
- 提供绑定/解绑操作
- 提供充值入口（预留）

**UI组件**：
- 卡券信息卡片
- 余额显示组件
- 交易记录列表
- 操作按钮组

#### 2.1.3 卡券绑定页面 (`/pages/card/bind.vue`)
**功能**：
- 扫描二维码绑定实体卡
- 手动输入卡号绑定
- 验证卡券有效性
- 显示绑定结果

**UI组件**：
- 扫码组件
- 卡号输入框
- 密码输入框（如需要）
- 绑定按钮

### 2.2 支付流程集成
#### 2.2.1 支付方式选择组件
**功能**：
- 在支付页面增加储值卡支付选项
- 显示储值卡余额
- 显示可抵扣金额
- 显示实际支付金额

**UI组件**：
- 支付方式列表
- 储值卡支付卡片
- 余额显示组件
- 抵扣金额输入框

#### 2.2.2 支付确认页面
**功能**：
- 显示储值卡支付信息
- 显示其他支付方式（如余额不足）
- 确认支付

### 2.3 商家端卡券管理
#### 2.3.1 卡券管理页面 (`/views/card/management.vue`)
**功能**：
- 显示所有储值卡列表
- 按状态筛选
- 搜索卡券
- 查看卡券详情
- 管理卡券状态

**UI组件**：
- 卡券列表表格
- 筛选组件
- 搜索组件
- 详情弹窗

#### 2.3.2 卡券统计页面 (`/views/card/statistics.vue`)
**功能**：
- 显示储值卡统计数据
- 显示余额分布
- 显示使用趋势
- 导出统计报表

**UI组件**：
- 统计图表
- 数据表格
- 导出按钮

### 2.4 后端API接口
#### 2.4.1 用户端接口
**现有接口**（需要确认）：
- `GET /api/cards` - 获取用户卡券列表
- `GET /api/cards/:id` - 获取卡券详情
- `POST /api/cards/bind` - 绑定卡券
- `POST /api/cards/unbind` - 解绑卡券

**新增接口**：
- `GET /api/cards/:id/transactions` - 获取卡券交易记录
- `POST /api/cards/:id/check` - 检查卡券有效性

#### 2.4.2 商家端接口
**新增接口**：
- `GET /api/admin/cards` - 获取所有卡券列表
- `GET /api/admin/cards/:id` - 获取卡券详情（管理员）
- `PUT /api/admin/cards/:id/status` - 更新卡券状态
- `GET /api/admin/cards/stats` - 获取卡券统计

#### 2.4.3 支付集成接口
**新增接口**：
- `POST /api/pay/card` - 储值卡支付
- `POST /api/pay/card/verify` - 验证储值卡支付

### 2.5 数据库设计
#### 2.5.1 Card表
```prisma
model Card {
  id             Int      @id @default(autoincrement())
  cardNo         String   @unique // 卡号
  userId         Int?     // 用户ID（绑定后）
  balance        Decimal  @default(0) // 余额
  status         String   @default("active") // active/frozen/expired/cancelled
  expiryDate     DateTime? // 有效期
  pin            String?  // 密码（加密）
  lastUsedAt     DateTime? // 最后使用时间
  
  // 关联
  user           User?    @relation(fields: [userId], references: [id])
  transactions   CardTransaction[]
  
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt
  
  @@index([userId])
  @@index([cardNo])
}
```

#### 2.5.2 CardTransaction表
```prisma
model CardTransaction {
  id             Int      @id @default(autoincrement())
  cardId         Int      // 卡券ID
  card           Card     @relation(fields: [cardId], references: [id])
  
  type           String   // charge/use/refund
  amount         Decimal  // 金额
  balanceAfter   Decimal  // 交易后余额
  orderId        Int?     // 关联订单ID
  description    String?  // 描述
  
  createdAt      DateTime @default(now())
  
  @@index([cardId])
  @@index([createdAt])
}
```

#### 2.5.3 扩展Order表
```prisma
model Order {
  // 现有字段...
  
  // 卡券支付相关
  cardId         Int?     // 使用的卡券ID
  cardAmount     Decimal? // 卡券支付金额
  otherAmount    Decimal? // 其他支付金额
}
```

## 3. API接口详细设计
### 3.1 用户端接口
#### 3.1.1 获取卡券列表
**请求**：
```http
GET /api/cards
```

**响应**：
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "cards": [
      {
        "id": 1,
        "cardNo": "CARD20260512001",
        "balance": 500.00,
        "status": "active",
        "expiryDate": "2027-05-12T00:00:00Z",
        "lastUsedAt": "2026-05-10T15:30:00Z"
      }
    ],
    "totalBalance": 500.00
  }
}
```

#### 3.1.2 绑定卡券
**请求**：
```http
POST /api/cards/bind
Content-Type: application/json

{
  "cardNo": "CARD20260512001",
  "pin": "123456"
}
```

**响应**：
```json
{
  "code": 0,
  "message": "绑定成功",
  "data": {
    "id": 1,
    "cardNo": "CARD20260512001",
    "balance": 500.00,
    "status": "active",
    "expiryDate": "2027-05-12T00:00:00Z"
  }
}
```

### 3.2 商家端接口
#### 3.2.1 获取卡券列表
**请求**：
```http
GET /api/admin/cards?page=1&pageSize=20&status=active
```

**响应**：
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "list": [
      {
        "id": 1,
        "cardNo": "CARD20260512001",
        "balance": 500.00,
        "status": "active",
        "userId": 1,
        "user": {
          "id": 1,
          "nickname": "用户1"
        },
        "createdAt": "2026-05-12T10:30:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "total": 100,
      "totalPage": 5
    }
  }
}
```

## 4. 测试计划
### 4.1 单元测试
#### 4.1.1 卡券服务测试
- 测试卡券绑定逻辑
- 测试卡券余额计算
- 测试卡券状态流转
- 测试卡券交易记录

#### 4.1.2 支付服务测试
- 测试储值卡支付逻辑
- 测试储值卡与其他支付方式组合
- 测试支付失败处理

### 4.2 集成测试
#### 4.2.1 用户端集成测试
- 测试卡券列表页面
- 测试卡券绑定流程
- 测试卡券支付流程

#### 4.2.2 商家端集成测试
- 测试卡券管理页面
- 测试卡券统计功能
- 测试卡券状态管理

### 4.3 用户验收测试
#### 4.3.1 功能测试
- 测试完整卡券流程
- 测试卡券绑定成功场景
- 测试卡券支付成功场景
- 测试卡券余额不足场景

#### 4.3.2 性能测试
- 测试卡券列表加载速度
- 测试卡券支付响应时间
- 测试并发卡券使用

## 5. 实现步骤
### 5.1 第一阶段：数据库和后端API
1. 创建数据库迁移脚本
2. 实现卡券服务（cardService.ts）
3. 实现卡券交易服务（cardTransactionService.ts）
4. 扩展支付服务支持储值卡
5. 实现卡券API接口
6. 编写单元测试

### 5.2 第二阶段：用户端前端
1. 创建卡券列表页面（list.vue）
2. 创建卡券详情页面（detail.vue）
3. 创建卡券绑定页面（bind.vue）
4. 集成到支付流程
5. 实现卡券状态管理
6. 编写前端测试

### 5.3 第三阶段：商家端前端
1. 创建卡券管理页面（management.vue）
2. 创建卡券统计页面（statistics.vue）
3. 实现卡券状态管理
4. 实现卡券搜索筛选
5. 编写前端测试

### 5.4 第四阶段：集成测试和优化
1. 前后端集成测试
2. 支付流程集成测试
3. 性能优化
4. 安全测试
5. 用户验收测试

## 6. 风险与应对
### 6.1 技术风险
1. **卡券余额并发问题**
   - 应对：使用数据库事务和乐观锁
2. **卡券支付集成复杂**
   - 应对：参考现有支付流程，扩展支付方式
3. **卡券安全风险**
   - 应对：实现卡券验证机制，防止盗用

### 6.2 业务风险
1. **储值卡资金安全**
   - 应对：实现严格的权限控制和审计日志
2. **用户体验复杂**
   - 应对：简化操作流程，提供清晰的引导
3. **卡券过期处理**
   - 应对：实现卡券过期提醒和自动处理

## 7. 验收标准
### 7.1 功能验收
- [ ] 用户可以查看所有储值卡
- [ ] 用户可以绑定新的储值卡
- [ ] 用户可以查看卡券余额和交易记录
- [ ] 用户可以在支付时使用储值卡
- [ ] 商家可以管理储值卡
- [ ] 商家可以查看储值卡统计

### 7.2 技术验收
- [ ] 卡券API接口正确工作
- [ ] 卡券余额计算准确
- [ ] 卡券支付与其他支付方式兼容
- [ ] 卡券状态流转正确
- [ ] 卡券交易记录完整

### 7.3 用户体验验收
- [ ] 卡券功能易于理解和使用
- [ ] 卡券支付流程顺畅
- [ ] 错误处理友好
- [ ] 移动端适配良好