---
doc_type: trick
type: library
title: Prisma 事务正确用法
slug: prisma-transaction
framework: prisma
created: 2026-05-14
component: creative-mall-server
tags: [prisma, transaction, database, atomicity]
status: active
related_docs:
  - easysdd/compound/2026-05-14-learning-r1-redblue-lessons
  - easysdd/features/2026-04-22-order-state-machine
---

# Prisma 事务正确用法

## 何时使用

以下场景**必须**使用 `prisma.$transaction`：
- 库存扣减 + 订单状态更新（原子性要求高）
- 多表关联的数据插入/更新
- 涉及金额/余额变动的操作
- 需要保证数据一致性的复合操作

## 标准写法

### 交互式事务（推荐）

```typescript
import { Prisma } from '@prisma/client';

const result = await prisma.$transaction(async (tx) => {
  // 所有操作都在同一个事务中
  const order = await tx.order.update({
    where: { id: orderId },
    data: { status: OrderStatus.PAID },
  });
  
  await tx.stock.update({
    where: { productId: order.productId },
    data: { stock: { decrement: order.quantity } },
  });
  
  // 如果这里抛出异常，整个事务回滚
  return order;
}, {
  timeout: 5000, // 事务超时时间（ms）
  isolationLevel: Prisma.TransactionIsolationLevel.Serializable, // 可选：隔离级别
});
```

### 批量事务

```typescript
await prisma.$transaction([
  prisma.order.update({ ... }),
  prisma.orderItem.updateMany({ ... }),
  prisma.stock.update({ ... }),
]);
```

## 为什么有效

1. **原子性**：事务内的所有操作要么全部成功，要么全部回滚
2. **隔离性**：并发事务之间互不影响（取决于隔离级别）
3. **一致性**：事务完成后数据库处于一致的状态

## 不适用场景

- 只读查询（不需要事务）
- 单个简单操作（增加事务开销）
- 可以接受最终一致性的场景

## 已知坑

### 1. 事务内不要创建新的 `prisma` 实例

```typescript
// ❌ 错误
const result = await prisma.$transaction(async (tx) => {
  const newPrisma = new PrismaClient(); // 不要创建新实例
  await newPrisma.order.update(...);
});

// ✅ 正确 — 使用传入的 tx
await prisma.$transaction(async (tx) => {
  await tx.order.update(...); // 使用 tx 而非 prisma
});
```

### 2. 事务超时默认5秒，需要长事务时设置

```typescript
await prisma.$transaction(async (tx) => {
  // 长事务操作...
}, {
  timeout: 30000, // 30秒超时
});
```

### 3. 嵌套事务需要 Serializable 隔离级别

```typescript
await prisma.$transaction(async (tx) => {
  await tx.order.update(...);
  // 嵌套事务
  await tx.$transaction(async (tx2) => {
    // ...
  }, {
    isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
  });
});
```

## 项目内实例

参考 `creative-mall-server/src/services/orderService.ts` 中的退款流程实现。

---

**记录时间**：2026-05-14  
**记录人**：蓝队修复专家  
**适用版本**：Prisma 5.10.0+