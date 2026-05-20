---
doc_type: issue-fix
subject: 分类管理新增分类后，添加商品页面分类下拉框不显示新分类
severity: medium
status: done
date: 2026-05-14
---

## 问题现象

在 CMS"分类管理"中新增分类后，在"添加商品"页面选择分类时，下拉框中没有新添加的分类，分类数据与"分类管理"中不一致。

## 根因分析

| 对比项 | 分类管理 | 添加商品 |
|-------|---------|---------|
| 文件 | `category.vue` | `edit.vue` |
| 方式 | 调用 `getActiveCategories()` API | **硬编码**4个选项 |

添加商品页面 `edit.vue` 第11-16行的分类选择器是**硬编码的静态选项**，完全没有调用 API 获取真实分类数据。

## 修复内容

**文件**: `creative-mall-cms/src/views/product/edit.vue`

### 修改1: 导入API
```typescript
import { getActiveCategories } from '@/api/modules/category'
```

### 修改2: 添加响应式变量
```typescript
const categoryOptions = ref<{ id: number; name: string }[]>([])
```

### 修改3: 添加获取分类函数
```typescript
async function fetchCategories() {
  try {
    const res = await getActiveCategories()
    categoryOptions.value = res as any[]
  } catch (e: any) {
    ElMessage.error('获取分类列表失败')
  }
}
```

### 修改4: onMounted时调用
```typescript
onMounted(async () => {
  await fetchCategories()
  fetchDetail()
})
```

### 修改5: 模板改为动态渲染
```vue
<el-select v-model="form.categoryId" placeholder="请选择分类">
  <el-option
    v-for="cat in categoryOptions"
    :key="cat.id"
    :label="cat.name"
    :value="cat.id"
  />
</el-select>
```

## 修复验证

1. 在分类管理新增分类后
2. 打开添加商品页面
3. 分类下拉框应显示所有启用的分类（包括新增的）

## 影响范围

仅影响添加商品页面的分类选择器，与分类管理保持一致。
