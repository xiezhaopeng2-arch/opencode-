---
doc_type: feature-design
title: 售后/退款流程
version: 1.0
created: 2026-05-12
status: accepted
---

# 售后/退款流程设计方案

## 1. 功能概述
### 1.1 功能描述
实现完整的售后/退款流程，包括用户申请退款、商家审核退款、退款状态流转和通知机制，解决当前退款流程不完整的问题。

### 1.2 业务价值
- 完成交易闭环，使系统具备完整的售后服务能力
- 提升用户体验，提供透明的退款流程
- 提高运营效率，提供便捷的退款管理工具
- 确保财务合规，提供完整的退款记录

### 1.3 技术栈
- 前端：uni-app + Vue3 + TypeScript + uView-plus（用户端）
- 后端：Node.js + Koa + TypeScript
- 数据库：MySQL + Prisma ORM
- CMS：Vue3 + Element Plus（商家端）

## 2. 技术方案
### 2.1 用户端退款申请流程
#### 2.1.1 退款申请页面 (`/pages/order/refund-apply.vue`)
**功能**：
- 显示订单基本信息（订单号、商品信息、订单金额）
- 选择退款类型（全额退款/部分退款）
- 选择退款原因（下拉选择）
- 填写退款说明（可选）
- 提交退款申请

**UI组件**：
- 订单信息卡片
- 退款类型选择器
- 退款原因选择器
- 退款说明输入框
- 提交按钮

**页面逻辑**：
```typescript
// 退款原因选项
const refundReasons = [
  { label: '商品质量问题', value: 'quality_issue' },
  { label: '商品与描述不符', value: 'description_mismatch' },
  { label: '发货速度太慢', value: 'slow_shipping' },
  { label: '商品损坏', value: 'damaged_goods' },
  { label: '不想要了/拍错', value: 'changed_mind' },
  { label: '其他原因', value: 'other' }
];
```

#### 2.1.2 退款状态页面 (`/pages/order/refund-status.vue`)
**功能**：
- 显示退款申请状态
- 显示退款处理进度
- 显示退款审核结果
- 显示退款金额和到账时间

**UI组件**：
- 退款状态时间线
- 退款信息卡片
- 操作按钮组

### 2.2 商家端退款审核流程
#### 2.2.1 退款管理页面 (`/views/order/refund.vue`)
**功能**：
- 显示退款申请列表
- 按状态筛选（待审核、已同意、已拒绝）
- 显示退款详情
- 同意/拒绝退款申请
- 填写拒绝原因

**UI组件**：
- 退款列表表格
- 退款详情弹窗
- 审核操作对话框

#### 2.2.2 退款详情组件 (`/components/RefundDetail.vue`)
**功能**：
- 显示订单详情
- 显示退款申请信息
- 显示用户上传的凭证
- 显示审核历史记录

### 2.3 后端API接口
#### 2.3.1 用户端接口
**现有接口**：
- `POST /api/orders/:id/refund` - 申请退款（已存在）
- `GET /api/orders/:id` - 获取订单详情（已存在）

**新增接口**：
- `GET /api/orders/:id/refund/status` - 查询退款状态
- `GET /api/orders/:id/refund/detail` - 获取退款详情

#### 2.3.2 商家端接口
**现有接口**：
- `POST /api/admin/orders/:id/refund` - 审核退款（已存在）
- `GET /api/admin/orders` - 获取订单列表（已存在）
- `GET /api/admin/orders/:id` - 获取订单详情（已存在）

**新增接口**：
- `GET /api/admin/orders/refund/list` - 获取退款申请列表
- `GET /api/admin/orders/refund/stats` - 获取退款统计

#### 2.3.3 退款审核接口设计
**审核退款接口**：
```http
POST /api/admin/orders/:id/refund
Content-Type: application/json

{
  "approved": true,
  "reason": "同意退款，商品存在质量问题"
}
```

**响应**：
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "orderId": 123,
    "refundStatus": "approved",
    "refundTime": "2026-05-12T10:30:00Z",
    "refundAmount": 99.00
  }
}
```

### 2.4 数据库变更
#### 2.4.1 Order表扩展
```prisma
model Order {
  // 现有字段...
  
  // 退款相关字段
  refundReason     String?    // 退款原因
  refundDesc       String?    // 退款说明
  refundTime       DateTime?  // 退款时间
  refundAmount     Decimal?   // 退款金额
  refundStatus     String?    // 退款状态：pending/approved/rejected
  refundOperatorId Int?       // 退款操作人ID
  refundOperatorType String?  // 操作人类型：user/admin
}
```

#### 2.4.2 新增RefundRecord表
```prisma
model RefundRecord {
  id             Int      @id @default(autoincrement())
  orderId        Int      // 订单ID
  order          Order    @relation(fields: [orderId], references: [id])
  
  // 退款信息
  refundNo       String   @unique // 退款单号
  refundAmount   Decimal  // 退款金额
  refundReason   String   // 退款原因
  refundDesc     String?  // 退款说明
  
  // 申请信息
  applyUserId    Int      // 申请人ID
  applyTime      DateTime // 申请时间
  applyType      String   // 申请类型：full/partial
  
  // 审核信息
  status         String   @default("pending") // pending/approved/rejected
  auditUserId    Int?     // 审核人ID
  auditTime      DateTime? // 审核时间
  auditRemark    String?  // 审核备注
  
  // 退款信息
  refundTime     DateTime? // 退款时间
  refundChannel  String?  // 退款渠道
  refundTradeNo  String?  // 退款交易号
  
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt
  
  @@index([orderId])
  @@index([status])
  @@index([applyUserId])
}
```

### 2.5 状态流转设计
#### 2.5.1 退款状态定义
```typescript
enum RefundStatus {
  PENDING = 'pending',     // 待审核
  APPROVED = 'approved',   // 已同意
  REJECTED = 'rejected',   // 已拒绝
  PROCESSING = 'processing', // 处理中
  SUCCESS = 'success',     // 退款成功
  FAILED = 'failed'        // 退款失败
}
```

#### 2.5.2 状态流转规则
```
用户申请退款 → PENDING（待审核）
PENDING → APPROVED（商家同意）
PENDING → REJECTED（商家拒绝）
APPROVED → PROCESSING（退款处理中）
PROCESSING → SUCCESS（退款成功）
PROCESSING → FAILED（退款失败）
```

#### 2.5.3 订单状态与退款状态关系
```
待支付(1) → 不可退款
待发货(2) → 可申请退款 → 退款中(6) → 已退款(7)
待收货(3) → 可申请退款 → 退款中(6) → 已退款(7)
已完成(4) → 可申请退款 → 退款中(6) → 已退款(7)
已取消(5) → 不可退款
退款中(6) → 可审核退款
已退款(7) → 不可再次退款
```

## 3. API接口详细设计
### 3.1 用户端接口
#### 3.1.1 申请退款
**请求**：
```http
POST /api/orders/:id/refund
Content-Type: application/json

{
  "refundAmount": 99.00,
  "refundReason": "quality_issue",
  "refundDesc": "商品有破损，无法使用"
}
```

**响应**：
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "refundNo": "RF20260512001",
    "orderId": 123,
    "refundAmount": 99.00,
    "refundStatus": "pending",
    "applyTime": "2026-05-12T10:30:00Z"
  }
}
```

#### 3.1.2 查询退款状态
**请求**：
```http
GET /api/orders/:id/refund/status
```

**响应**：
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "orderId": 123,
    "refundNo": "RF20260512001",
    "refundAmount": 99.00,
    "refundStatus": "pending",
    "applyTime": "2026-05-12T10:30:00Z",
    "estimatedTime": "2026-05-14T10:30:00Z"
  }
}
```

### 3.2 商家端接口
#### 3.2.1 获取退款申请列表
**请求**：
```http
GET /api/admin/orders/refund/list
?page=1&pageSize=20&status=pending
```

**响应**：
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "list": [
      {
        "orderId": 123,
        "orderNo": "ORD20260512001",
        "refundNo": "RF20260512001",
        "refundAmount": 99.00,
        "refundReason": "quality_issue",
        "refundStatus": "pending",
        "applyTime": "2026-05-12T10:30:00Z",
        "user": {
          "id": 1,
          "nickname": "用户1",
          "avatar": "https://..."
        },
        "order": {
          "totalAmount": 99.00,
          "payAmount": 99.00,
          "status": 2
        }
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "total": 5,
      "totalPage": 1
    }
  }
}
```

#### 3.2.2 审核退款
**请求**：
```http
POST /api/admin/orders/:id/refund
Content-Type: application/json

{
  "approved": true,
  "reason": "同意退款，商品存在质量问题"
}
```

**响应**：
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "orderId": 123,
    "refundStatus": "approved",
    "refundTime": "2026-05-12T10:30:00Z",
    "refundAmount": 99.00
  }
}
```

## 4. 测试计划
### 4.1 单元测试
#### 4.1.1 退款服务测试
- 测试退款申请逻辑
- 测试退款审核逻辑
- 测试退款状态流转
- 测试退款金额计算

#### 4.1.2 退款控制器测试
- 测试退款申请接口
- 测试退款审核接口
- 测试退款状态查询接口

### 4.2 集成测试
#### 4.2.1 用户端集成测试
- 测试退款申请页面渲染
- 测试退款申请流程
- 测试退款状态查询

#### 4.2.2 商家端集成测试
- 测试退款列表页面渲染
- 测试退款审核流程
- 测试退款统计功能

### 4.3 用户验收测试
#### 4.3.1 功能测试
- 测试完整退款流程
- 测试退款申请成功场景
- 测试退款申请失败场景
- 测试退款审核场景

#### 4.3.2 性能测试
- 测试退款列表加载速度
- 测试退款审核接口响应时间
- 测试并发退款处理

## 5. 实现步骤
### 5.1 第一阶段：数据库和后端API
1. 创建数据库迁移脚本
2. 实现退款记录服务（refundService.ts）
3. 扩展订单服务退款相关方法
4. 实现退款API接口
5. 编写单元测试

### 5.2 第二阶段：用户端前端
1. 创建退款申请页面（refund-apply.vue）
2. 创建退款状态页面（refund-status.vue）
3. 集成到订单详情页面
4. 实现退款状态管理
5. 编写前端测试

### 5.3 第三阶段：商家端前端
1. 创建退款管理页面（refund.vue）
2. 创建退款详情组件
3. 实现退款审核功能
4. 实现退款统计功能
5. 编写前端测试

### 5.4 第四阶段：集成测试和优化
1. 前后端集成测试
2. 微信退款集成测试
3. 性能优化
4. 安全测试
5. 用户验收测试

## 6. 风险与应对
### 6.1 技术风险
1. **微信退款API限制**
   - 应对：实现退款频率限制，避免触发微信限制
2. **退款状态不一致**
   - 应对：实现状态同步机制，定期检查退款状态
3. **退款金额计算错误**
   - 应对：实现严格的金额验证和计算逻辑

### 6.2 业务风险
1. **恶意退款**
   - 应对：实现退款次数限制，记录退款历史
2. **退款资金安全**
   - 应对：实现退款审核流程，防止误操作
3. **退款时效性**
   - 应对：设置退款处理时限，定期提醒审核

## 7. 验收标准
### 7.1 功能验收
- [ ] 用户可以申请退款并选择退款原因
- [ ] 用户可以查看退款申请状态
- [ ] 商家可以查看退款申请列表
- [ ] 商家可以审核退款申请（同意/拒绝）
- [ ] 退款状态正确流转
- [ ] 退款金额正确计算和处理

### 7.2 技术验收
- [ ] 退款API接口正确工作
- [ ] 退款状态与订单状态同步
- [ ] 退款记录完整保存
- [ ] 退款安全验证通过
- [ ] 退款日志记录完整

### 7.3 用户体验验收
- [ ] 退款流程清晰易懂
- [ ] 退款状态反馈及时
- [ ] 错误处理友好
- [ ] 移动端适配良好