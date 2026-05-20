---
doc_type: issue-fix
title: 支付页实付金额显示为0
version: 1.0
created: 2026-05-15
status: done
severity: high
tags: [payment, amount-display]
---

# 支付页实付金额显示为0 - 修复记录

## 问题描述
支付页面（`payment.vue`）和支付结果页（`pay-result.vue`）实付金额显示为 ¥0.00。

## 根因分析
前端订单对象使用 `finalAmount` 字段，但后端 API 返回的字段名为 `payAmount`。字段名不匹配导致金额取值为 `undefined`，最终显示为 0。

## 修复方案
1. `payment.vue`：`order` 定义和 `displayAmount` 计算属性中的 `finalAmount` 改为 `payAmount`
2. `pay-result.vue`：`order` 定义和模板中的 `finalAmount` 改为 `payAmount`

## 修改文件
- `creative-mall/src/pages/order/payment.vue`
- `creative-mall/src/pages/order/pay-result.vue`

## 验证结果
- [x] 支付页显示正确实付金额
- [x] 支付结果页显示正确支付金额
- [x] 储值卡支付抵扣金额计算正确
