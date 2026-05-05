---
doc_type: issue-report
title: 待支付页面（订单详情）商品图片无法显示
severity: medium
status: pending
tags:
  - image
  - order-detail
  - relative-path
  - base-url
  - frontend
created: 2026-04-27
---

# 问题报告：待支付页面商品图片无法显示

## 问题描述
在订单详情页（待支付状态）中，商品图片区域显示为灰色方块，无法显示商品图片。用户提供的截图显示，订单号为 `ORD20260427084059V8BH78` 的订单中，两个商品“保温杯”和“运河保温杯”的图片均无法显示。

## 复现步骤
1. 创建一个待支付订单（或查看已有待支付订单）
2. 进入订单详情页（`/pages/order/detail?id=xxx`）
3. 观察商品图片区域

## 期望行为
商品图片应正常显示，显示商品的实际图片。

## 实际行为
商品图片区域显示为灰色方块，无图片显示。控制台可能无报错信息。

## 技术分析
### 前端代码问题
- **问题文件**：`creative-mall/src/pages/order/detail.vue`
- **问题代码**：第26行
  ```vue
  <image class="goods-image" :src="item.image" mode="aspectFill" />
  ```
- **问题分析**：`item.image` 直接使用后端返回的相对路径（如 `/uploads/products/xxx.jpg`），但uni-app的 `<image>` 组件在移动端无法加载相对路径。需要拼接基础URL（`VITE_API_BASE_URL`）。

### 对比其他页面实现
其他页面（如商品详情页、购物车页面）已正确处理图片URL拼接：
1. **商品详情页** (`creative-mall/src/pages/product/detail.vue:188-198`)
   ```typescript
   const baseUrl = import.meta.env.VITE_API_BASE_URL || ''
   detailRes.images = detailRes.images.map(img => {
     if (img && !img.startsWith('http') && baseUrl) {
       return `${baseUrl.replace(/\/$/, '')}/${img.replace(/^\//, '')}`
     }
     return img
   })
   ```

2. **购物车store** (`creative-mall/src/stores/cart.ts:52-59`)
   ```typescript
   const baseUrl = import.meta.env.VITE_API_BASE_URL || ''
   items.value = data.items.map(item => ({
     ...item,
     image: item.image && !item.image.startsWith('http') && baseUrl
       ? `${baseUrl.replace(/\/$/, '')}/${item.image.replace(/^\//, '')}`
       : item.image
   }))
   ```

### 后端数据情况
后端订单服务 (`creative-mall-server/src/services/orderService.ts:292`) 返回的 `image` 字段为相对路径。这是正确的，因为前端应该负责拼接基础URL。

## 影响范围
- 所有订单详情页的商品图片都无法显示（包括待支付、待发货、待收货等状态）
- 用户无法直观查看订单中的商品图片，影响用户体验

## 根本原因
**前端缺少URL拼接逻辑**：`order/detail.vue` 中的 `fetchOrderDetail` 方法直接使用后端返回的 `item.image`，没有像其他页面那样拼接 `VITE_API_BASE_URL`。

## 初步修复方案
在 `order/detail.vue` 的 `fetchOrderDetail` 方法中，对返回的订单数据进行图片URL处理：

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

## 优先级
中 - 影响用户体验，但核心订单功能（支付、取消等）不受影响。

## 相关代码
- 前端页面：`creative-mall/src/pages/order/detail.vue`
- 后端服务：`creative-mall-server/src/services/orderService.ts`
- 相关修复：`2026-04-27-cart-image-missing`（购物车图片缺失问题，同源问题）

## 验证条件
1. 进入订单详情页，商品图片正常显示
2. 对于没有图片的商品，显示占位图或灰色背景（而非破损图标）
3. 检查图片URL是否包含完整的 `VITE_API_BASE_URL` 前缀