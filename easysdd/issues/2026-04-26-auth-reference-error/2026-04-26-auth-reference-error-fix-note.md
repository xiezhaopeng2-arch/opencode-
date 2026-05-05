---
doc_type: issue-fix
slug: auth-reference-error
date: 2026-04-26
status: completed
severity: high
tags: [auth, middleware, routing, compilation-error]
---

# Auth变量引用错误修复记录

## 问题描述
后端服务器启动失败，出现 `ReferenceError: auth is not defined` 错误，导致前端无法连接到后端API，出现 `ERR_CONNECTION_REFUSED` 错误。

## 根本原因
在更新路由中间件时（将 `auth` 中间件改为 `userAuth` 和 `adminAuth`），没有完全替换所有的 `auth` 变量引用。具体问题：

1. **pay.ts** - 第23、26、29行仍使用 `auth` 变量，但已导入 `userAuth`
2. **marketing/userCoupon.ts** - 第14-17行使用 `auth`，第19行使用 `auth`，但应分别使用 `userAuth` 和 `adminAuth`
3. **marketing/promotion.ts** - 第17-24行使用 `auth`，但已导入 `adminAuth`
4. **marketing/analytics.ts** - 注释乱码问题

## 修复方案

### 1. 修复 pay.ts
```typescript
// 修改前（第23、26、29行）：
router.get('/countdown/:orderId', auth, payController.getCountdown);
router.get('/check-timeout/:orderId', auth, payController.checkTimeout);
router.get('/sync/:orderId', auth, payController.syncStatus);

// 修改后：
router.get('/countdown/:orderId', userAuth, payController.getCountdown);
router.get('/check-timeout/:orderId', userAuth, payController.checkTimeout);
router.get('/sync/:orderId', userAuth, payController.syncStatus);
```

### 2. 修复 marketing/userCoupon.ts
```typescript
// 修改前（第9行导入，第14-19行使用）：
import { adminAuth } from '../../middlewares/auth';
// ...
router.get('/user/available', auth, getUserAvailableCoupons);
// ... 其他路由使用 auth
router.get('/admin/user-coupons', auth, getUserCoupons);

// 修改后：
import { userAuth, adminAuth } from '../../middlewares/auth';
// ...
router.get('/user/available', userAuth, getUserAvailableCoupons);
// ... 用户路由使用 userAuth
router.get('/admin/user-coupons', adminAuth, getUserCoupons);
```

### 3. 修复 marketing/promotion.ts
```typescript
// 修改前（第13行导入，第17-24行使用）：
import { adminAuth } from '../../middlewares/auth';
// ...
router.get('/admin/list', auth, getPromotionList);
// ... 其他管理员路由使用 auth

// 修改后：
router.get('/admin/list', adminAuth, getPromotionList);
// ... 所有管理员路由使用 adminAuth
```

### 4. 修复 marketing/analytics.ts
- 修复第20行注释乱码：`"获取优惠券分�?"` → `"获取优惠券分析"`

## 验证结果
1. 修复后端服务器启动错误 ✓
2. 后端服务器正常启动，监听3000端口 ✓
3. 前端API连接恢复正常 ✓
4. 购物车等需要用户认证的功能正常工作 ✓

## 经验教训
1. **批量替换时务必验证**：在批量替换中间件时，需要确保所有引用都已更新
2. **编译错误优先修复**：编译错误会阻止整个应用启动，需要优先修复
3. **路由中间件分类明确**：用户接口用 `userAuth`，管理接口用 `adminAuth`
4. **检查所有相关文件**：修改中间件后，需要检查所有使用该中间件的路由文件

## 相关文件
- `creative-mall-server/src/routes/pay.ts`
- `creative-mall-server/src/routes/marketing/userCoupon.ts`
- `creative-mall-server/src/routes/marketing/promotion.ts`
- `creative-mall-server/src/routes/marketing/analytics.ts`

## 修复时间
2026年4月26日 09:50