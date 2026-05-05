---
doc_type: issue-fix
title: 修复支付页面订单详情获取失败问题
date: 2026-04-27
author: AI助手
status: in-progress
issue_id: 2026-04-27-payment-order-detail-failure
tags: [fix, api, payment, order-detail, network]
related_files: [creative-mall/src/api/order.ts, creative-mall/src/pages/order/payment.vue]
---

# 修复方案：支付页面订单详情获取失败

## 修复状态
⏳ **进行中** - 已完成代码修复，需要用户验证环境

## 已完成的修复

### 1. 修复 URL 构建问题
**文件**：`creative-mall/src/api/order.ts`
**修复**：在 `getDetail` 函数中添加 `BASE_URL`
**之前**：
```javascript
const url = `/api/orders/${id}`
```
**之后**：
```javascript
const url = `${BASE_URL}/api/orders/${id}`
```

### 2. 移除未使用的 Vuex 导入
**文件**：`creative-mall/src/pages/order/payment.vue`
**修复**：移除 `import { useStore } from 'vuex'` 和 `const store = useStore()`

## 待用户执行的验证步骤

### 步骤1：启动后端服务
```bash
cd creative-mall-server
npm run dev
```
**验证**：访问 `http://localhost:3000/api/health` 应返回健康状态

### 步骤2：确保用户已登录
1. 访问登录页面：`/pages/user/login`
2. 使用测试账号登录
3. 登录成功后，token 应自动存储在本地

### 步骤3：验证订单存在
1. 确保数据库中有测试订单
2. 获取有效的订单 ID（从订单列表或数据库）

### 步骤4：测试支付页面
1. 访问支付页面：`/pages/order/payment?orderId=有效订单ID`
2. 检查浏览器控制台和网络请求

## 手动测试 API

### 测试1：健康检查
```bash
curl http://localhost:3000/api/health
```
**期望**：返回 `{"status":"ok"}` 或类似成功响应

### 测试2：获取订单详情（需要 token）
```bash
# 首先获取 token（登录后）
TOKEN="你的token"

# 测试 API
curl -X GET "http://localhost:3000/api/orders/1" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json"
```
**期望**：返回订单详情，格式为：
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "id": 1,
    "orderNo": "...",
    "status": 2,
    ...
  }
}
```

## 常见问题及解决方案

### 问题1：后端服务未运行
**症状**：网络请求失败，状态码为 0 或网络错误
**解决**：启动后端服务并确保端口 3000 可访问

### 问题2：认证失败（401 错误）
**症状**：网络请求返回 401 状态码
**解决**：
1. 确保用户已登录
2. 检查 token 是否过期
3. 检查 `userAuth` 中间件是否正确验证 token

### 问题3：订单不存在（404 错误）
**症状**：返回 `{"code": 404, "message": "订单不存在", "data": null}`
**解决**：
1. 检查订单 ID 是否有效
2. 确保订单属于当前用户
3. 检查数据库中的订单记录

### 问题4：跨域问题
**症状**：浏览器控制台显示 CORS 错误
**解决**：
1. 检查后端 CORS 配置
2. 确保前端开发服务器配置了正确的代理

### 问题5：BASE_URL 未正确加载
**症状**：请求发送到错误的 URL
**解决**：
1. 检查 `.env.development` 文件中的 `VITE_API_BASE_URL`
2. 确保环境变量在构建时正确加载
3. 重启前端开发服务器

## 调试技巧

### 1. 检查控制台日志
在 `payment.vue` 的 `fetchOrderDetail` 函数中添加调试日志：
```javascript
console.log('请求订单详情，orderId:', orderId.value);
console.log('Token:', uni.getStorageSync('token'));
```

### 2. 检查网络请求
在浏览器开发者工具中：
1. 打开 Network 标签
2. 筛选 XHR/Fetch 请求
3. 查找 `/api/orders/` 请求
4. 查看请求 URL、请求头、响应数据

### 3. 检查后端日志
查看后端服务器控制台输出，寻找错误信息。

## 预期结果
修复后，支付页面应：
1. ✅ 正确加载订单详情
2. ✅ 显示商品总价、运费、优惠和实付金额
3. ✅ 显示支付倒计时
4. ✅ 无控制台错误

## 后续行动
1. 用户执行上述验证步骤
2. 根据验证结果进一步调试
3. 如问题仍然存在，提供详细的错误日志和网络请求信息

## 关联文档
- `easysdd/compound/2026-04-27-explore-payment-order-detail.md` - 探索文档
- `easysdd/issues/2026-04-27-payment-order-detail-failure/2026-04-27-payment-order-detail-failure-analysis.md` - 根因分析