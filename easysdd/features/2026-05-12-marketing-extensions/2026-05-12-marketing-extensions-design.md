---
doc_type: feature-design
title: 营销系统扩展
version: 1.0
created: 2026-05-12
status: accepted
---

# 营销系统扩展设计方案

## 1. 功能概述
### 1.1 功能描述
实现营销系统扩展功能，包括分销系统和拼团秒杀系统，提升营销能力和用户参与度。

### 1.2 业务价值
- 增加分销推广能力，实现用户裂变
- 提供拼团秒杀工具，提升促销效果
- 增加用户参与度，提升销售额
- 完善营销系统功能

## 2. 技术方案
### 2.1 分销系统
#### 2.1.1 分销商管理页面 (`/views/marketing/distribution.vue`)
**功能**：
- 分销商列表展示
- 分销商新增/编辑/删除
- 分销商等级管理
- 分销商佣金配置

**UI组件**：
- 分销商列表表格
- 分销商表单对话框
- 佣金配置组件
- 等级管理组件

#### 2.1.2 分销商品配置页面 (`/views/marketing/distribution-products.vue`)
**功能**：
- 分销商品列表
- 分销商品配置
- 佣金比例设置
- 分销状态管理

#### 2.1.3 分销订单跟踪页面 (`/views/marketing/distribution-orders.vue`)
**功能**：
- 分销订单列表
- 分销订单详情
- 佣金计算展示
- 分销状态跟踪

### 2.2 拼团秒杀系统
#### 2.2.1 拼团活动管理页面 (`/views/marketing/group-buy.vue`)
**功能**：
- 拼团活动列表
- 拼团活动创建/编辑/删除
- 拼团商品配置
- 拼团规则设置

**UI组件**：
- 拼团活动列表
- 活动表单对话框
- 商品选择组件
- 规则配置组件

#### 2.2.2 秒杀活动管理页面 (`/views/marketing/flash-sale.vue`)
**功能**：
- 秒杀活动列表
- 秒杀活动创建/编辑/删除
- 秒杀商品配置
- 秒杀库存管理

#### 2.2.3 拼团秒杀统计页面 (`/views/marketing/group-flash-stats.vue`)
**功能**：
- 活动数据统计
- 参与用户统计
- 销售额统计
- 效果分析图表

### 2.3 后端API接口
#### 2.3.1 分销系统API
**新增接口**：
- `GET /api/admin/marketing/distribution/merchants` - 获取分销商列表
- `POST /api/admin/marketing/distribution/merchants` - 创建分销商
- `PUT /api/admin/marketing/distribution/merchants/:id` - 更新分销商
- `DELETE /api/admin/marketing/distribution/merchants/:id` - 删除分销商
- `GET /api/admin/marketing/distribution/products` - 获取分销商品列表
- `POST /api/admin/marketing/distribution/products` - 配置分销商品
- `GET /api/admin/marketing/distribution/orders` - 获取分销订单列表

#### 2.3.2 拼团秒杀API
**新增接口**：
- `GET /api/admin/marketing/group-buy/activities` - 获取拼团活动列表
- `POST /api/admin/marketing/group-buy/activities` - 创建拼团活动
- `PUT /api/admin/marketing/group-buy/activities/:id` - 更新拼团活动
- `DELETE /api/admin/marketing/group-buy/activities/:id` - 删除拼团活动
- `GET /api/admin/marketing/flash-sale/activities` - 获取秒杀活动列表
- `POST /api/admin/marketing/flash-sale/activities` - 创建秒杀活动
- `PUT /api/admin/marketing/flash-sale/activities/:id` - 更新秒杀活动
- `DELETE /api/admin/marketing/flash-sale/activities/:id` - 删除秒杀活动

## 3. 数据库设计
### 3.1 分销系统表
```prisma
// 分销商表
model DistributionMerchant {
  id          Int      @id @default(autoincrement())
  userId      Int      @unique // 用户ID
  user        User     @relation(fields: [userId], references: [id])
  level       Int      @default(1) // 分销商等级
  commission  Decimal  @default(0) // 累计佣金
  status      String   @default("active") // active/inactive
  parentUserId Int?    // 上级分销商ID
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

// 分销商品表
model DistributionProduct {
  id          Int      @id @default(autoincrement())
  productId   Int      // 商品ID
  product     Product  @relation(fields: [productId], references: [id])
  commissionRate Decimal @default(0.1) // 佣金比例
  status      String   @default("active") // active/inactive
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

// 分销订单表
model DistributionOrder {
  id          Int      @id @default(autoincrement())
  orderId     Int      // 订单ID
  order       Order    @relation(fields: [orderId], references: [id])
  merchantId  Int      // 分销商ID
  merchant    DistributionMerchant @relation(fields: [merchantId], references: [id])
  commission  Decimal  // 佣金金额
  status      String   @default("pending") // pending/paid/withdrawn
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}
```

### 3.2 拼团秒杀表
```prisma
// 拼团活动表
model GroupBuyActivity {
  id          Int      @id @default(autoincrement())
  title       String   // 活动标题
  productId   Int      // 商品ID
  product     Product  @relation(fields: [productId], references: [id])
  price       Decimal  // 拼团价格
  originalPrice Decimal // 原价
  groupSize   Int      @default(2) // 拼团人数
  maxGroups   Int?     // 最大团数
  startTime   DateTime // 开始时间
  endTime     DateTime // 结束时间
  status      String   @default("draft") // draft/active/ended
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

// 拼团订单表
model GroupBuyOrder {
  id          Int      @id @default(autoincrement())
  activityId  Int      // 活动ID
  activity    GroupBuyActivity @relation(fields: [activityId], references: [id])
  orderId     Int      // 订单ID
  order       Order    @relation(fields: [orderId], references: [id])
  groupId     String   // 团ID
  status      String   @default("pending") // pending/success/failed
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

// 秒杀活动表
model FlashSaleActivity {
  id          Int      @id @default(autoincrement())
  title       String   // 活动标题
  productId   Int      // 商品ID
  product     Product  @relation(fields: [productId], references: [id])
  price       Decimal  // 秒杀价格
  originalPrice Decimal // 原价
  stock       Int      @default(0) // 秒杀库存
  startTime   DateTime // 开始时间
  endTime     DateTime // 结束时间
  status      String   @default("draft") // draft/active/ended
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}
```

## 4. 实现步骤
### 4.1 第一阶段：数据库和后端API
1. 创建分销系统表结构
2. 创建拼团秒杀表结构
3. 实现分销服务
4. 实现拼团秒杀服务
5. 实现相关API接口
6. 编写单元测试

### 4.2 第二阶段：分销系统前端
1. 创建分销商管理页面
2. 创建分销商品配置页面
3. 创建分销订单跟踪页面
4. 实现分销统计功能

### 4.3 第三阶段：拼团秒杀前端
1. 创建拼团活动管理页面
2. 创建秒杀活动管理页面
3. 创建拼团秒杀统计页面
4. 实现活动配置功能

### 4.4 第四阶段：集成测试
1. 前后端集成测试
2. 功能测试
3. 性能测试
4. 用户验收测试

## 5. 验收标准
### 5.1 功能验收
- [ ] 分销系统：可以管理分销商、配置分销商品、跟踪分销订单
- [ ] 拼团秒杀：可以创建和管理拼团秒杀活动
- [ ] 统计功能：可以查看营销活动数据

### 5.2 技术验收
- [ ] 所有API接口正确工作
- [ ] 数据库操作正确
- [ ] 业务逻辑正确

### 5.3 用户体验验收
- [ ] 管理界面易于使用
- [ ] 操作响应及时
- [ ] 数据展示准确