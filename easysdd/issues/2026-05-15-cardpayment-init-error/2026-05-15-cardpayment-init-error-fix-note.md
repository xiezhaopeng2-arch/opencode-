---
doc_type: issue-fix
title: pay.ts cardPayment 使用前未初始化
version: 1.0
created: 2026-05-15
status: done
severity: high
tags: [payment, initialization-error]
---

# pay.ts cardPayment 使用前未初始化 - 修复记录

## 问题描述
支付页面白屏，控制台报错：
```
ReferenceError: Cannot access 'cardPayment' before initialization
    at pay.ts:78:12
```

## 根因分析
`pay.ts:78-79` 在 `payApi` 对象中引用了 `cardPayment` 和 `verifyCardPayment`，但这两个函数在第 110/115 行才定义。JavaScript 的 `const` 声明不会提升（TDZ 暂时性死区），导致在初始化 `payApi` 时这两个变量还未初始化。

## 修复方案
将 `payApi` 对象的定义移到文件末尾，确保 `cardPayment` 和 `verifyCardPayment` 在引用前已定义。

## 修改文件
- `creative-mall/src/api/pay.ts`

## 验证结果
- [x] 支付页面正常加载
- [x] 无 ReferenceError 报错
- [x] 卡券支付功能正常
