---
doc_type: issue-report
title: 商品详情页点击"加入购物车"按钮无反应，只显示成功提示但实际未添加
severity: high
status: fixed
tags:
  - cart
  - ui
  - user-experience
  - add-to-cart
  - store
created: 2026-04-27
---

# 问题报告：商品详情页点击"加入购物车"按钮无反应

## 问题描述
用户在商品详情页点击"加入购物车"按钮时，只显示"加入购物车成功"的Toast提示，但实际商品并未添加到购物车。购物车数量没有更新，用户无法在购物车页面看到刚添加的商品。

## 复现步骤
1. 打开商品详情页（如文具袋商品）
2. 选择商品规格（如果需要）
3. 点击底部"加入购物车"按钮
4. 观察到显示"加入购物车成功"Toast提示
5. 前往购物车页面查看，发现商品并未添加

## 期望行为
点击"加入购物车"按钮后：
1. 调用购物车API将商品添加到购物车
2. 更新购物车数量显示
3. 显示成功提示
4. 用户可以在购物车页面看到刚添加的商品

## 实际行为
点击按钮后只显示Toast提示，没有调用后端API，商品未实际添加到购物车。

## 技术分析
### 前端代码问题
- **问题文件**：`creative-mall/src/pages/product/detail.vue`
- **问题函数**：`onAddCart`（第251-257行）
- **问题代码**：
  ```typescript
  const onAddCart = () => {
    if (!selectedSkuName.value) {
      showSkuPopup.value = true
      return
    }
    uni.showToast({ title: '加入购物车成功', icon: 'success' })
  }
  ```

### 根本原因
1. **缺少购物车store导入**：文件没有导入 `useCartStore`
2. **缺少API调用**：`onAddCart` 函数只显示Toast，没有调用购物车store的 `addItem` 方法
3. **缺少参数准备**：没有获取商品ID、SKU ID、数量等必要参数

## 影响范围
- 用户无法将商品添加到购物车
- 购物车功能完全失效
- 用户体验差：显示成功但实际失败

## 相关代码
- 商品详情页：`creative-mall/src/pages/product/detail.vue`
- 购物车store：`creative-mall/src/stores/cart.ts`（已有 `addItem` 方法）
- 购物车API：`creative-mall/src/api/cart.ts`

## 优先级
高 - 核心电商功能失效，影响用户购买流程