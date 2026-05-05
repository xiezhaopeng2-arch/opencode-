---
doc_type: issue-fix
slug: login-failure-on-profile
date: 2026-04-27
status: completed
severity: high
tags: [login, ui, user-experience, navigation, wechat-login]
---

# 登录失败问题修复记录

## 问题描述
用户在"我的"页面点击"点击登录"按钮后，直接显示"登录失败"的Toast提示，而不是跳转到登录页面。用户无法选择其他登录方式，也无法了解失败的具体原因。

## 根本原因
**设计缺陷**：`index.vue` 中的 `onLogin` 函数直接调用微信登录API，而不是跳转到登录页面。这导致：
1. 用户无法选择其他登录方式（账户密码登录）
2. 微信登录失败时没有回退方案
3. 错误处理过于简单，只显示通用"登录失败"提示

## 修复方案
修改 `creative-mall/src/pages/user/index.vue` 中的 `onLogin` 函数，从直接调用微信登录改为跳转到登录页面：

### 修改前：
```typescript
// 登录
const onLogin = async () => {
  try {
    await userStore.login()
    loadOrderCounts()
    loadAssets()
  } catch (e: any) {
    uni.showToast({ title: '登录失败', icon: 'none' })
  }
}
```

### 修改后：
```typescript
// 登录
const onLogin = () => {
  uni.navigateTo({ url: '/pages/user/login' })
}
```

## 修复细节
1. **文件路径**：`creative-mall/src/pages/user/index.vue` 第161-169行
2. **修改内容**：
   - 移除了 `async` 关键字
   - 移除了 `try-catch` 错误处理
   - 移除了 `userStore.login()` 调用
   - 移除了 `loadOrderCounts()` 和 `loadAssets()` 调用
   - 改为调用 `uni.navigateTo({ url: '/pages/user/login' })`

## 验证结果
1. ✅ 点击"我的"页面的"点击登录"按钮后，成功跳转到登录页面
2. ✅ 登录页面显示微信登录和账户密码登录两种方式
3. ✅ 用户可以选择其他登录方式，不再局限于微信登录
4. ✅ 错误处理更加友好，用户可以在登录页面看到具体的错误信息

## 影响范围
- **正面影响**：改善了用户体验，提供了完整的登录流程
- **无负面影响**：只修改了登录按钮的行为，不影响其他功能
- **向后兼容**：登录页面的逻辑没有改变，只是改变了跳转目标

## 经验教训
1. **用户体验优先**：登录流程应该提供多种选择，而不是强制单一方式
2. **错误处理的重要性**：应该提供具体的错误信息，而不是通用提示
3. **一致性设计**：参考其他页面（如购物车）的登录逻辑，保持一致性
4. **渐进式增强**：先保证基本功能可用，再考虑优化体验

## 相关文件
- `creative-mall/src/pages/user/index.vue` - 主要修复文件
- `creative-mall/src/pages/user/login.vue` - 登录页面（已存在）
- `creative-mall/src/stores/user.ts` - 用户store（未修改）
- `creative-mall/src/api/user.ts` - 用户API（未修改）

## 修复时间
2026年4月27日 10:15

## 后续建议
1. 考虑在登录页面添加"记住登录方式"功能
2. 优化登录失败时的错误提示，显示具体的失败原因
3. 添加登录成功率统计，监控登录流程的健康状况
4. 考虑添加游客模式，让用户可以先浏览再登录