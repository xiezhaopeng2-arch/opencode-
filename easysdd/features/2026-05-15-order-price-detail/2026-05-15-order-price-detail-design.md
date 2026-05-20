---
doc_type: feature-design
title: 订单列表金额详情展示
version: 1.0
created: 2026-05-15
status: draft
---

# 订单列表金额详情展示设计方案

## 需求摘要
在"我的订单"列表页，用户只能看到订单的合计金额（实付金额），无法查看金额构成明细。用户需要查看每个订单的金额详情，包括：
- 商品总价（原价）
- 运费
- 优惠金额
- 实付金额

核心行为：
1. 在订单列表项中展示金额详情入口
2. 点击后展开显示金额明细（商品总价、运费、优惠、实付）
3. 优惠金额为 0 时不显示优惠行

明确的"不做什么"：
- 不修改订单详情页（已有完整金额明细）
- 不修改后端订单创建逻辑
- 不添加新的金额字段（复用现有字段）

## 设计方案

### 后端 API 修改
修改 `getOrders` 方法返回数据，增加 `freightAmount` 和 `discountAmount` 字段：

**文件**: `creative-mall-server/src/services/orderService.ts`

当前返回结构（第 257-278 行）：
```typescript
return {
  list: list.map(o => ({
    id: o.id,
    orderNo: o.orderNo,
    status: o.status,
    statusText: STATUS_TEXT[o.status] || '未知',
    totalAmount: String(o.totalAmount),
    payAmount: String(o.payAmount),  // 只有这两个金额字段
    items: o.items,
    itemCount: o.items.reduce((sum: number, i) => sum + i.quantity, 0),
    createdAt: o.createdAt.toISOString(),
    expireTime: ...
  })),
  ...
}
```

修改后增加：
```typescript
freightAmount: String(o.freightAmount),
discountAmount: String(o.discountAmount),
```

### 前端界面设计
**文件**: `creative-mall/src/pages/order/list.vue`

#### 1. 数据结构更新
在订单类型定义中增加金额字段：
```typescript
interface Order {
  // ... 现有字段
  totalAmount: string      // 商品总价
  freightAmount: string    // 运费
  discountAmount: string   // 优惠金额
  payAmount: string        // 实付金额
}
```

#### 2. UI 交互设计
在订单卡片底部（合计金额行）添加可展开的金额详情：

**默认状态**（当前样式保持不变）：
```
合计: ¥88                    [取消] [支付]
```

**展开状态**：
```
合计: ¥88                    [取消] [支付]
  商品总价: ¥78
  运费:     ¥10
  优惠:     -¥0
  ─────────────
  实付:     ¥88
```

#### 3. 实现方式
- 为每个订单添加 `priceExpanded` 状态（boolean）
- 点击合计金额行切换展开/收起
- 使用 `v-if` 控制金额详情区域显示
- 优惠金额为 0 时隐藏优惠行

### 样式设计
金额详情区域样式：
- 背景色：与订单卡片底部一致
- 内边距：上下 10rpx，左右 30rpx
- 字体大小：24rpx
- 颜色：次要文字色
- 实付行：加粗，主色调
- 分隔线：1rpx 虚线

## 验收标准

### 功能验收
- [ ] 订单列表显示商品总价、运费、优惠金额、实付金额
- [ ] 点击合计金额行可展开/收起金额详情
- [ ] 优惠金额为 0 时不显示优惠行
- [ ] 金额计算正确（商品总价 + 运费 - 优惠 = 实付）
- [ ] 展开/收起状态独立，互不影响

### 技术验收
- [ ] 后端 API 返回完整的金额字段
- [ ] 前端 TypeScript 类型定义完整
- [ ] 遵循项目编码规范
- [ ] 样式与设计 tokens 一致

## 推进步骤

### 第一步：后端 API 修改
1. 修改 `orderService.ts` 的 `getOrders` 方法
2. 增加 `freightAmount` 和 `discountAmount` 字段返回
3. 验证 API 返回数据正确

### 第二步：前端数据结构更新
1. 更新订单类型定义
2. 添加 `priceExpanded` 状态管理
3. 验证数据绑定正确

### 第三步：前端 UI 实现
1. 添加金额详情区域模板
2. 实现展开/收起交互
3. 添加样式
4. 验证交互正确

### 第四步：测试验证
1. 测试不同金额场景（有优惠/无优惠/免运费）
2. 测试展开/收起交互
3. 验证金额显示正确

## 风险评估
1. 低风险：仅增加字段返回和 UI 展示，不涉及业务逻辑变更
2. 兼容性：现有订单数据已包含这些字段，无需数据迁移

## 依赖关系
1. 依赖现有订单数据模型（已包含所需字段）
2. 依赖现有订单列表 API
