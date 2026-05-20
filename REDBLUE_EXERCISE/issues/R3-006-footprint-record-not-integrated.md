# R3-006 商品足迹浏览记录功能未集成到详情页

## 问题描述
后端服务 `footprintService` 有 `recordView` 方法用于记录用户浏览商品，但商品详情页 `detail.vue` 没有调用该方法。导致用户的商品浏览历史无法被记录。

## 复现步骤
1. 登录用户
2. 浏览某商品详情页
3. 进入"我的" -> "足迹"页面
4. 查看是否有刚才浏览的商品记录

## 证据
**后端服务已实现**:
- `creative-mall-server/src/services/footprintService.ts`
- 第104-114行: `recordView` 方法

```typescript
async recordView(userId: number, productId: number, data?: Prisma.InputJsonValue) {
  await prisma.userBehaviorLog.create({
    data: {
      userId,
      action: 'view_product',
      targetType: 'product',
      targetId: productId,
      data: data || {},
    },
  });
}
```

**前端详情页未调用**:
- `creative-mall/src/pages/product/detail.vue`
- `loadData` 函数没有调用任何足迹记录API

## 问题级别
Low

## 建议分配
Agent-Blue-3（3天修复）

## 修复建议
1. 在商品详情页的 `loadData` 函数中，当用户已登录时调用足迹记录API
2. 可以使用 `onMounted` 或 `onShow` 生命周期钩子
3. 确保浏览记录只在用户已登录时记录
