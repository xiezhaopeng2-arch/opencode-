---
doc_type: explore
type: question
title: 广西规划馆文创商城前后端API连接情况检查
status: active
tags: [api, connection, frontend-backend, integration, assessment]
created_at: 2026-04-22
confidence: high
---

## 速答

**核心结论**：前后端API连接整体良好，大部分端点匹配，但存在**3个关键问题**需要修复：

1. **优惠券路由未注册**：后端 `routes/index.ts` 第44行注释掉了 `/api/coupons` 路由，导致所有优惠券相关API（9个端点）无法访问
2. **评论图片上传缺失**：前端 `review.ts` 调用 `/api/upload/review-images` 端点，但后端未实现该路由
3. **积分兑换路由框架不兼容**：`pointsExchange.ts` 使用 Express 框架，而项目主框架是 Koa，可能存在集成问题

**整体评估**：
- ✅ **认证机制**：前后端JWT token认证一致，401错误处理完善
- ✅ **响应格式**：前后端响应格式统一 `{ code, message, data }`
- ✅ **核心功能**：用户、商品、订单、购物车、支付等核心API端点匹配良好
- ⚠️ **次要问题**：部分路由中间件命名不一致，但功能正常

**建议优先级**：
1. 立即修复优惠券路由注册问题
2. 实现评论图片上传端点
3. 检查积分兑换路由兼容性

## 关键证据

### 1. 优惠券路由未注册
- **文件**：`creative-mall-server/src/routes/index.ts:44`
- **证据**：`// router.use('/api/coupons', couponRoutes.routes(), couponRoutes.allowedMethods());`
- **影响**：前端调用的9个优惠券API端点全部无法访问
- **前端调用**：`creative-mall/src/api/coupon.ts` 中定义了 `getUserAvailableCoupons`、`validateCoupon` 等函数

### 2. 评论图片上传端点缺失
- **文件**：`creative-mall/src/api/review.ts:148`
- **证据**：`url: \`${import.meta.env.VITE_API_BASE_URL}/api/upload/review-images\``
- **后端检查**：搜索 `creative-mall-server/src/` 目录，未找到 `/api/upload/review-images` 路由定义
- **影响**：用户无法上传评论图片

### 3. 积分兑换路由框架不兼容
- **文件**：`creative-mall-server/src/routointsExchange.ts:1`
- **证据**：`import { Router } from 'express';`（使用 Express）
- **对比**：其他路由文件使用 `import Router from 'koa-router';`（使用 Koa）
- **影响**：可能无法正常集成到 Koa 应用中

### 4. 认证机制一致性
- **前端**：`creative-mall/src/api/request.ts:24-30`
  - 请求拦截器添加 `Authorization: Bearer ${token}`
  - 响应拦截器处理 401 错误（第43-47行）
- **后端**：`creative-mall-server/src/middlewares/auth.ts:11-26`
  - 验证 `Bearer` token
  - 返回 401 状态码和相应消息
- **结论**：认证机制完全匹配

### 5. 响应格式一致性
- **后端**：`creative-mall-server/src/utils/response.ts:3-18`
  - 成功：`{ code: 0, message: 'success', data: ... }`
  - 错误：`{ code: status, message: '...', data: null }`
- **前端**：`creative-mall/src/api/request.ts:12-16`
  - 定义 `Response<T>` 接口：`{ code: number, message: string, data: T }`
  - 响应拦截器检查 `data.code === 0`
- **结论**：响应格式完全匹配

### 6. 核心API端点匹配情况
**用户相关**（6/6 匹配）：
- 前端：`creative-mall/src/api/user.ts`
- 后端：`creative-mall-server/src/routes/user.ts`
- 所有端点匹配

**商品相关**（6/6 匹配）：
- 前端：`creative-mall/src/api/product.ts`
- 后端：`creative-mall-server/src/routes/product.ts`
- 所有端点匹配

**订单相关**（7/7 匹配）：
- 前端：`creative-mall/src/api/order.ts`
- 后端：`creative-mall-server/src/routes/order.ts`
- 所有端点匹配

**购物车相关**（7/7 匹配）：
- 前端：`creative-mall/src/api/cart.ts`
- 后端：`creative-mall-server/src/routes/cart.ts`
- 所有端点匹配

**支付相关**（7/7 匹配）：
- 前端：`creative-mall/src/api/pay.ts`
- 后端：`creative-mall-server/src/routes/pay.ts`
- 所有端点匹配

### 7. 路由中间件命名不一致
- **文件**：`creative-mall-server/src/routes/coupon.ts:24`
- **证据**：使用 `authMiddleware` 而其他路由文件使用 `auth`
- **影响**：功能正常，但代码风格不一致

## 后续建议

1. **立即修复**：
   - 取消注释 `routes/index.ts` 第44行的优惠券路由
   - 实现 `/api/upload/review-images` 端点

2. **代码质量**：
   - 统一中间件命名（`authMiddleware` → `auth`）
   - 检查 `pointsExchange.ts` 的框架兼容性

3. **测试建议**：
   - 优先测试优惠券相关功能
   - 测试评论图片上传功能
   - 验证积分兑换功能是否正常

**探索完成时间**：2026-04-22
**探索置信度**：高（基于代码静态分析，未进行运行时测试）
**探索触发方式**：用户请求检查前后端API连接情况