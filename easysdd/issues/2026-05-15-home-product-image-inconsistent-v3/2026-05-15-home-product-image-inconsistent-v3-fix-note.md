---
doc_type: issue-fix
title: 首页商品图片大小不一致（第三次修复）
slug: home-product-image-inconsistent-v3
date: 2026-05-15
severity: medium
status: fixed
tags:
  - ui
  - image
  - product-card
  - grid-layout
---

# 首页商品图片显示不一致 - 修复记录（第三次）

## 问题描述

商城用户端首页的商品图片大小不一致，部分商品卡片宽度不同导致图片显示大小不一。

## 前两次修复回顾

- **第一次修复**：`aspectFill` → `scaleToFill`（无效，图片变形）
- **第二次修复**：使用 `aspect-ratio: 1 / 1` + `aspectFill`（部分有效，但卡片宽度仍不一致）

## 根因分析

1. **首页网格布局问题**：`index.vue:276-280` - `.product-grid` 使用 `flex-wrap: wrap` 和 `justify-content: space-between`，但没有给子元素设置固定宽度
2. **ProductCard 组件**：虽然图片容器有 `aspect-ratio: 1 / 1`，但父容器 `.product-card` 没有固定宽度，导致每个卡片根据内容自适应宽度

## 修复方案

### 1. 首页网格布局修复

**文件**：`creative-mall/src/pages/index/index.vue`

```diff
 .product-grid {
   display: flex;
   flex-wrap: wrap;
   justify-content: space-between;
+  padding: 0 $spacing-sm;
+
+  :deep(.product-card) {
+    width: calc(50% - $spacing-sm);
+    margin-bottom: $spacing-md;
+  }
 }
```

### 2. ProductCard 图片容器优化

**文件**：`creative-mall/src/components/ProductCard.vue`

```diff
   .product-image {
     width: 100%;
     aspect-ratio: 1 / 1;
+    overflow: hidden;
     
     image {
       width: 100%;
       height: 100%;
     }
   }
```

## 效果

- 所有商品卡片统一为两列布局，每列宽度为 `calc(50% - $spacing-sm)`
- 所有商品图片统一为正方形显示区域（`aspect-ratio: 1 / 1`）
- 图片使用 `aspectFill` 模式填充，保持比例不变形
- `overflow: hidden` 确保裁剪后的图片不会溢出容器

## 验证方式

1. 刷新首页，确认所有商品卡片宽度一致（两列布局）
2. 确认所有商品图片大小一致（正方形）
3. 检查不同宽高比的商品图是否正常显示（裁剪后填充，不变形）

## 相关文件

- `creative-mall/src/pages/index/index.vue` — 首页
- `creative-mall/src/components/ProductCard.vue` — 商品卡片组件
