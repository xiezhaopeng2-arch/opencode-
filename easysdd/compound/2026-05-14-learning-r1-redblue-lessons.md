---
doc_type: learning
track: pitfall
title: R1轮次红蓝对抗关键教训
slug: r1-redblue-lessons
created: 2026-05-14
component: creative-mall-server
tags: [redblue, security, transaction, enum, state-machine, refund]
severity: critical
related_docs:
  - easysdd/features/2026-05-12-refund-flow
  - easysdd/features/2026-04-22-order-state-machine
status: active
---

# R1轮次红蓝对抗关键教训

## 问题发现摘要

| 严重程度 | 数量 | 关键问题 |
|---------|------|---------|
| Critical | 2 | 库存原子性、状态硬编码 |
| High | 3 | 超时配置、组合支付、退款校验 |

## Critical 问题

### 1. 订单库存更新缺少事务保护

**问题现象**：库存扣减和订单更新不在同一事务中，可能导致超卖。

**根因**：库存更新使用了普通的 `Promise.all` 并行执行，没有使用 `prisma.$transaction` 包裹。

**失败的尝试**：
- 使用 `Promise.all` 并行更新——订单状态更新成功但库存扣减失败时无法回滚
- 分离的两个 `prisma.order.update` 和 `prisma.stock.update`——没有原子性保证

**最终解决方案**：
```typescript
// ✅ 正确 — 使用 prisma.$transaction 包裹所有库存相关操作
const result = await prisma.$transaction(async (tx) => {
  const order = await tx.order.update({
    where: { id: orderId },
    data: { status: OrderStatus.PAID },
  });
  
  await tx.stock.update({
    where: { productId: order.productId },
    data: { stock: { decrement: order.quantity } },
  });
  
  return order;
});
```

**下次如何更早发现**：
1. 代码审查时检查所有涉及库存/金额的操作是否在事务中
2. 为库存更新操作添加集成测试，验证并发情况下的数据一致性
3. 在 `easysdd-checklist.yaml` 中增加"事务检查"必填项

### 2. 状态值硬编码导致状态机失效

**问题现象**：`7` 代表已退款，`5` 代表已取消，代码中出现大量魔数导致状态机逻辑混乱。

**根因**：状态枚举值在代码中直接使用数字字面量，未统一使用枚举常量。

**影响的代码**：
```typescript
// ❌ 错误 — 硬编码数字
if (order.status === 7) { // 已退款
  return '已退款';
}
if (order.status === 5) { // 已取消
  return '取消';
}

// ✅ 正确 — 使用枚举
if (order.status === OrderStatus.REFUNDED) {
  return '已退款';
}
if (order.status === OrderStatus.CANCELLED) {
  return '取消';
}
```

**技术背景**：
- 订单状态枚举定义在 `creative-mall-server/src/constants/order-status.ts`
- 必须确保所有状态判断都使用枚举而非硬编码数字
- 状态转换规则应集中在状态机模块中管理

**下次如何避免**：
1. ESLint 规则禁止使用非枚举的状态比较
2. 在 `diagnose` 阶段主动搜索 `status === \d+` 模式
3. 建立状态值对照表文档

---

## High 问题

### 3. 超时配置硬编码

**问题现象**：订单超时时间、支付超时等配置分散在各处，未统一提取到常量文件。

**解决方案**：将所有超时配置提取到 `src/constants/index.ts`：
```typescript
export const ORDER_TIMEOUT_MINUTES = 30;
export const PAYMENT_TIMEOUT_SECONDS = 900; // 15分钟
export const REFUND_TIMEOUT_DAYS = 7;
```

### 4. 组合支付缺少校验

**问题现象**：组合支付（余额+优惠券+积分）时，扣款顺序和校验逻辑不清晰。

**解决方案**：服务端必须校验各类支付方式的可用额度，不能信任客户端传来的金额。

### 5. 退款金额无服务端校验

**问题现象**：退款金额由客户端指定，服务端直接使用，可能导致负数退款或超额退款。

**解决方案**：
```typescript
// ✅ 正确 — 服务端重新计算退款金额
const refundAmount = order.realAmount; // 服务端基于实际支付金额计算
if (refundAmount <= 0) {
  throw new Error('退款金额必须大于0');
}
if (refundAmount > order.realAmount) {
  throw new Error('退款金额不能超过实际支付金额');
}
```

---

## 坑点汇总

| 坑点 | 位置 | 严重程度 | 修复方式 |
|------|------|---------|---------|
| 库存更新无事务 | orderService.ts | Critical | prisma.$transaction |
| 状态值硬编码 | 多个文件 | Critical | 统一使用枚举 |
| 超时配置分散 | 多个文件 | High | 提取到constants/ |
| 退款无校验 | refundService.ts | High | 服务端参数校验 |
| 组合支付无校验 | paymentService.ts | High | 服务端额度校验 |

---

## 下次红蓝对抗准备清单

1. **事务检查**：所有涉及库存、金额的操作是否在 `prisma.$transaction` 中
2. **枚举检查**：所有状态判断是否使用枚举而非数字
3. **校验检查**：退款、支付等关键操作的服务端参数校验
4. **配置检查**：超时等常量是否统一提取

---

## 原理说明

红蓝对抗的核心是发现"看似正确但实际存在安全/原子性风险"的代码。常见陷阱：
- **原子性陷阱**：以为分离的操作可以接受失败回滚，实际上需要事务保护
- **类型安全陷阱**：TypeScript编译通过不代表业务逻辑正确，枚举vs数字是常见误区
- **信任陷阱**：客户端传来的数据永远不可信，必须服务端重新校验

**记录时间**：2026-05-14  
**记录人**：蓝队修复专家  
**适用版本**：creative-mall-server v1.0.0