---
doc_type: issue-fix
title: 退款申请页面空白
version: 1.0
created: 2026-05-15
status: done
severity: high
tags: [refund, api-response]
---

# 退款申请页面空白 - 修复记录

## 问题描述
点击"申请退款"跳转至退款申请页面，页面显示空白，仅有底部提交按钮。

## 根因分析
`request.ts` 的 `get<T>()` 方法在 `responseInterceptor` 后返回 `result.data`（即 Order 对象本身），但 `refund-apply.vue:157` 使用了 `res.data`，导致 `order.value` 被赋值为 `undefined`，页面条件渲染 `v-if="order"` 不成立，内容不显示。

## 修复方案
1. `loadOrderDetail`：`res.data` → `data`（直接使用 API 返回值）
2. `handleSubmit`：移除 `res` 变量，直接 `await` 调用；错误处理 `e.data?.message` → `e.message`

## 修改文件
- `creative-mall/src/pages/order/refund-apply.vue`

## 验证结果
- [x] 退款申请页面正常显示订单信息和表单
- [x] 退款原因可选
- [x] 提交退款申请成功跳转状态页
