---
doc_type: feature-design
title: 确认收货后库存变更与库存为0自动下架
version: 1.0
created: 2026-05-15
status: draft
feature_slug: inventory-auto-delist
---

# 确认收货后库存变更与库存为0自动下架

## 需求摘要

用户购买商品并确认收货后，后台商品信息中对应商品的库存/销量应随之改变，并在库存为0时自动下架该商品。

**核心行为**：
1. 用户确认收货后，订单对应商品的 `sales`（已售数量）增加
2. 确认收货后检查商品/SKU库存，若库存为0则自动下架（`status = 0`）
3. 支持多商品订单的批量处理

**明确的"不做什么"**：
- 不修改下单时的库存扣减逻辑（下单时已扣减，此处只处理确认收货后的联动）
- 不修改库存恢复逻辑（取消/超时/退款时恢复，保持现有行为）
- 不处理预售/虚拟商品等特殊类型（后续扩展）

## 设计方案

### 当前状态分析

**`confirmReceive` 现状**（`orderService.ts:417-432`）：
```typescript
async confirmReceive(userId: number, orderId: number) {
  const order = await prisma.order.findFirst({ where: { id: orderId, userId } });
  if (!order) throw new Error('订单不存在');
  
  if (!validateStateTransition(order.status, OrderStatusEvent.RECEIVE)) {
    throw new Error(`当前状态「${STATUS_TEXT[order.status]}」无法确认收货`);
  }

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: { status: OrderStatus.COMPLETED, receiveTime: new Date() }
  });

  return updated;  // ← 只更新订单状态，无商品联动
}
```

**库存扣减现状**：下单时（`orderService.ts:82-138`）已通过事务扣减库存。

**Product 模型关键字段**：
- `stock`: 库存数量
- `sales`: 已售数量（当前未在确认收货时更新）
- `status`: 上架状态（1=上架，0=下架）
- `isDelete`: 软删除标记

**ProductSku 模型关键字段**：
- `stock`: SKU库存
- `status`: SKU状态（1=启用，0=禁用）

### 后端修改

#### 1. 修改 `confirmReceive` 方法

**文件**: `creative-mall-server/src/services/orderService.ts`

在确认收货的事务中增加：
1. 查询订单明细（OrderItem）
2. 遍历每个商品/SKU，增加 `sales` 字段
3. 检查每个商品/SKU的 `stock`，若为0则自动下架

```typescript
async confirmReceive(userId: number, orderId: number) {
  const order = await prisma.order.findFirst({ where: { id: orderId, userId } });
  if (!order) throw new Error('订单不存在');
  
  if (!validateStateTransition(order.status, OrderStatusEvent.RECEIVE)) {
    throw new Error(`当前状态「${STATUS_TEXT[order.status]}」无法确认收货`);
  }

  // 查询订单明细
  const orderItems = await prisma.orderItem.findMany({
    where: { orderId },
    include: { product: true }
  });

  return prisma.$transaction(async (tx) => {
    // 1. 更新订单状态
    const updated = await tx.order.update({
      where: { id: orderId },
      data: { status: OrderStatus.COMPLETED, receiveTime: new Date() }
    });

    // 2. 更新商品销量 + 检查库存自动下架
    for (const item of orderItems) {
      // 2a. 增加商品销量
      await tx.product.update({
        where: { id: item.productId },
        data: { sales: { increment: item.quantity } }
      });

      // 2b. 检查商品库存，为0时自动下架
      const product = await tx.product.findUnique({
        where: { id: item.productId },
        select: { stock: true, status: true }
      });
      if (product && product.stock <= 0 && product.status === 1) {
        await tx.product.update({
          where: { id: item.productId },
          data: { status: 0 }
        });
      }

      // 2c. 如果有SKU，更新SKU销量和状态
      if (item.skuId) {
        const sku = await tx.productSku.findUnique({
          where: { id: item.skuId },
          select: { stock: true, status: true }
        });
        if (sku && sku.stock <= 0 && sku.status === 1) {
          await tx.productSku.update({
            where: { id: item.skuId },
            data: { status: 0 }
          });
        }
      }
    }

    return updated;
  });
}
```

#### 2. 自动超时确认收货同步修改

**文件**: `creative-mall-server/src/services/orderTimeoutService.ts`

如果系统有自动确认收货逻辑（物流签收后N天自动确认），需同步增加销量更新和自动下架检查。

### 前端修改

无需前端修改。此功能为纯后端业务逻辑，前端无感知。

CMS后台商品列表会自动反映 `status` 和 `sales` 的变化。

### 测试设计

#### 单元测试

| 测试用例 | 输入 | 预期结果 |
|---------|------|---------|
| 确认收货-单商品 | 1个商品，stock=5，购买2个 | sales+2，status不变 |
| 确认收货-库存耗尽 | 1个商品，stock=2，购买2个 | sales+2，status变为0 |
| 确认收货-多商品 | 2个商品，A:stock=10,B:stock=1 | A:sales+1,status不变; B:sales+1,status变为0 |
| 确认收货-SKU | 1个SKU，stock=3，购买3个 | SKU status变为0，Product status检查 |
| 确认收货-已下架商品 | 商品status=0 | 不重复下架 |
| 并发确认收货 | 同一订单并发调用 | 事务保护，只执行一次 |

#### 集成测试

- 完整流程：下单 → 支付 → 发货 → 确认收货 → 验证商品销量和状态
- 超时取消后确认收货：订单已取消时确认收货应失败

## 验收标准

### 功能验收
- [ ] 确认收货后，商品 `sales` 字段正确增加
- [ ] 确认收货后，库存为0的商品 `status` 自动变为0（下架）
- [ ] 确认收货后，库存为0的SKU `status` 自动变为0（禁用）
- [ ] 多商品订单中，每个商品独立处理
- [ ] 库存>0的商品不受影响（保持上架）
- [ ] 已下架的商品不会重复处理

### 技术验收
- [ ] 使用事务保证原子性（订单状态 + 销量 + 下架状态）
- [ ] 不破坏现有库存扣减/恢复逻辑
- [ ] TypeScript 类型定义完整
- [ ] 通过 lint 检查
- [ ] 单元测试覆盖率 > 80%

## 推进步骤

### 第一步：修改 confirmReceive 核心逻辑
1. 在 `orderService.ts` 的 `confirmReceive` 方法中增加事务
2. 增加销量更新逻辑
3. 增加库存为0自动下架检查
4. 运行现有测试确保不破坏

### 第二步：处理 SKU 场景
1. 增加SKU销量和状态更新
2. 处理商品有SKU时的联动逻辑

### 第三步：编写单元测试
1. 覆盖上述测试用例表
2. 验证事务原子性

### 第四步：集成验证
1. 手动测试完整订单流程
2. 验证CMS后台商品状态同步

## 风险评估

1. **中风险**：事务中增加数据库操作，可能影响确认收货接口响应时间（增加2-5次DB写入）
2. **低风险**：不影响下单/支付/退款等核心流程，只扩展确认收货的后置处理
3. **兼容性**：现有订单数据无需迁移，新逻辑对新确认收货的订单生效

## 依赖关系

1. 依赖现有订单状态机（`stateMachine/orderStatusEnums.ts`）
2. 依赖现有 Product/ProductSku 数据模型
3. 依赖 Prisma 事务支持
