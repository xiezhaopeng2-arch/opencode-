---
doc_type: issue-fix
title: 首页商品图片显示不一致（第二次修复）
slug: home-product-image-inconsistent-v2
date: 2026-05-14
severity: medium
status: fixed
tags:
  - ui
  - image
  - product-card
---

# 首页商品图片显示不一致 - 修复记录（第二次）

## 问题描述

商城用户端首页的商品图片大小不一致，部分商品被拉伸很难看。

## 第一次修复（无效）

- **修改**：`aspectFill` → `scaleToFill`
- **问题**：商品图片原始宽高比不同，`scaleToFill` 会强制拉伸导致变形

## 根因分析

- `ProductCard.vue:49` - 容器高度固定为 `340rpx`，但不同商品图片比例不同
- 之前改用 `scaleToFill` 会拉伸变形，不是正确方案

## 第二次修复方案

**选择**：`aspect-ratio: 1 / 1` + `aspectFill`

| 修改 | 原因 |
|------|------|
| `height: 340rpx` → `aspect-ratio: 1 / 1` | 统一宽高比为 1:1，确保所有卡片图片尺寸一致 |
| `scaleToFill` → `aspectFill` | 保持图片填充策略，避免留白 |

**效果**：
- 所有商品图片统一为正方形显示区域
- 不同比例的原图会被裁剪（从中心）以填满正方形
- 图片大小一致，不变形

## 代码修改

**文件**：`creative-mall/src/components/ProductCard.vue`

```diff
   .product-image {
     width: 100%;
-    height: 340rpx;
+    aspect-ratio: 1 / 1;
   }
```

```diff
- <image :src="product.image" mode="scaleToFill" />
+ <image :src="product.image" mode="aspectFill" />
```

## 验证方式

1. 刷新首页，确认所有商品卡片图片大小一致
2. 检查不同宽高比的商品图是否正常显示（裁剪后填充）

## 相关文件

- `creative-mall/src/components/ProductCard.vue` — 商品卡片组件
- `creative-mall/src/pages/index/index.vue` — 首页