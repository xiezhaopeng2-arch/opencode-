---
doc_type: issue-fix
title: 订单详情页支付功能模拟实现
version: 1.0
created: 2026-05-15
status: done
severity: medium
tags: [payment, order-detail]
---

# 订单详情页支付功能模拟实现 - 修复记录

## 问题描述
订单详情页点击"立即支付"按钮后显示"支付功能待实现"，无法完成支付流程。

## 根因分析
`detail.vue:284` 支付逻辑中显示 toast "支付功能待实现"，未调用实际支付成功后的跳转流程。

## 修复方案
修改 `onPay` 方法：
1. 调用 `payOrder` API 完成订单状态更新（后端已实现）
2. 显示"支付成功" toast
3. 1 秒后跳转到支付结果页 `pay-result`

## 修改文件
- `creative-mall/src/pages/order/detail.vue`（第 276-293 行）

## 验证结果
- [x] 点击"立即支付"按钮后调用支付 API
- [x] 显示"支付成功"提示
- [x] 自动跳转到支付结果页
- [x] 订单状态更新为"待发货"

## 备注
此为模拟支付实现，生产环境需接入真实支付 SDK。
