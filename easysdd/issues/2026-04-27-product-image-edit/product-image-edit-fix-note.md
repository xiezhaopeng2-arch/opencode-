---
doc_type: issue-fix
date: 2026-04-27
slug: product-image-edit
title: 商品编辑页图片无法预览且删除后仍提交
status: fixed
severity: medium
component: cms/product-edit
tags: [el-upload, image, form-sync]
related_files:
  - creative-mall-cms/src/views/product/edit.vue
---

## 问题描述

商品编辑页存在两个图片相关问题：
1. 编辑已有商品时，商品图片区域无法显示已上传的图片预览
2. 点击删除图片后保存，被删除的图片仍然存在于商品数据中

## 根因

### 问题1：图片无法预览
`edit.vue:338-341` 初始化 `fileList` 时缺少 `status: 'success'` 字段。Element Plus 的 `el-upload` 组件在 `list-type="picture-card"` 模式下，要求文件对象必须有 `status: 'success'` 才会渲染预览图。

### 问题2：删除后仍提交
`edit.vue:28-44` 的 `el-upload` 组件没有绑定 `:on-remove` 事件。用户点击删除时，Element Plus 只从 UI 的 `fileList` 移除，但不会同步更新 `form.images` 数组。提交时 `handleSubmit()` 仍然把完整的 `form.images` 发给后端。

## 修复内容

### 修改1：初始化 fileList 时添加 status 字段
```js
// 修复前
fileList.value = form.images.map((url, index) => ({
  name: `图片${index + 1}`,
  url: url
}))

// 修复后
fileList.value = form.images.map((url, index) => ({
  name: `图片${index + 1}`,
  url: url,
  status: 'success'
}))
```

### 修改2：添加 on-remove 处理器同步删除 form.images
```vue
<!-- 模板中添加 :on-remove -->
<el-upload
  :on-remove="handleImageRemove"
  ...
>
```

```js
// 新增删除处理器
function handleImageRemove(uploadFile: any) {
  const url = uploadFile.url
  if (url) {
    const index = form.images.indexOf(url)
    if (index > -1) {
      form.images.splice(index, 1)
    }
  }
}
```

## 验证方式

1. 进入商品编辑页，确认已有图片正常显示预览
2. 点击删除某张图片，确认预览消失
3. 保存后刷新页面，确认被删除的图片不再出现
4. 新增图片后保存，确认新图片正常显示
