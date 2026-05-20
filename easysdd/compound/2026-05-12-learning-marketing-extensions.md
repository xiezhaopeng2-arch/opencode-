---
doc_type: learning
track: knowledge
title: 营销扩展模块实现经验
source: easysdd/features/2026-05-12-marketing-extensions/
tags: [marketing, distribution, group-buy, flash-sale, prisma]
created: 2026-05-12
---

# 营销扩展模块实现经验

## 发现

### DB Schema 前置完成

本次实现发现 Prisma schema 已包含 DistributionMerchant/DistributionProduct/DistributionOrder/GroupBuyActivity/GroupBuyOrder/FlashSaleActivity 模型。DB 变更已在前期完成，实现阶段无需额外 migration。

**价值**：Feature 的 DB 设计和 DB 实现分离是好的实践——design 文档定义结构，schema 提前落盘，服务层直接引用生成的 Prisma Client。

### CMS 统一响应拦截器与 TS 类型错位

项目 `request.ts` 的响应拦截器自动 unwrap `data.data` 返回业务数据，但 API 模块的函数签名为 `request.get<PaginatedResponse<T>>()`，TS 认为返回值仍是 `AxiosResponse`。现有所有 CMS 页面（banner/coupon等）都有相同 TS 错误。

**建议**：统一修复应改动 `request.ts` 泛型签名而非逐页面修复。可作为独立技术债务。

### Prisma 原子操作防超卖模式

```ts
await prisma.flashSaleActivity.updateMany({
  where: { id: activityId, stock: { gte: quantity } },
  data: { stock: { decrement: quantity } },
});
```

`updateMany` + `where.stock >= quantity` 确保原子性。`result.count === 0` 时判定库存不足。此模式适用于所有竞争性资源扣减。

### 命名冲突处理

两个 API 模块导出同名 `PaginatedResponse` 接口导致 `export *` 冲突。解决：将其中一个设为非导出（模块内部使用）。更佳做法是提取到共享 types 文件。
