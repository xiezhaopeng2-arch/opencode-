---
doc_type: feature-design
title: 支付页面功能
version: 1.0
created: 2026-04-22
status: completed
---

# 支付页面功能设计方案

## 1. 功能概述
### 1.1 功能描述
实现完整的支付流程，包括支付页面、支付结果页面和真正的微信支付集成，解决当前支付流程不完整的问题。

### 1.2 业务价值
- 完成交易闭环，使系统可实际上线运营
- 提升用户体验，提供完整的支付流程
- 确保支付安全，符合微信支付规范

### 1.3 技术栈
- 前端：uni-app + Vue3 + TypeScript + uView-plus
- 后端：Node.js + Koa + TypeScript
- 数据库：MySQL + Prisma ORM
- 支付：微信支付API

## 2. 技术方案
### 2.1 前端实现
#### 2.1.1 支付页面 (`/pages/order/payment.vue`)
**功能**：
- 显示订单信息（订单号、商品列表、总金额）
- 显示支付方式选择（微信支付）
- 显示支付按钮和支付状态
- 显示支付倒计时（30分钟超时）

**UI组件**：
- 订单信息卡片
- 支付方式选择器
- 支付按钮
- 倒计时组件
- 加载状态组件

#### 2.1.2 支付结果页面 (`/pages/order/pay-result.vue`)
**功能**：
- 显示支付成功/失败状态
- 显示订单信息
- 提供继续购物或查看订单按钮
- 支付失败时提供重试选项

**UI组件**：
- 状态图标（成功/失败）
- 订单信息卡片
- 操作按钮组

### 2.2 后端实现
#### 2.2.1 微信支付集成
**服务**：`payService.ts`（重构现有Mock实现）

**功能**：
- 统一下单：创建微信支付订单
- 支付结果查询：查询支付状态
- 支付回调处理：处理微信支付回调
- 支付退款：处理退款请求

**API接口**：
- `POST /api/pay/create` - 创建支付订单
- `GET /api/pay/query/:orderId` - 查询支付状态
- `POST /api/pay/notify` - 微信支付回调
- `POST /api/pay/refund` - 申请退款

#### 2.2.2 支付状态管理
**服务**：`paymentService.ts`

**功能**：
- 支付状态管理（待支付、支付中、支付成功、支付失败、支付超时）
- 支付超时处理（30分钟自动取消）
- 支付日志记录

### 2.3 数据库变更
#### 2.3.1 Order表扩展
```prisma
model Order {
  // 现有字段...
  
  // 支付相关字段
  paymentId      String?    // 支付流水号
  paymentTime    DateTime?  // 支付时间
  paymentMethod  String?    // 支付方式
  paymentStatus  PaymentStatus @default(PENDING) // 支付状态
  expireTime     DateTime?  // 支付超时时间
  
  // 关系
  payment        Payment?   // 支付记录
}
```

#### 2.3.2 新增Payment表
```prisma
model Payment {
  id             String   @id @default(cuid())
  orderId        String   // 订单ID
  order          Order    @relation(fields: [orderId], references: [id])
  
  // 微信支付相关
  transactionId  String?  // 微信支付交易号
  prepayId       String?  // 预支付交易会话标识
  codeUrl        String?  // 二维码链接（扫码支付）
  h5Url          String?  // H5支付链接
  
  // 支付信息
  totalAmount    Decimal  // 支付金额
  status         PaymentStatus @default(PENDING)
  payTime        DateTime? // 实际支付时间
  expireTime     DateTime? // 支付超时时间
  
  // 回调信息
  notifyData     Json?    // 微信回调数据
  notifyTime     DateTime? // 回调时间
  
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt
  
  @@index([orderId])
  @@index([transactionId])
}
```

#### 2.3.3 枚举类型
```prisma
enum PaymentStatus {
  PENDING    // 待支付
  PROCESSING // 支付中
  SUCCESS    // 支付成功
  FAILED     // 支付失败
  EXPIRED    // 支付超时
  REFUNDED   // 已退款
}
```

## 3. API接口设计
### 3.1 前端调用接口
#### 3.1.1 创建支付订单
**请求**：
```http
POST /api/pay/create
Content-Type: application/json

{
  "orderId": "order_123456"
}
```

**响应**：
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "paymentId": "pay_123456",
    "prepayId": "wx1234567890",
    "nonceStr": "abc123",
    "timestamp": "1619212800",
    "signType": "RSA",
    "paySign": "xxxxx",
    "appId": "wx1234567890",
    "timeStamp": "1619212800",
    "package": "prepay_id=wx1234567890",
    "payUrl": "weixin://wxpay/bizpayurl?pr=xxxxx"
  }
}
```

#### 3.1.2 查询支付状态
**请求**：
```http
GET /api/pay/query/:orderId
```

**响应**：
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "orderId": "order_123456",
    "paymentStatus": "SUCCESS",
    "paymentTime": "2026-04-22T10:30:00Z",
    "transactionId": "wx1234567890"
  }
}
```

### 3.2 微信支付回调接口
#### 3.2.1 支付结果通知
**请求**：
```http
POST /api/pay/notify
Content-Type: application/xml

<xml>
  <appid><![CDATA[wx1234567890]]></appid>
  <mch_id><![CDATA[1234567890]]></mch_id>
  <nonce_str><![CDATA[abc123]]></nonce_str>
  <sign><![CDATA[xxxxx]]></sign>
  <result_code><![CDATA[SUCCESS]]></result_code>
  <return_code><![CDATA[SUCCESS]]></return_code>
  <return_msg><![CDATA[OK]]></return_msg>
  <transaction_id><![CDATA[wx1234567890]]></transaction_id>
  <out_trade_no><![CDATA[order_123456]]></out_trade_no>
  <total_fee><![CDATA[1000]]></total_fee>
  <time_end><![CDATA[20260422103000]]></time_end>
</xml>
```

**响应**：
```xml
<xml>
  <return_code><![CDATA[SUCCESS]]></return_code>
  <return_msg><![CDATA[OK]]></return_msg>
</xml>
```

## 4. 数据库变更
### 4.1 迁移脚本
```sql
-- 扩展Order表
ALTER TABLE `Order` 
ADD COLUMN `paymentId` VARCHAR(191) NULL,
ADD COLUMN `paymentTime` DATETIME NULL,
ADD COLUMN `paymentMethod` VARCHAR(191) NULL,
ADD COLUMN `paymentStatus` ENUM('PENDING', 'PROCESSING', 'SUCCESS', 'FAILED', 'EXPIRED', 'REFUNDED') DEFAULT 'PENDING',
ADD COLUMN `expireTime` DATETIME NULL;

-- 创建Payment表
CREATE TABLE `Payment` (
  `id` VARCHAR(191) NOT NULL,
  `orderId` VARCHAR(191) NOT NULL,
  `transactionId` VARCHAR(191) NULL,
  `prepayId` VARCHAR(191) NULL,
  `codeUrl` VARCHAR(191) NULL,
  `h5Url` VARCHAR(191) NULL,
  `totalAmount` DECIMAL(10,2) NOT NULL,
  `status` ENUM('PENDING', 'PROCESSING', 'SUCCESS', 'FAILED', 'EXPIRED', 'REFUNDED') DEFAULT 'PENDING',
  `payTime` DATETIME NULL,
  `expireTime` DATETIME NULL,
  `notifyData` JSON NULL,
  `notifyTime` DATETIME NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  INDEX `Payment_orderId_idx`(`orderId`),
  INDEX `Payment_transactionId_idx`(`transactionId`),
  FOREIGN KEY (`orderId`) REFERENCES `Order`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

## 5. 测试计划
### 5.1 单元测试
#### 5.1.1 支付服务测试
- 测试统一下单功能
- 测试支付状态查询
- 测试支付回调处理
- 测试支付超时处理

#### 5.1.2 支付状态管理测试
- 测试支付状态流转
- 测试支付超时逻辑
- 测试支付日志记录

### 5.2 集成测试
#### 5.2.1 前端集成测试
- 测试支付页面渲染
- 测试支付流程跳转
- 测试支付状态更新

#### 5.2.2 后端集成测试
- 测试支付API接口
- 测试微信支付回调
- 测试支付状态同步

### 5.3 用户验收测试
#### 5.3.1 功能测试
- 测试完整支付流程
- 测试支付成功场景
- 测试支付失败场景
- 测试支付超时场景

#### 5.3.2 性能测试
- 测试支付页面加载速度
- 测试支付接口响应时间
- 测试并发支付处理

## 6. 实现步骤
### 6.1 第一阶段：数据库和后端API
1. 创建数据库迁移脚本
2. 实现支付服务（payService.ts）
3. 实现支付状态管理（paymentService.ts）
4. 实现支付API接口
5. 编写单元测试

### 6.2 第二阶段：前端页面
1. 创建支付页面（payment.vue）
2. 创建支付结果页面（pay-result.vue）
3. 集成微信支付JS-SDK
4. 实现支付状态管理
5. 编写前端测试

### 6.3 第三阶段：集成测试和优化
1. 前后端集成测试
2. 微信支付沙箱测试
3. 性能优化
4. 安全测试
5. 用户验收测试

## 7. 风险与应对
### 7.1 技术风险
1. **微信支付API配置复杂**
   - 应对：提前准备商户资质，参考官方文档
2. **支付安全要求高**
   - 应对：实现严格的安全验证，使用HTTPS
3. **支付回调处理复杂**
   - 应对：实现重试机制，记录详细日志

### 7.2 业务风险
1. **支付超时处理**
   - 应对：实现定时任务，及时处理超时订单
2. **支付状态不一致**
   - 应对：实现状态同步机制，定期检查支付状态

## 8. 验收标准
### 8.1 功能验收
- [ ] 支付页面正确显示订单信息
- [ ] 支付页面支持微信支付方式
- [ ] 支付成功跳转到成功页面
- [ ] 支付失败显示失败原因和重试选项
- [ ] 支付超时自动取消订单
- [ ] 支付状态实时更新

### 8.2 技术验收
- [ ] 微信支付API正确集成
- [ ] 支付回调处理正确
- [ ] 支付安全验证通过
- [ ] 支付日志记录完整

### 8.3 用户体验验收
- [ ] 支付流程清晰易懂
- [ ] 支付状态反馈及时
- [ ] 错误处理友好
- [ ] 移动端适配良好