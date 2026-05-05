---
doc_type: issue-fix
date: 2026-04-28
slug: order-detail-image-404
title: 订单详情页图片加载 404 错误
status: fixed
severity: medium
component: mall/order-detail
tags: [image, order-detail, 404, static-file, proxy, frontend]
related_files:
  - creative-mall/src/pages/order/detail.vue
  - creative-mall/vite.config.ts
  - creative-mall-server/src/app.ts
---

## 问题描述

订单详情页加载商品图片时出现 404 错误，控制台报错：
```
product_1777263438852.png:1 Failed to load resource: the server responded with a status of 404 (Not Found)
```

图片文件实际存在于后端服务器的 `uploads/products/` 目录下，但前端无法访问。

## 根因

### 1. Vite 开发服务器缺少代理配置（核心问题）

前端 uni-app H5 开发模式运行在 `http://localhost:8080`，后端运行在 `http://localhost:3000`。`vite.config.ts` 中没有配置代理，导致：
- 前端请求 `/uploads/products/xxx.png` 时，会向 `localhost:8080` 请求
- 但静态文件只在后端 `localhost:3000` 上提供
- 结果：404 Not Found

### 2. 前端 URL 拼接逻辑条件过严

`detail.vue` 中的图片 URL 拼接逻辑：
```typescript
// 修复前：只在 baseUrl 是完整 HTTP URL 时才拼接
if (data && data.items && baseUrl.startsWith('http')) {
```

这个条件在开发环境下可能不满足（取决于环境变量配置），导致相对路径没有被正确拼接成完整的后端 URL。

## 修复内容

### 修改 1：添加 Vite 代理配置

在 `creative-mall/vite.config.ts` 中添加代理配置：

```typescript
server: {
  port: 8080,
  proxy: {
    '/uploads': {
      target: 'http://localhost:3000',
      changeOrigin: true,
    },
    '/api': {
      target: 'http://localhost:3000',
      changeOrigin: true,
    }
  }
},
```

**作用**：
- 前端请求 `/uploads/*` 时自动代理到后端 `http://localhost:3000/uploads/*`
- 前端请求 `/api/*` 时自动代理到后端 `http://localhost:3000/api/*`
- 解决开发环境跨域问题

### 修改 2：优化前端图片 URL 拼接逻辑

在 `creative-mall/src/pages/order/detail.vue` 中修改：

```typescript
// 修复前：条件过严
if (data && data.items && baseUrl.startsWith('http')) {

// 修复后：只要有 baseUrl 就拼接
if (data && data.items) {
  data.items = data.items.map(item => ({
    ...item,
    image: item.image && !item.image.startsWith('http') && baseUrl
      ? `${baseUrl.replace(/\/$/, '')}/${item.image.replace(/^\//, '')}`
      : item.image
  }))
}
```

**作用**：
- 移除了 `baseUrl.startsWith('http')` 的限制
- 确保在开发环境（`VITE_API_BASE_URL=http://localhost:3000`）下也能正确拼接
- 图片 URL 变为完整路径：`http://localhost:3000/uploads/products/xxx.png`

## 验证方式

1. **重启前端开发服务器**（必须，因为修改了 vite.config.ts）：
   ```bash
   cd creative-mall
   npm run dev:h5
   ```

2. **检查后端服务是否运行**：
   ```bash
   cd creative-mall-server
   npm run dev
   ```

3. **访问订单详情页**：
   - 进入任意订单详情页面
   - 检查商品图片是否正常显示
   - 打开浏览器开发者工具 → Network 面板
   - 确认图片请求 URL 为 `http://localhost:3000/uploads/products/product_xxx.png`
   - 确认响应状态码为 200

4. **直接访问图片 URL 测试**：
   - 浏览器访问：`http://localhost:3000/uploads/products/product_1777263438852.png`
   - 应该能看到图片

## 关联问题

- `2026-04-27-order-detail-image-missing` — 昨天修复的订单详情图片缺失问题（相对路径未拼接）
- `2026-04-27-cart-image-missing` — 购物车图片缺失问题（同源问题）

本次修复是上述问题的延续，解决了开发环境下的代理配置问题。

## 注意事项

1. **生产环境不需要代理**：生产环境中前端和后端通常部署在同一域名下，或使用 CDN，不需要代理配置
2. **后端静态文件服务**：确保 `creative-mall-server/src/app.ts` 中的 `serve(process.cwd())` 配置正确
3. **uploads 目录权限**：确保后端进程有读写 `uploads/` 目录的权限
