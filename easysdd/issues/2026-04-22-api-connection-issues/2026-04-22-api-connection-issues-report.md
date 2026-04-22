---
doc_type: issue-report
id: api-connection-issues
title: 前后端API连接存在多个关键问题需要修复
status: open
severity: high
tags: [api, connection, backend, frontend, integration, coupon, review, points]
created_at: 2026-04-22
---

## 问题概述

在检查广西规划馆文创商城项目的前后端API连接情况时，发现3个关键问题需要修复，这些问题导致部分API功能无法正常使用。

## 问题详述

### 1. 优惠券路由未注册
**位置**：`creative-mall-server/src/routes/index.ts:44`
**描述**：优惠券路由被注释掉，导致所有优惠券相关API（9个端点）无法访问
**影响**：用户无法使用任何优惠券功能（领取、验证、应用等）
**证据**：
- 前端调用：`creative-mall/src/api/coupon.ts` 中定义了9个优惠券API函数
- 后端状态：`routes/index.ts` 第44行：`// router.use('/api/coupons', couponRoutes.routes(), couponRoutes.allowedMethods());`

### 2. 评论图片上传端点缺失
**位置**：`creative-mall-server/src/` 整个目录
**描述**：前端调用 `/api/upload/review-images` 端点，但后端未实现该路由
**影响**：用户无法上传评论图片，评论功能不完整
**证据**：
- 前端调用：`creative-mall/src/api/review.ts:148` 中定义了 `uploadReviewImages` 函数
- 后端缺失：搜索整个 `creative-mall-server/src/` 目录，未找到 `/api/upload/review-images` 路由定义

### 3. 积分兑换路由框架不兼容
**位置**：`creative-mall-server/src/routointsExchange.ts`
**描述**：积分兑换路由使用 Express 框架，而项目主框架是 Koa
**影响**：可能无法正常集成到 Koa 应用中，导致积分兑换功能异常
**证据**：
- 文件内容：`creative-mall-server/src/routointsExchange.ts:1` 使用 `import { Router } from 'express';`
- 对比：其他路由文件使用 `import Router from 'koa-router';`

## 重现步骤

### 问题1：优惠券路由未注册
1. 用户尝试领取或使用优惠券
2. 前端调用 `/api/coupons/...` 相关API
3. 后端返回 404 Not Found 错误

### 问题2：评论图片上传缺失
1. 用户尝试提交带图片的评论
2. 前端调用 `/api/upload/review-images` 上传图片
3. 后端返回 404 Not Found 错误

### 问题3：积分兑换路由不兼容
1. 用户尝试使用积分兑换优惠券
2. 前端调用 `/api/points/exchangeable-coupons` 等API
3. 由于框架不兼容，可能返回错误或无法正常工作

## 期望行为

1. 优惠券相关API正常工作，用户可以领取、验证、应用优惠券
2. 评论图片上传功能正常，用户可以上传图片到评论
3. 积分兑换功能正常，用户可以使用积分兑换优惠券

## 对系统的影响

1. **用户体验下降**：用户无法使用优惠券、评论图片上传、积分兑换等重要功能
2. **功能不完整**：核心业务流程（优惠券使用、评论、积分兑换）中断
3. **系统可靠性受损**：API连接问题影响整体系统可用性

## 修复建议

### 优先级1：立即修复优惠券路由
1. 取消注释 `routes/index.ts` 第44行
2. 验证优惠券API端点是否正常工作

### 优先级2：实现评论图片上传
1. 创建 `/api/upload/review-images` 路由
2. 实现图片上传和存储逻辑
3. 确保与现有上传机制（如头像上传）一致

### 优先级3：检查积分兑换路由兼容性
1. 检查 `pointsExchange.ts` 是否被正确导入到主应用
2. 如果使用 Express，考虑重写为 Koa 路由或确保兼容性

## 待决问题

1. 评论图片上传的存储位置和访问方式是什么？
2. 积分兑换路由是否已经在其他地方被正确配置？
3. 是否需要添加相关的测试用例来验证这些修复？