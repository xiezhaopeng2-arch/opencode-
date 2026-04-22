---
doc_type: feature-design
title: 订单状态机完善模块
version: 1.0
created: 2026-04-22
status: completed
---

# 订单状态机完善模块设计方案

## 1. 功能概述
### 1.1 功能描述
建立统一的订单状态机管理系统，完善订单状态流转逻辑，提供状态转换的验证和约束，实现自动化状态转换，记录状态转换历史。

### 1.2 业务价值
- 统一管理订单状态转换逻辑，避免业务代码分散
- 提供状态转换验证，确保业务规则一致性
- 支持自动化状态转换，提升运营效率
- 记录状态转换历史，便于问题追踪和审计

### 1.3 技术栈
- 前端：uni-app + Vue3 + TypeScript + uView-plus
- 后端：Node.js + Koa + TypeScript
- 数据库：MySQL + Prisma ORM
- 设计模式：状态模式 + 策略模式

## 2. 技术方案
### 2.1 状态机架构设计
#### 2.1.1 核心类设计
```typescript
// 状态枚举
enum OrderStatus {
  PENDING_PAYMENT = 1,  // 待支付
  PENDING_SHIP = 2,     // 待发货
  PENDING_RECEIVE = 3,  // 待收货
  COMPLETED = 4,        // 已完成
  CANCELLED = 5,        // 已取消
  REFUNDING = 6,        // 退款中
  REFUNDED = 7          // 已退款
}

// 状态转换事件
enum OrderStatusEvent {
  PAY = 'pay',           // 支付
  SHIP = 'ship',         // 发货
  RECEIVE = 'receive',   // 收货
  CANCEL = 'cancel',     // 取消
  APPLY_REFUND = 'apply_refund', // 申请退款
  APPROVE_REFUND = 'approve_refund', // 批准退款
  REJECT_REFUND = 'reject_refund',   // 拒绝退款
  TIMEOUT = 'timeout'    // 超时
}

// 状态转换规则
interface StatusTransition {
  from: OrderStatus;
  to: OrderStatus;
  event: OrderStatusEvent;
  condition?: () => boolean;
  action?: () => Promise<void>;
}

// 状态机类
class OrderStateMachine {
  private currentState: OrderStatus;
  private orderId: number;
  private transitions: StatusTransition[];
  
  constructor(orderId: number, initialState: OrderStatus);
  
  // 状态转换
  async transition(event: OrderStatusEvent, context?: any): Promise<boolean>;
  
  // 验证状态转换
  canTransition(event: OrderStatusEvent): boolean;
  
  // 获取当前状态
  getCurrentState(): OrderStatus;
  
  // 获取可用转换
  getAvailableTransitions(): StatusTransition[];
}
```

#### 2.1.2 状态机管理器
```typescript
class OrderStateMachineManager {
  private static instance: OrderStateMachineManager;
  private stateMachines: Map<number, OrderStateMachine>;
  
  // 获取状态机实例
  getStateMachine(orderId: number, initialState: OrderStatus): OrderStateMachine;
  
  // 注册状态转换规则
  registerTransition(transition: StatusTransition): void;
  
  // 获取所有可用转换
  getAllTransitions(): StatusTransition[];
  
  // 验证状态转换
  validateTransition(from: OrderStatus, event: OrderStatusEvent): boolean;
}
```

### 2.2 前端实现
#### 2.2.1 状态展示组件
**组件**：`OrderStatusTimeline.vue`

**功能**：
- 显示订单状态流转时间线
- 显示当前状态和历史状态
- 显示状态转换时间和操作人
- 支持状态转换操作按钮

**UI组件**：
- 状态时间线组件
- 状态图标组件
- 操作按钮组件
- 状态详情弹窗

#### 2.2.2 状态管理Store
**Store**：`orderStatusStore.ts`

**功能**：
- 管理订单状态
- 处理状态转换请求
- 管理状态历史记录
- 处理状态转换错误

### 2.3 后端实现
#### 2.3.1 状态机服务
**服务**：`orderStateMachineService.ts`

**功能**：
- 管理订单状态机实例
- 处理状态转换请求
- 验证状态转换规则
- 记录状态转换历史

**API接口**：
- `POST /api/orders/:id/transition` - 状态转换
- `GET /api/orders/:id/status-history` - 获取状态历史
- `GET /api/orders/:id/available-transitions` - 获取可用转换
- `POST /api/orders/:id/auto-transition` - 自动状态转换

#### 2.3.2 状态转换历史服务
**服务**：`orderStatusHistoryService.ts`

**功能**：
- 记录状态转换历史
- 查询状态转换历史
- 统计状态转换数据
- 导出状态转换报告

### 2.4 数据库变更
#### 2.4.1 新增OrderStatusHistory表
```prisma
model OrderStatusHistory {
  id          Int      @id @default(autoincrement())
  orderId     Int      // 订单ID
  fromStatus  Int      // 原状态
  toStatus    Int      // 目标状态
  event       String   // 触发事件
  operatorId  Int?     // 操作人ID
  operatorType String  @default("system") // 操作人类型：user/admin/system
  reason      String?  // 转换原因
  metadata    String?  // 元数据（JSON格式）
  createdAt   DateTime @default(now())
  
  order       Order    @relation(fields: [orderId], references: [id])
  
  @@index([orderId])
  @@index([createdAt])
}
```

#### 2.4.2 Order表扩展
```prisma
model Order {
  // 现有字段...
  
  // 状态相关字段
  statusHistory    OrderStatusHistory[]
  lastStatusChange DateTime?           // 最后状态变更时间
  statusVersion    Int      @default(0) // 状态版本号（乐观锁）
}
```

### 2.5 状态转换规则配置
#### 2.5.1 状态转换规则表
```prisma
model OrderStatusTransitionRule {
  id          Int      @id @default(autoincrement())
  fromStatus  Int      // 原状态
  toStatus    Int      // 目标状态
  event       String   // 触发事件
  condition   String?  // 转换条件（JSON格式）
  action      String?  // 转换动作（JSON格式）
  isActive    Boolean  @default(true)
  priority    Int      @default(0) // 优先级
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  
  @@unique([fromStatus, event])
  @@index([isActive])
}
```

#### 2.5.2 预定义转换规则
```typescript
const defaultTransitions: StatusTransition[] = [
  // 待支付 -> 待发货（支付成功）
  { from: OrderStatus.PENDING_PAYMENT, to: OrderStatus.PENDING_SHIP, event: OrderStatusEvent.PAY },
  
  // 待发货 -> 待收货（发货）
  { from: OrderStatus.PENDING_SHIP, to: OrderStatus.PENDING_RECEIVE, event: OrderStatusEvent.SHIP },
  
  // 待收货 -> 已完成（确认收货）
  { from: OrderStatus.PENDING_RECEIVE, to: OrderStatus.COMPLETED, event: OrderStatusEvent.RECEIVE },
  
  // 待支付 -> 已取消（取消）
  { from: OrderStatus.PENDING_PAYMENT, to: OrderStatus.CANCELLED, event: OrderStatusEvent.CANCEL },
  
  // 待支付 -> 已取消（超时）
  { from: OrderStatus.PENDING_PAYMENT, to: OrderStatus.CANCELLED, event: OrderStatusEvent.TIMEOUT },
  
  // 待发货 -> 退款中（申请退款）
  { from: OrderStatus.PENDING_SHIP, to: OrderStatus.REFUNDING, event: OrderStatusEvent.APPLY_REFUND },
  
  // 待收货 -> 退款中（申请退款）
  { from: OrderStatus.PENDING_RECEIVE, to: OrderStatus.REFUNDING, event: OrderStatusEvent.APPLY_REFUND },
  
  // 退款中 -> 已退款（批准退款）
  { from: OrderStatus.REFUNDING, to: OrderStatus.REFUNDED, event: OrderStatusEvent.APPROVE_REFUND },
  
  // 退款中 -> 待发货（拒绝退款）
  { from: OrderStatus.REFUNDING, to: OrderStatus.PENDING_SHIP, event: OrderStatusEvent.REJECT_REFUND },
];
```

## 3. 实现计划
### 3.1 第一阶段：核心状态机实现
1. 创建状态枚举和事件枚举
2. 实现OrderStateMachine类
3. 实现OrderStateMachineManager类
4. 实现状态转换验证逻辑

### 3.2 第二阶段：数据库和API实现
1. 创建OrderStatusHistory表
2. 扩展Order表字段
3. 实现状态机服务API
4. 实现状态历史服务API

### 3.3 第三阶段：前端集成
1. 创建状态展示组件
2. 实现状态管理Store
3. 集成到订单详情页面
4. 实现状态转换操作

### 3.4 第四阶段：自动化状态转换
1. 实现超时自动取消
2. 实现物流状态同步
3. 实现自动化状态转换调度
4. 实现状态转换通知

## 4. 测试计划
### 4.1 单元测试
- 状态机类测试
- 状态转换验证测试
- 状态历史记录测试
- 状态转换规则测试

### 4.2 集成测试
- 状态转换API测试
- 前端状态展示测试
- 自动化状态转换测试
- 状态历史查询测试

### 4.3 性能测试
- 状态转换性能测试
- 状态历史记录性能测试
- 并发状态转换测试

## 5. 风险评估
### 5.1 技术风险
- 状态机设计过于复杂，影响性能
- 状态转换规则与现有业务逻辑冲突
- 状态历史记录存储影响数据库性能

### 5.2 业务风险
- 状态转换规则不符合业务需求
- 自动化状态转换产生误操作
- 状态转换历史记录不完整

### 5.3 缓解措施
- 采用配置化状态转换规则，便于调整
- 实现状态转换验证，避免误操作
- 实现状态转换历史记录，便于追踪
- 实现状态转换回滚机制

## 6. 验收标准
### 6.1 功能验收
- [ ] 状态机架构设计合理，易于扩展
- [ ] 状态转换规则配置化，支持动态调整
- [ ] 状态转换验证完整，符合业务规则
- [ ] 状态转换历史记录完整，可查询
- [ ] 自动化状态转换准确，无误操作

### 6.2 技术验收
- [ ] 状态机代码结构清晰，符合设计模式
- [ ] 状态转换性能满足要求
- [ ] 状态历史记录存储合理
- [ ] 单元测试覆盖率 > 80%
- [ ] 集成测试通过率 100%

### 6.3 用户体验验收
- [ ] 状态展示清晰易懂
- [ ] 状态转换操作便捷
- [ ] 状态变更通知及时
- [ ] 异常状态处理友好