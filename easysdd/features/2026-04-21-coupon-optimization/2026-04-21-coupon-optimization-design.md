---
doc_type: feature-design
title: 优惠券叠加规则优化
version: 1.0
created: 2026-04-21
status: approved
---

## 需求摘要

基于产品路线图（PRODUCT_ROADMAP.md）中V1.5版本的"优惠券叠加规则优化"需求，以及brainstorm阶段确认的功能范围，本次优化主要实现两个核心功能：

1. **新人券自动发放**：用户注册后自动发放新人优惠券
2. **领取限制优化**：每个用户每周只能领取一定数量的优惠券

## 技术约束

- 前端：uni-app + Vue3 + TypeScript + uView-plus
- 后端：Node.js + Koa/Express + MySQL + Redis
- CMS：Vue3 + Element Plus
- 数据库：Prisma ORM
- 现有优惠券系统：基于2026-04-20-coupon-system设计

## 设计方案

### 1. 数据库设计

#### 1.1 新增表：CouponTemplate（优惠券模板表）

```prisma
model CouponTemplate {
  id            Int       @id @default(autoincrement())
  name          String    @db.VarChar(100)
  type          String    // fixed-满减，percentage-折扣
  value         Decimal   @db.Decimal(10, 2)
  minAmount     Decimal   @db.Decimal(10, 2) @default(0)
  totalCount    Int       // 发放总数
  usedCount     Int       @default(0)
  startTime     DateTime
  endTime       DateTime
  status        String    @default("active") // active, inactive, expired
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  
  // 新增字段
  isNewUserCoupon Boolean  @default(false) // 是否为新人券
  weeklyLimit   Int       @default(0)  // 每周领取限制（0表示无限制）
  dailyLimit    Int       @default(0)  // 每日领取限制（0表示无限制）
  totalLimit    Int       @default(0)  // 总领取限制（0表示无限制）
  
  userCoupons   UserCoupon[]
  
  @@index([status])
  @@index([startTime, endTime])
  @@index([isNewUserCoupon])
}
```

#### 1.2 修改表：UserCoupon（用户优惠券表）

```prisma
model UserCoupon {
  id         Int      @id @default(autoincrement())
  userId     Int
  couponId   Int
  templateId Int?     // 关联优惠券模板
  acquiredTime DateTime @default(now())
  usedTime   DateTime?
  status     String   // unused, used, expired
  orderId    Int?
  
  // 新增字段
  acquiredWeek Int     // 领取时的周数（用于每周限制）
  acquiredDay  Date    // 领取时的日期（用于每日限制）
  
  user       User     @relation(fields: [userId], references: [id])
  coupon     Coupon   @relation(fields: [couponId], references: [id])
  template   CouponTemplate? @relation(fields: [templateId], references: [id])
  order      Order?   @relation(fields: [orderId], references: [id])
   
  @@unique([userId, couponId])
  @@index([userId, acquiredWeek])
  @@index([userId, acquiredDay])
}
```

#### 1.3 新增表：CouponLimitConfig（优惠券领取限制配置表）

```prisma
model CouponLimitConfig {
  id            Int       @id @default(autoincrement())
  templateId    Int       @unique
  weeklyLimit   Int       @default(0)  // 每周领取限制
  dailyLimit    Int       @default(0)  // 每日领取限制
  totalLimit    Int       @default(0)  // 总领取限制
  resetDay      Int       @default(1)  // 每周重置日（1-7，1表示周一）
  resetHour     Int       @default(0)  // 重置小时（0-23）
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  
  template      CouponTemplate @relation(fields: [templateId], references: [id])
}
```

### 2. 后端API接口

#### 2.1 新增接口

1. **新人券自动发放接口**
   - POST /api/coupons/new-user/{userId}
   - 功能：用户注册后自动发放新人优惠券
   - 触发时机：用户注册成功后调用
   - 返回：发放的优惠券信息

2. **检查领取限制接口**
   - GET /api/coupons/check-limit/{templateId}/{userId}
   - 功能：检查用户是否还能领取该优惠券
   - 返回：{ canAcquire: boolean, message: string, remaining: number }

3. **领取优惠券接口（增强）**
   - POST /api/coupons/acquire
   - 请求体：{ userId, templateId }
   - 增强：添加每周领取限制检查
   - 返回：领取结果

4. **获取用户领取记录接口**
   - GET /api/coupons/acquire-records/{userId}
   - 功能：获取用户优惠券领取记录
   - 返回：领取记录列表

#### 2.2 修改现有接口

1. **获取用户可用优惠券列表**
   - 增加新人券标识字段
   - 增加领取时间限制信息

2. **优惠券模板管理接口**
   - 增加新人券配置字段
   - 增加领取限制配置字段

### 3. 业务逻辑设计

#### 3.1 新人券自动发放逻辑

```typescript
// 新人券发放服务
export class NewUserCouponService {
  // 用户注册时调用
  async issueNewUserCoupons(userId: number) {
    // 1. 查询所有新人券模板
    const newUserTemplates = await prisma.couponTemplate.findMany({
      where: {
        isNewUserCoupon: true,
        status: 'active',
        startTime: { lte: new Date() },
        endTime: { gte: new Date() }
      }
    });
    
    // 2. 为每个模板生成优惠券并发放
    for (const template of newUserTemplates) {
      await this.issueCouponToUser(userId, template);
    }
  }
  
  // 发放单个优惠券
  private async issueCouponToUser(userId: number, template: CouponTemplate) {
    // 生成唯一优惠券码
    const code = generateCouponCode();
    
    // 创建优惠券记录
    const coupon = await prisma.coupon.create({
      data: {
        code,
        name: template.name,
        discountType: template.type,
        discountValue: template.value.toNumber(),
        minAmount: template.minAmount.toNumber(),
        startTime: template.startTime,
        endTime: template.endTime,
        usageLimit: 1, // 新人券只能使用一次
        status: 'active'
      }
    });
    
    // 创建用户优惠券关联
    await prisma.userCoupon.create({
      data: {
        userId,
        couponId: coupon.id,
        templateId: template.id,
        status: 'unused',
        acquiredWeek: this.getCurrentWeek(),
        acquiredDay: new Date()
      }
    });
    
    // 更新模板使用数量
    await prisma.couponTemplate.update({
      where: { id: template.id },
      data: { usedCount: { increment: 1 } }
    });
  }
}
```

#### 3.2 每周领取限制检查逻辑

```typescript
// 领取限制服务
export class CouponLimitService {
  // 检查用户是否还能领取
  async checkAcquireLimit(userId: number, templateId: number) {
    const template = await prisma.couponTemplate.findUnique({
      where: { id: templateId },
      include: { limitConfig: true }
    });
    
    if (!template) {
      return { canAcquire: false, message: '优惠券模板不存在' };
    }
    
    // 检查总领取限制
    if (template.totalLimit > 0) {
      const totalAcquired = await prisma.userCoupon.count({
        where: { templateId }
      });
      
      if (totalAcquired >= template.totalLimit) {
        return { canAcquire: false, message: '优惠券已被领完' };
      }
    }
    
    // 检查每周限制
    if (template.weeklyLimit > 0) {
      const currentWeek = this.getCurrentWeek();
      const weeklyAcquired = await prisma.userCoupon.count({
        where: {
          userId,
          templateId,
          acquiredWeek: currentWeek
        }
      });
      
      if (weeklyAcquired >= template.weeklyLimit) {
        return { 
          canAcquire: false, 
          message: `本周已领取${template.weeklyLimit}张该优惠券`,
          remaining: 0
        };
      }
    }
    
    // 检查每日限制
    if (template.dailyLimit > 0) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const dailyAcquired = await prisma.userCoupon.count({
        where: {
          userId,
          templateId,
          acquiredDay: { gte: today }
        }
      });
      
      if (dailyAcquired >= template.dailyLimit) {
        return { 
          canAcquire: false, 
          message: `今日已领取${template.dailyLimit}张该优惠券`,
          remaining: 0
        };
      }
    }
    
    return { canAcquire: true, message: '可以领取' };
  }
  
  // 获取当前周数
  private getCurrentWeek(): number {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 1);
    const diff = now.getTime() - start.getTime();
    const oneWeek = 1000 * 60 * 60 * 24 * 7;
    return Math.floor(diff / oneWeek);
  }
}
```

### 4. 前端界面设计

#### 4.1 新增页面

1. **新人券展示页面**
   - 路径：/pages/coupons/new-user
   - 功能：展示用户获得的新人优惠券
   - 组件：新人券卡片、使用说明

2. **优惠券领取记录页面**
   - 路径：/pages/coupons/records
   - 功能：展示用户优惠券领取历史
   - 组件：记录列表、筛选条件

#### 4.2 修改现有页面

1. **优惠券列表页面**
   - 增加新人券标识
   - 增加领取限制提示
   - 增加每周剩余领取次数显示

2. **优惠券详情页面**
   - 增加新人券说明
   - 增加领取限制说明

### 5. CMS后台设计

#### 5.1 新增页面

1. **新人券模板管理**
   - 路径：/marketing/new-user-coupon
   - 功能：管理新人优惠券模板
   - 表单字段：新人券标识、发放规则

2. **领取限制配置**
   - 路径：/marketing/coupon-limit
   - 功能：配置优惠券领取限制
   - 表单字段：每周限制、每日限制、总量限制

#### 5.2 修改现有页面

1. **优惠券模板管理**
   - 增加新人券配置选项
   - 增加领取限制配置

### 6. 测试计划

#### 6.1 单元测试

1. **新人券发放测试**
   - 测试用户注册后自动发放新人券
   - 测试新人券模板不存在时的处理
   - 测试新人券发放失败时的回滚

2. **领取限制测试**
   - 测试每周限制检查逻辑
   - 测试每日限制检查逻辑
   - 测试总量限制检查逻辑
   - 测试并发领取场景

#### 6.2 集成测试

1. **新人券流程测试**
   - 用户注册 → 自动发放新人券 → 查看优惠券列表 → 使用优惠券

2. **领取限制流程测试**
   - 领取优惠券 → 检查限制 → 达到限制 → 无法继续领取

#### 6.3 验收标准

1. **新人券自动发放**
   - [ ] 用户注册后自动获得新人优惠券
   - [ ] 新人券有明确的有效期和使用条件
   - [ ] 新人券只能使用一次
   - [ ] 新人券发放记录可查询

2. **每周领取限制**
   - [ ] 用户每周只能领取指定数量的优惠券
   - [ ] 每周一0点重置领取次数
   - [ ] 领取时显示剩余次数
   - [ ] 达到限制后无法继续领取

3. **CMS后台管理**
   - [ ] 可以配置新人券模板
   - [ ] 可以设置领取限制规则
   - [ ] 可以查看领取统计

## 推进步骤

1. **数据库迁移**
   - 创建数据库迁移脚本
   - 添加新人券相关字段
   - 添加领取限制相关字段

2. **后端API开发**
   - 实现新人券发放服务
   - 实现领取限制检查服务
   - 实现相关API接口

3. **前端页面开发**
   - 开发新人券展示页面
   - 开发领取记录页面
   - 修改现有优惠券页面

4. **CMS后台开发**
   - 开发新人券模板管理
   - 开发领取限制配置
   - 修改现有优惠券管理

5. **测试与验收**
   - 编写单元测试
   - 编写集成测试
   - 进行功能验收

6. **部署上线**
   - 部署到测试环境
   - 进行功能验证
   - 上线到生产环境