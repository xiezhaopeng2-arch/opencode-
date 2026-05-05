---
doc_type: issue-analysis
date: 2026-04-22
slug: 404-resource-errors
status: open
severity: high
tags: [404, static-resources, frontend, missing-files]
---

# 404 资源加载失败 - 根因分析

## 问题定位

通过检查项目静态资源目录和代码引用，发现多个页面引用了**不存在的静态资源文件**。

## 根因分析

### 1. creative-mall (小程序前端)

**缺失资源清单：**

| 引用路径 | 引用文件 | 状态 |
|---------|---------|------|
| `/static/default-avatar.png` | pages/user/index.vue:6, pages/user/profile-edit.vue:6 | **缺失** |
| `/static/empty-cart.png` | pages/cart/index.vue:18 | **缺失** |
| `/static/empty-order.png` | pages/order/list.vue:79 | **缺失** |
| `/static/empty-address.png` | pages/user/address.vue:36 | **缺失** |

**现有资源：**
- `static/tabbar/` 目录下的 8 个 tabBar 图标文件**全部存在**

### 2. creative-mall-cms (管理后台)

**资源状态：**
- `/vite.svg` 文件存在于 `public/` 目录
- 引用该文件的两个页面：login/index.vue 和 layouts/DefaultLayout.vue
- **暂无 404 问题**

### 3. creative-mall-server (后端)

需要检查静态文件服务配置和上传目录。

## 影响分析

1. **用户中心页面**：默认头像无法显示
2. **购物车页面**：空状态图标无法显示
3. **订单列表页面**：空状态图标无法显示
4. **地址管理页面**：空状态图标无法显示

## 修复方案

### 方案 A：创建缺失的静态资源文件（推荐）

在 `creative-mall/src/static/` 目录下创建以下文件：
- `default-avatar.png` - 默认用户头像
- `empty-cart.png` - 购物车空状态图
- `empty-order.png` - 订单空状态图
- `empty-address.png` - 地址空状态图

### 方案 B：修改代码使用占位符或图标组件

将图片引用改为使用 uView-plus 的图标组件或 CSS 占位符。

## 建议

采用**方案 A**，因为：
1. 保持现有代码结构不变
2. 空状态图片是标准 UI 元素
3. 后续其他页面也可能需要这些资源
