---
doc_type: feature-design
subject: 商品描述支持插入图片
date: 2026-05-14
status: implemented
---

## 需求摘要

在 CMS 添加/编辑商品页面，"商品描述"字段支持插入图片，方便展示商品细节。

## 设计方案

### 实现方式
- 保留原有 textarea 文本输入
- 在 textarea 上方添加"插入图片"按钮
- 点击按钮后弹出文件选择器
- 图片上传到 `/upload/product-images` 接口
- 上传成功后，在描述中插入 `<img>` HTML 标签

### 核心逻辑
```typescript
// 插入图片函数
function insertImage() {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'image/*'
  input.onchange = async (e: any) => {
    const file = e.target.files?.[0]
    if (!file) return

    // 验证文件类型和大小
    // ...

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await request.post('/upload/product-images', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })

      if (response && response.url) {
        const imgTag = `<p><img src="${response.url}" style="max-width: 100%;" /></p>`
        form.description = form.description
          ? form.description + '\n' + imgTag
          : imgTag
        ElMessage.success('图片插入成功')
      }
    } catch (error) {
      ElMessage.error(error.message || '图片上传失败')
    }
  }
  input.click()
}
```

## 验收标准

1. 点击"插入图片"按钮可选择本地图片文件
2. 支持 JPEG、PNG、GIF、WebP 格式
3. 图片大小不超过 5MB
4. 上传成功后，图片 HTML 插入到描述文本中
5. 编辑商品时，已有的图片描述可正常显示

## 修改文件

- `creative-mall-cms/src/views/product/edit.vue`
  - 模板：添加插入图片按钮
  - 脚本：添加 `insertImage` 函数
  - 样式：添加 `.description-editor` 和 `.editor-toolbar`
