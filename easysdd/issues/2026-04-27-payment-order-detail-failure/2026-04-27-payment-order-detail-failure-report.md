---
doc_type: issue-report
title: 支付页面"获取订单详情失败"问题
date: 2026-04-27
author: AI助手
status: new
severity: high
tags: [payment, api, order-detail, failure, network]
related_files: [creative-mall/src/pages/order/payment.vue, creative-mall/src/api/order.ts]
related_issues: [2026-04-27-payment-store-injection]
---

# 问题报告：支付页面"获取订单详情失败"

## 问题描述
支付页面显示"获取订单详情失败"错误提示，无法加载订单信息。页面显示商品总价和实付金额均为 ¥0.00。

## 复现步骤
1. 访问支付页面：`/pages/order/payment?orderId=xxx`
2. 页面加载后显示"获取订单详情失败"提示
3. 订单信息显示为空（¥0.00）

## 期望行为
- 正确加载并显示订单详情
- 显示商品总价、运费、优惠和实付金额
- 支付倒计时正常显示

## 实际行为
- 显示"获取订单详情失败"错误提示
- 订单信息显示为空值（¥0.00）
- 页面功能受限

## 已进行的修复
根据之前的分析，已修复以下问题：
1. ✅ 移除未使用的 Vuex store 导入（解决 Vue 警告）
2. ✅ 修复 `orderApi.getDetail` 的 URL 构建问题（添加 BASE_URL）

但问题仍然存在，说明有更深层次的问题。

## 可能的原因分析

### 1. 后端服务问题
- **后端未运行**：后端服务可能未启动在 `http://localhost:3000`
- **数据库连接问题**：后端无法连接到数据库获取订单数据

### 2. API 请求问题
- **URL 仍然不正确**：虽然修复了 BASE_URL，但可能存在路径错误
- **认证失败**：token 无效或过期，导致 401 错误
- **跨域问题**：uni-app H5 模式可能存在跨域限制

### 3. 数据问题
- **订单 ID 无效**：URL 参数中的 `orderId` 可能不是有效的订单ID
- **订单不存在**：数据库中可能没有对应的订单记录

### 4. 响应格式问题
- **格式不匹配**：后端返回的数据格式与前端期望不一致

## 影响范围
- **直接影响**：支付页面无法正常工作
- **用户体验**：用户无法完成支付流程
- **业务影响**：可能导致订单流失

## 环境信息
- **前端框架**：uni-app + Vue3 + TypeScript
- **后端框架**：Node.js + Koa + MySQL
- **API 端点**：`GET /api/orders/:id`
- **开发环境**：本地开发环境

## 相关文件
1. `creative-mall/src/pages/order/payment.vue` - 支付页面组件
2. `creative-mall/src/api/order.ts` - 订单 API 模块
3. `creative-mall-server/src/controllers/orderController.ts` - 后端订单控制器
4. `creative-mall-server/src/routes/order.ts` - 后端订单路由

## 建议排查步骤
1. **验证后端服务**：确认后端在 `http://localhost:3000` 运行
2. **手动测试 API**：使用 Postman 或 curl 测试 `GET /api/orders/:id`
3. **检查网络请求**：查看浏览器开发者工具中的网络请求详情
4. **验证 token**：确认本地存储中有有效 token
5. **检查订单 ID**：确保 URL 参数中有有效的 `orderId`

## 下一步行动
需要系统性地排查上述可能原因，确定具体故障点。