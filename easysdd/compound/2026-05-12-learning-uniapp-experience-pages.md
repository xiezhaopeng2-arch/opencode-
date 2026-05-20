---
doc_type: learning
track: knowledge
title: uni-app 体验页面开发模式
date: 2026-05-12
component: user-experience-pages
tags: [uni-app, uView-plus, pull-to-refresh, pagination, state-pattern]
framework: uni-app
language: typescript
status: active
source: easysdd/features/2026-05-12-user-experience-pages/
---

# uni-app 体验页面开发模式

## 模式：分页列表页的标准实现

本项目中 4 个体验页面（收藏/足迹/消息/积分明细）共享同一组模式，可直接复用。

### 页面结构模板

```
<template>
  加载中状态 → 错误状态(含重试) → 空状态(友好提示) → 列表内容
</template>

<script setup lang="ts">
  - loading/loadingMore/error/hasMore 状态 ref
  - page/pageSize 分页参数
  - loadData(isRefresh) 统一加载函数
  - loadMore() 上拉加载
  - onPullDownRefresh() → loadData(true) + uni.stopPullDownRefresh()
  - onShow() → loadData(true)
</script>

<style lang="scss" scoped>
  - $bg-color 背景
  - .loading-state / .error-state / .empty-state 统一风格
  - #9B1C1C 品牌色
</style>
```

### 关键配置

1. `pages.json` 中必须设置 `"enablePullDownRefresh": true`
2. 页面组件中必须实现 `onPullDownRefresh` 并在结束时调用 `uni.stopPullDownRefresh()`

### 不这样做会出什么问题

- 缺少 `enablePullDownRefresh` 配置：下拉无反应
- 在 `onShow` 中未刷新数据：从其他页面返回时数据过期
- 未调用 `uni.stopPullDownRefresh()`：下拉刷新动画无法结束

### 反例（不适合此模式）

- 实时性要求极高的页面（如聊天），应该用 WebSocket 推送代替轮询刷新
- 数据量极大的列表，应该用虚拟滚动代替 DOM 分页
