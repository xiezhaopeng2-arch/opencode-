---
doc_type: issue-report
title: 在"我的"页面点击登录直接显示"登录失败"，无法跳转到登录页面
severity: high
status: fixed
tags:
  - login
  - ui
  - user-experience
  - wechat-login
  - navigation
created: 2026-04-27
---

# 问题报告：在"我的"页面点击登录直接显示"登录失败"

## 问题描述
用户在"我的"页面点击"点击登录"按钮后，直接显示"登录失败"的Toast提示，而不是跳转到登录页面。用户无法选择其他登录方式（如账户密码登录），也无法了解失败的具体原因。

## 复现步骤
1. 打开商城小程序
2. 进入"我的"页面
3. 点击"点击登录"按钮
4. 观察到直接显示"登录失败"Toast提示
5. 没有跳转到登录页面，没有显示登录界面

## 期望行为
点击登录按钮后，应该跳转到登录页面（`/pages/user/login`），让用户可以选择登录方式：
1. 微信一键登录（获取手机号权限）
2. 账户密码登录（跳转到 `/pages/user/email-login`）

## 实际行为
点击后直接调用微信登录API，失败时显示通用"登录失败"提示，没有跳转到登录页面。

## 技术分析
### 前端代码问题
- **问题文件**：`creative-mall/src/pages/user/index.vue`
- **问题函数**：`onLogin`（第161-169行）
- **问题代码**：
  ```typescript
  const onLogin = async () => {
    try {
      await userStore.login()  // 直接调用微信登录
      loadOrderCounts()
      loadAssets()
    } catch (e: any) {
      uni.showToast({ title: '登录失败', icon: 'none' })
    }
  }
  ```

### 对比正确实现
其他页面（如购物车页面）在未登录时会跳转到登录页面：
```typescript
// cart/index.vue
if (!userStore.isLoggedIn) {
  uni.navigateTo({ url: '/pages/user/login' })
}
```

## 影响范围
- 用户无法在"我的"页面正常登录
- 用户体验差：没有错误详情，没有其他登录方式选择
- 可能导致用户流失：用户无法完成登录流程

## 根本原因
**设计缺陷**：`onLogin` 函数直接调用微信登录，而不是跳转到登录页面。这导致：
1. 用户无法选择其他登录方式
2. 微信登录失败时没有回退方案
3. 错误处理过于简单，没有具体错误信息

## 初步修复方案
修改 `index.vue` 中的 `onLogin` 函数，改为跳转到登录页面：
```typescript
const onLogin = () => {
  uni.navigateTo({ url: '/pages/user/login' })
}
```

## 优先级
高 - 核心用户流程受阻，影响用户登录体验

## 相关代码
- 前端页面：`creative-mall/src/pages/user/index.vue`
- 用户store：`creative-mall/src/stores/user.ts`
- 登录API：`creative-mall/src/api/user.ts`
- 登录页面：`creative-mall/src/pages/user/login.vue`
- 后端登录接口：`creative-mall-server/src/routes/auth.ts`

## 验证条件
1. 点击登录按钮后跳转到登录页面
2. 登录页面显示微信登录和账户密码登录选项
3. 失败时提供具体错误信息，而不是通用提示
4. 用户可以选择其他登录方式