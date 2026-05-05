---
doc_type: issue-report
title: payment.vue 中 Vuex store 注入失败
date: 2026-04-27
author: AI助手
status: new
severity: medium
tags: [vuex, store, injection, payment, vue-warning]
related_files: [creative-mall/src/pages/order/payment.vue, creative-mall/src/main.ts]
---

# 问题报告：payment.vue 中 Vuex store 注入失败

## 问题描述
在访问支付页面 (`/pages/order/payment?orderId=xxx`) 时，浏览器控制台显示 Vue 警告：
```
[Vue warn]: injection "store" not found.
```
页面能够加载，但可能存在状态管理问题。

## 复现步骤
1. 访问支付页面，URL 格式：`/pages/order/payment?orderId=xxx`
2. 打开浏览器开发者工具控制台
3. 观察控制台输出，会看到上述警告

## 期望行为
- 支付页面正常加载，没有 Vue 注入警告
- Vuex store 正确注入并可用

## 实际行为
- 页面加载时显示 Vue 警告：`injection "store" not found`
- 组件中声明了 `const store = useStore();` 但未实际使用

## 根本原因初步分析
1. **项目使用 Pinia 而非 Vuex**：
   - `creative-mall/src/main.ts` 中只创建了 Pinia store（第7行）
   - 没有创建或挂载 Vuex store
   - 但 `payment.vue` 中尝试从 'vuex' 导入 `useStore`

2. **代码残留问题**：
   - `payment.vue` 第96行：`import { useStore } from 'vuex';`
   - `payment.vue` 第103行：`const store = useStore();`
   - 但 `store` 变量在整个组件中未被使用（搜索确认）

## 影响范围
- 仅影响 `payment.vue` 组件
- 可能导致页面状态管理异常（如果后续需要使用 store）
- 控制台警告影响开发体验

## 环境信息
- 项目：creative-mall (uni-app + Vue3 + TypeScript)
- 依赖：vuex ^4.1.0 (在 package.json 中存在但未配置)
- 状态管理：项目实际使用 Pinia (^2.1.7)

## 相关文件
1. `creative-mall/src/pages/order/payment.vue` - 问题组件
2. `creative-mall/src/main.ts` - 应用入口，显示只有 Pinia 配置
3. `creative-mall/package.json` - 显示同时依赖 vuex 和 pinia

## 建议修复方案
由于 `store` 变量未被使用，建议：
1. 移除未使用的 Vuex 相关导入和声明
2. 或者如果需要状态管理，使用 Pinia 替代 Vuex

## 后续步骤
需要进一步分析以确定最佳修复方案，并决定是否移除未使用的代码或替换为 Pinia 实现。