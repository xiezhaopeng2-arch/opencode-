---
doc_type: issue-fix
title: 修复 payment.vue 中未使用的 Vuex store 注入
date: 2026-04-27
author: AI助手
status: completed
issue_id: 2026-04-27-payment-store-injection
tags: [vuex, store, injection, payment, vue-warning, code-cleanup]
related_files: [creative-mall/src/pages/order/payment.vue]
---

# 修复记录：移除 payment.vue 中未使用的 Vuex store 导入和声明

## 问题根因
`payment.vue` 组件中尝试从 'vuex' 导入 `useStore` 并调用，但：
1. 项目实际使用 Pinia 作为状态管理库，未配置 Vuex store
2. 声明的 `store` 变量在整个组件中未被使用
3. 这导致了 Vue 运行时警告：`injection "store" not found`

## 修复方案
移除未使用的 Vuex 相关代码：
1. 删除 `import { useStore } from 'vuex';` 导入语句
2. 删除 `const store = useStore();` 声明语句

## 具体修改
**文件：`creative-mall/src/pages/order/payment.vue`**

### 修改前
```javascript
import { ref, onMounted, onUnmounted } from 'vue';
import { useStore } from 'vuex';
import { payApi } from '@/api/pay';
import { orderApi } from '@/api/order';

export default {
  name: 'PaymentPage',
  setup() {
    const store = useStore();
    const orderId = ref('');
```

### 修改后
```javascript
import { ref, onMounted, onUnmounted } from 'vue';
import { payApi } from '@/api/pay';
import { orderApi } from '@/api/order';

export default {
  name: 'PaymentPage',
  setup() {
    const orderId = ref('');
```

## 验证步骤
1. 重新编译并运行前端服务
2. 访问支付页面：`/pages/order/payment?orderId=xxx`
3. 检查浏览器控制台，确认不再有 `injection "store" not found` 警告
4. 确认支付页面功能正常

## 影响范围分析
- **直接影响**：仅 `payment.vue` 组件
- **功能影响**：移除的是未使用的代码，不影响现有功能
- **依赖影响**：无需修改其他文件，无需调整依赖

## 经验教训
1. **代码清理重要性**：未使用的导入和变量可能导致运行时警告和混淆
2. **技术栈一致性**：项目应统一使用一种状态管理方案（Pinia 或 Vuex），避免混用
3. **Vue 3 最佳实践**：在 Vue 3 组合式 API 中，使用 Pinia 是更现代的选择

## 后续建议
1. 检查项目中其他文件是否有类似的未使用 Vuex 导入
2. 考虑在项目中统一状态管理方案（建议使用 Pinia，因为项目已配置）
3. 添加 ESLint 规则检测未使用的导入

## 附加修复：修复 orderApi.getDetail 的 URL 构建问题
在修复 Vuex store 问题时，发现 `orderApi.getDetail` 函数存在 URL 构建问题：

**问题**：`creative-mall/src/api/order.ts:74` 中使用相对路径 `/api/orders/${id}`，未添加 `BASE_URL`
**修复**：修改为使用完整 URL `${BASE_URL}/api/orders/${id}`
**影响**：这解决了 API 请求可能发送到错误 URL 的问题

## 注意事项
即使修复了 Vuex store 警告和 URL 构建问题，支付页面可能仍然显示"获取订单详情失败"。这可能由于：
1. 后端服务未运行
2. 订单 ID 无效
3. 认证 token 问题
4. 网络跨域问题

建议进一步排查这些潜在问题。

## 关联信息
- **原始问题**：payment.vue 中 Vuex store 注入失败
- **修复类型**：代码清理（移除未使用代码）
- **风险等级**：低（移除的是未使用代码）
- **测试建议**：访问支付页面验证无控制台警告