# R3-005 收藏商品时未验证用户登录状态

## 问题描述
商品详情页的收藏功能（onFavorite）没有检查用户是否已登录，直接调用收藏API。导致未登录用户点击收藏时会因为后端缺少用户信息而报错。

## 复现步骤
1. 确保未登录状态
2. 打开商品详情页
3. 点击"收藏"按钮
4. 观察行为

## 证据
**文件位置**: `creative-mall/src/pages/product/detail.vue`

**问题代码**（第334-337行）:
```typescript
const onFavorite = () => {
  isFavorite.value = !isFavorite.value
  uni.showToast({ title: isFavorite.value ? '收藏成功' : '取消收藏', icon: 'none' })
}
```

**问题分析**:
- 没有调用 `userStore.isLoggedIn` 检查
- 没有引导未登录用户去登录
- 直接在前端切换状态但实际API调用（如果有）会失败

## 问题级别
Medium

## 建议分配
Agent-Blue-3（3天修复）

## 修复建议
1. 在onFavorite函数开头检查用户登录状态
2. 如果未登录，提示用户先登录并跳转登录页
3. 已登录用户才调用收藏API
