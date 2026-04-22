---
doc_type: feature-design
title: 订单超时处理模块
version: 1.0
created: 2026-04-22
status: draft
---

# 订单超时处理模块设计方案

## 1. 需求摘要

### 1.1 背景
根据PRD文档ORD-002订单状态机要求，订单支付超时时间为30分钟。当前系统在支付时检查订单是否过期，但缺乏后台自动取消超时订单的机制。

### 1.2 核心问题
1. 超时订单未自动取消，导致库存被长期占用
2. 用户可能看到已过期但仍显示为"待支付"的订单
3. 优惠券使用后未返还，影响用户体验

### 1.3 解决方案
开发订单超时处理模块，实现：
1. 后台定时任务自动取消超时订单
2. 超时订单的库存回滚
3. 优惠券返还机制
4. 超时日志记录

## 2. 技术方案

### 2.1 架构设计
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   定时任务调度   │───▶│  订单超时服务   │───▶│   数据库操作    │
│  (node-cron)    │    │  (OrderTimeout) │    │   (Prisma)      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                              │
                              ▼
                       ┌─────────────────┐
                       │   通知服务      │
                       │  (可选)         │
                       └─────────────────┘
```

### 2.2 核心组件

#### 2.2.1 订单超时服务 (OrderTimeoutService)
- **职责**：检查并处理超时订单
- **方法**：
  - `checkTimeoutOrders()`: 检查超时订单
  - `cancelTimeoutOrder()`: 取消单个超时订单
  - `restoreInventory()`: 恢复库存
  - `restoreCoupon()`: 返还优惠券

#### 2.2.2 定时任务调度
- **频率**：每分钟执行一次
- **工具**：node-cron
- **配置**：可配置的超时时间（默认30分钟）

#### 2.2.3 数据库变更
- 订单表添加 `timeoutAt` 字段（超时时间）
- 订单表添加 `timeoutStatus` 字段（超时状态）
- 添加超时日志表

### 2.3 业务流程

#### 2.3.1 订单创建时
1. 计算超时时间：`createdAt + 30分钟`
2. 设置 `timeoutAt` 字段
3. 设置 `timeoutStatus = 'pending'`

#### 2.3.2 定时任务执行时
1. 查询所有 `status = 1`（待支付）且 `timeoutAt < now()` 的订单
2. 对每个超时订单：
   a. 恢复库存
   b. 返还优惠券（如有）
   c. 更新订单状态为 `CANCELLED`
   d. 设置 `timeoutStatus = 'cancelled'`
   e. 记录超时日志

#### 2.3.3 支付成功时
1. 更新 `timeoutStatus = 'paid'`
2. 清除定时任务检查

### 2.4 数据库设计

#### 2.4.1 订单表添加字段
```sql
ALTER TABLE orders ADD COLUMN timeout_at DATETIME NULL;
ALTER TABLE orders ADD COLUMN timeout_status VARCHAR(20) DEFAULT 'pending';
```

#### 2.4.2 超时日志表
```sql
CREATE TABLE order_timeout_logs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  order_id INT NOT NULL,
  order_no VARCHAR(50) NOT NULL,
  user_id INT NOT NULL,
  timeout_at DATETIME NOT NULL,
  cancelled_at DATETIME NOT NULL,
  reason VARCHAR(255) DEFAULT '超时自动取消',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_order_id (order_id),
  INDEX idx_timeout_at (timeout_at)
);
```

## 3. 接口设计

### 3.1 内部接口
```typescript
// 订单超时服务接口
interface OrderTimeoutService {
  // 检查超时订单
  checkTimeoutOrders(): Promise<TimeoutResult>;
  
  // 取消超时订单
  cancelTimeoutOrder(orderId: number): Promise<void>;
  
  // 恢复库存
  restoreInventory(orderId: number): Promise<void>;
  
  // 返还优惠券
  restoreCoupon(orderId: number): Promise<void>;
}

// 超时结果
interface TimeoutResult {
  checked: number;      // 检查的订单数
  cancelled: number;    // 取消的订单数
  failed: number;       // 失败的订单数
  details: TimeoutDetail[];
}
```

### 3.2 管理接口（可选）
```typescript
// 手动触发超时检查
POST /api/admin/orders/timeout-check
// 获取超时统计
GET /api/admin/orders/timeout-stats
```

## 4. 验收标准

### 4.1 功能验收
- [ ] 订单创建30分钟后自动取消
- [ ] 超时订单库存正确恢复
- [ ] 使用的优惠券正确返还
- [ ] 超时日志正确记录
- [ ] 支付成功的订单不会被取消

### 4.2 性能验收
- [ ] 定时任务执行时间 < 5秒
- [ ] 支持同时处理100个超时订单
- [ ] 数据库查询使用索引，响应时间 < 100ms

### 4.3 异常处理
- [ ] 网络异常时任务可重试
- [ ] 数据库异常时记录错误日志
- [ ] 部分订单处理失败不影响其他订单

## 5. 风险与缓解

### 5.1 技术风险
1. **定时任务并发**：使用分布式锁避免重复执行
2. **数据库压力**：分批处理，每批最多100个订单
3. **内存泄漏**：使用连接池，及时释放资源

### 5.2 业务风险
1. **误取消订单**：添加支付状态双重检查
2. **库存不一致**：使用事务保证数据一致性
3. **优惠券返还失败**：记录失败日志，支持手动处理

## 6. 实施计划

### 6.1 第一阶段：基础功能
1. 创建订单超时服务
2. 实现定时任务调度
3. 添加数据库字段

### 6.2 第二阶段：完善功能
1. 实现库存恢复
2. 实现优惠券返还
3. 添加超时日志

### 6.3 第三阶段：优化与测试
1. 性能优化
2. 单元测试
3. 集成测试

## 7. 依赖与约束

### 7.1 技术依赖
- Prisma ORM
- node-cron
- 现有订单服务

### 7.2 业务约束
- 超时时间固定为30分钟（可配置）
- 仅处理待支付状态的订单
- 优惠券返还仅限未使用的优惠券

## 8. 监控与告警

### 8.1 监控指标
- 超时订单数量
- 取消成功率
- 任务执行时间
- 库存恢复成功率

### 8.2 告警规则
- 超时订单数量 > 100
- 取消成功率 < 95%
- 任务执行时间 > 10秒