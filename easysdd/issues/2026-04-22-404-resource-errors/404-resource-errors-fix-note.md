---
doc_type: issue-fix
date: 2026-04-22
slug: 404-resource-errors
status: fixed
severity: high
tags: [404, static-resources, frontend, fixed]
---

# 404 资源加载失败 - 修复记录

## 问题摘要

多个页面引用的静态资源文件不存在，导致浏览器控制台报 404 错误。

## 修复内容

### 1. creative-mall (小程序前端)

**创建缺失的静态资源文件：**

| 文件路径 | 说明 | 状态 |
|---------|------|------|
| `src/static/default-avatar.png` | 默认用户头像 SVG | ✅ 已创建 |
| `src/static/empty-cart.png` | 购物车空状态图 SVG | ✅ 已创建 |
| `src/static/empty-order.png` | 订单空状态图 SVG | ✅ 已创建 |
| `src/static/empty-address.png` | 地址空状态图 SVG | ✅ 已创建 |

**引用这些文件的页面：**
- `pages/user/index.vue` - 用户中心头像
- `pages/user/profile-edit.vue` - 编辑资料头像
- `pages/cart/index.vue` - 购物车空状态
- `pages/order/list.vue` - 订单列表空状态
- `pages/user/address.vue` - 地址管理空状态

### 2. creative-mall-cms (管理后台)

**修复 API 导入路径错误：**

| 文件 | 错误导入 | 正确导入 | 状态 |
|-----|---------|---------|------|
| `views/review/list.vue` | `@/api/review` | `@/api` | ✅ 已修复 |

**补充 API 模块导出：**
- `api/index.ts` 添加 `export * from './modules/statistics'` | ✅ 已添加

**检查结果：**
- `/vite.svg` 文件存在于 `public/` 目录
- 路由配置完整，包含 404 错误页面
- 无其他静态资源 404 问题

### 3. creative-mall-server (后端)

**检查结果：**
- `uploads/` 目录由 koa-static 中间件提供静态文件服务
- 目录为空是正常的（等待用户上传文件）
- 无 404 问题

## 验证方式

1. 重新启动小程序开发服务器
2. 打开浏览器开发者工具
3. 访问以下页面验证无 404 错误：
   - 用户中心页面
   - 购物车页面
   - 订单列表页面
   - 地址管理页面
4. 检查 Console 和 Network 面板无 404 报错

## 其他模块检查结果

### creative-mall-cms (管理后台)
- ✅ `/vite.svg` 文件存在于 `public/` 目录
- ✅ 路由配置完整，包含 404 错误页面
- ✅ 无静态资源 404 问题

### creative-mall-server (后端)
- ✅ `koa-static` 中间件正确配置 `uploads/` 目录
- ✅ 所有 API 路由已注册（25 个路由文件）
- ✅ 健康检查端点 `/api/health` 可用

## 注意事项

- 创建的资源为 SVG 格式的占位图
- 后续可替换为设计师提供的正式 PNG 图片
- 文件名和路径保持与原代码引用一致
