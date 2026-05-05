---
doc_type: issue-fix
date: 2026-04-27
slug: order-detail-image-missing
title: 待支付页面（订单详情）商品图片无法显示
status: fixed
severity: medium
component: mall/order-detail
tags: [image, order-detail, relative-path, base-url, frontend]
related_files:
  - creative-mall/src/pages/order/detail.vue
  - creative-mall/src/pages/order/list.vue
---

## 问题描述

订单详情页（待支付状态）中，商品图片区域显示为灰色方块，无法显示商品图片。用户截图显示，订单号 `ORD20260427084059V8BH78` 中两个商品“保温杯”和“运河保温杯”的图片均无法显示。

## 根因

### 前端：相对路径未拼接（核心问题）
后端返回的图片 URL 是相对路径（如 `/uploads/products/xxx.jpg`），但订单详情页直接使用，没有像商品详情页、购物车页面那样拼接 `BASE_URL`。移动端 `<image>` 组件无法加载相对路径，导致图片不显示。

```vue
<!-- 修复前：直接使用相对路径 -->
<image class="goods-image" :src="item.image" mode="aspectFill" />

<!-- 商品详情页有处理（detail.vue:188-198） -->
const baseUrl = import.meta.env.VITE_API_BASE_URL || ''
detailRes.images = detailRes.images.map(img => {
  if (img && !img.startsWith('http') && baseUrl) {
    return `${baseUrl.replace(/\/$/, '')}/${img.replace(/^\//, '')}`
  }
  return img
})

<!-- 购物车 store 也有处理（cart.ts:52-59） -->
items.value = data.items.map(item => ({
  ...item,
  image: item.image && !item.image.startsWith('http') && baseUrl
    ? `${baseUrl.replace(/\/$/, '')}/${item.image.replace(/^\//, '')}`
    : item.image
}))
```

## 修复内容

### 修改1：订单详情页添加图片URL拼接逻辑
在 `detail.vue` 的 `fetchOrderDetail` 方法中，获取订单数据后对图片URL进行拼接：

```typescript
// 获取订单详情
const fetchOrderDetail = async () => {
  try {
    loading.value = true
    // ... 获取订单ID代码 ...
    
    const data = await getOrderDetail(parseInt(orderId))
    
    // 处理图片URL，拼接基础URL
    const baseUrl = import.meta.env.VITE_API_BASE_URL || ''
    if (data && data.items) {
      data.items = data.items.map(item => ({
        ...item,
        image: item.image && !item.image.startsWith('http') && baseUrl
          ? `${baseUrl.replace(/\/$/, '')}/${item.image.replace(/^\//, '')}`
          : item.image
      }))
    }
    
    order.value = data
  } catch (error) {
    console.error('获取订单详情失败:', error)
  } finally {
    loading.value = false
  }
}
```

### 修改2：添加无图片占位样式
在模板中为图片元素添加条件类，当无图片时显示灰色渐变背景：

```vue
<!-- 修复后：添加 no-image 类 -->
<image class="goods-image" :class="{ 'no-image': !item.image }" :src="item.image" mode="aspectFill" />
```

```scss
// 样式：灰色渐变占位
.goods-image {
  width: 160rpx;
  height: 160rpx;
  border-radius: 8rpx;
  margin-right: 20rpx;
  
  &.no-image {
    background: linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%);
  }
}
```

## 修复内容（续）

### 修改3：订单列表页图片URL拼接逻辑
在 `list.vue` 的 `loadOrders` 方法中，获取订单列表后对图片URL进行拼接：

```typescript
const loadOrders = async (reset = false) => {
  // ... 其他代码 ...
  try {
    const res = await getOrders({
      status: currentStatus.value ? parseInt(currentStatus.value) : undefined,
      page: reset ? 1 : page.value,
      pageSize: pageSize.value
    })
    
    // 处理图片URL，拼接基础URL
    const baseUrl = import.meta.env.VITE_API_BASE_URL || ''
    if (res.list && res.list.length > 0) {
      res.list = res.list.map(order => ({
        ...order,
        items: order.items.map(item => ({
          ...item,
          image: item.image && !item.image.startsWith('http') && baseUrl
            ? `${baseUrl.replace(/\/$/, '')}/${item.image.replace(/^\//, '')}`
            : item.image
        }))
      }))
    }
    
    if (reset) {
      orders.value = res.list
      page.value = 1
    } else {
      orders.value.push(...res.list)
    }
    // ... 其他代码 ...
  }
}
```

### 修改4：订单列表页添加无图片占位样式
在模板中为图片元素添加条件类，并添加无图片时的CSS占位：

```vue
<image class="goods-image" :class="{ 'no-image': !item.image }" :src="item.image" mode="aspectFill" />
```

```scss
.goods-image {
  width: 160rpx;
  height: 160rpx;
  border-radius: $radius-sm;
  background: $color-bg-page;
  
  &.no-image {
    background: linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%);
  }
}
```

## 关联问题

此问题与 `2026-04-27-cart-image-missing`（购物车商品图片无法显示）同源——都是商品图片数据链路中的前端URL拼接缺失。建议后续统一检查所有使用 `product.images` 的接口和前端页面：

### 已检查的页面（已有正确处理）
- ✅ 商品详情页 (`creative-mall/src/pages/product/detail.vue:188-198`) — 已有完整URL拼接逻辑
- ✅ 首页商品列表 (`creative-mall/src/pages/index/index.vue:89-96`) — 已有完整URL拼接逻辑
- ✅ 分类页商品列表 (`creative-mall/src/pages/category/index.vue:88-95`) — 已有完整URL拼接逻辑
- ✅ 购物车store (`creative-mall/src/stores/cart.ts:52-59`) — 已有完整URL拼接逻辑
- ✅ 订单详情页 (`creative-mall/src/pages/order/detail.vue`) — 已修复（本次）
- ✅ 订单列表页 (`creative-mall/src/pages/order/list.vue`) — 已修复（本次）

### 需要检查的其他页面
- 订单确认页 (`creative-mall/src/pages/order/confirm.vue`) — 可能存在相同问题

## 验证方式

1. 创建或查看待支付订单
2. 进入订单详情页，确认商品图片正常显示
3. 进入订单列表页，确认商品图片正常显示
4. 对于没有图片的商品，确认显示灰色渐变占位而非破损图标
5. 检查控制台网络请求，确认图片URL包含完整的 `VITE_API_BASE_URL` 前缀
6. 测试不同状态的订单（待支付、待发货、待收货等），确保所有订单相关页面图片显示正常