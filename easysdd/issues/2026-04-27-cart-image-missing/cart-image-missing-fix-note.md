---
doc_type: issue-fix
date: 2026-04-27
slug: cart-image-missing
title: 购物车商品图片无法显示
status: fixed
severity: medium
component: mall/cart-item
tags: [image, cart, fallback, empty-string]
related_files:
  - creative-mall-server/src/services/cartService.ts
  - creative-mall/src/components/CartItem.vue
---

## 问题描述

购物车页面中商品图片区域显示为红色圆点/空白，无法看到商品照片。

## 根因

### 1. 后端：空字符串未处理
`cartService.ts:35` 解析 `product.images` 时，如果数据库中该字段为空字符串 `""`，`JSON.parse("")` 会抛出异常，catch 后返回空字符串 `''`，导致前端 `item.image` 为空。

### 2. 前端：相对路径未拼接（核心问题）
后端返回的图片 URL 是相对路径（如 `/uploads/products/xxx.jpg`），但购物车 store 直接使用，没有像商品详情页那样拼接 `BASE_URL`。移动端 `<image>` 组件无法加载相对路径，导致图片不显示。

```js
// 商品详情页有处理（detail.vue:188-198）
const baseUrl = import.meta.env.VITE_API_BASE_URL || ''
detailRes.images = detailRes.images.map(img => {
  if (img && !img.startsWith('http') && baseUrl) {
    return `${baseUrl.replace(/\/$/, '')}/${img.replace(/^\//, '')}`
  }
  return img
})

// 购物车 store 缺失此逻辑（cart.ts:50-51）
items.value = data.items  // ❌ 直接使用相对路径
```

## 修复内容

### 修改1：后端 cartService 增加空字符串校验
```js
// 修复后：先检查是否为空/空白字符串
const raw = item.product.images;
if (!raw || raw.trim() === '') return '';
const images = JSON.parse(raw);
return images[0] ?? '';
```

### 修改2：前端 CartItem 组件添加 CSS 占位
```vue
<!-- 模板：无图片时添加 no-image 类 -->
<view class="product-image" :class="{ 'no-image': !item.image }">
  <image v-if="item.image" :src="item.image" mode="aspectFill" />
</view>
```

```scss
// 样式：灰色渐变占位
.product-image {
  background-color: $color-bg-page;
  
  &.no-image {
    background: linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%);
  }
}
```

### 修改3：购物车 store 拼接图片完整 URL
```ts
// cart.ts: fetchCart 方法
const baseUrl = import.meta.env.VITE_API_BASE_URL || ''
items.value = data.items.map(item => ({
  ...item,
  image: item.image && !item.image.startsWith('http') && baseUrl
    ? `${baseUrl.replace(/\/$/, '')}/${item.image.replace(/^\//, '')}`
    : item.image
}))
```

## 关联问题

此问题与 `2026-04-27-product-image-edit`（CMS 编辑页图片问题）同源——都是商品图片数据链路中的处理不完善。建议后续统一检查所有使用 `product.images` 的接口：
- `productService.ts:107,176,286` — 商品列表返回首图
- `orderService.ts:89` — 订单商品图片
- `reviewService.ts:208,263` — 评论商品图片

这些位置有相同的 `JSON.parse` 模式，建议统一增加空字符串防护。

## 验证方式

1. 清空购物车，重新添加商品
2. 进入购物车页面，确认商品图片正常显示
3. 对于没有图片的商品，确认显示灰色渐变占位而非破损图标
