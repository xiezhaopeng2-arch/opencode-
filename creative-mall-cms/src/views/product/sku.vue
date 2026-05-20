<template>
  <div class="page-container">
    <!-- 商品选择器 -->
    <el-card class="mb-20">
      <el-form :inline="true">
        <el-form-item label="选择商品">
          <el-select
            v-model="selectedProductId"
            filterable
            remote
            reserve-keyword
            placeholder="请搜索并选择商品"
            :remote-method="searchProducts"
            :loading="productSearchLoading"
            clearable
            style="width: 360px"
            @change="handleProductChange"
          >
            <el-option
              v-for="p in productOptions"
              :key="p.id"
              :label="`${p.name} (ID: ${p.id})`"
              :value="p.id"
            />
          </el-select>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 操作按钮 & 表格（选中商品后显示） -->
    <template v-if="selectedProductId">
      <div class="table-actions mb-20">
        <el-button type="primary" @click="handleCreate">
          <el-icon><Plus /></el-icon>
          新增SKU
        </el-button>
        <span class="product-name ml-10">
          当前商品：<el-tag type="warning">{{ selectedProductName }}</el-tag>
        </span>
      </div>

      <el-card>
        <el-table :data="tableData" v-loading="loading" border stripe>
          <el-table-column prop="id" label="ID" width="70" />
          <el-table-column prop="name" label="SKU名称" min-width="140" />
          <el-table-column label="图片" width="80">
            <template #default="{ row }">
              <el-avatar v-if="row.image" :size="40" :src="row.image" shape="square" />
              <span v-else class="text-muted">-</span>
            </template>
          </el-table-column>
          <el-table-column prop="price" label="价格" width="100" align="center">
            <template #default="{ row }">¥{{ row.price }}</template>
          </el-table-column>
          <el-table-column prop="stock" label="库存" width="90" align="center" />
          <el-table-column label="规格" min-width="160">
            <template #default="{ row }">
              <span v-if="row.attributes">{{ formatAttributes(row.attributes) }}</span>
              <span v-else class="text-muted">-</span>
            </template>
          </el-table-column>
          <el-table-column prop="skuCode" label="SKU编码" width="130">
            <template #default="{ row }">
              {{ row.skuCode || '-' }}
            </template>
          </el-table-column>
          <el-table-column label="状态" width="90" align="center">
            <template #default="{ row }">
              <el-tag :type="row.status === 1 ? 'success' : 'info'">
                {{ row.status === 1 ? '启用' : '禁用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="180" fixed="right">
            <template #default="{ row }">
              <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
              <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </template>

    <!-- 未选择商品时的提示 -->
    <el-empty v-else description="请先选择商品以查看其SKU" />

    <!-- 新增/编辑对话框 -->
    <el-dialog
      v-model="formVisible"
      :title="isEdit ? '编辑SKU' : '新增SKU'"
      width="500px"
      destroy-on-close
    >
      <el-form ref="formRef" :model="form" :rules="formRules" label-width="80px">
        <el-form-item label="SKU名称" prop="name">
          <el-input v-model="form.name" placeholder="如：红色-L" maxlength="30" show-word-limit />
        </el-form-item>
        <el-form-item label="价格" prop="price">
          <el-input-number v-model="form.price" :min="0" :precision="2" :step="1" style="width: 200px" />
        </el-form-item>
        <el-form-item label="库存" prop="stock">
          <el-input-number v-model="form.stock" :min="0" :step="1" style="width: 200px" />
        </el-form-item>
        <el-form-item label="SKU编码" prop="skuCode">
          <el-input v-model="form.skuCode" placeholder="可选，如：RED-L-001" />
        </el-form-item>
        <el-form-item label="规格属性" prop="attributes">
          <el-input
            v-model="form.attributes"
            type="textarea"
            :rows="3"
            placeholder='JSON格式，如：{"颜色":"红色","尺寸":"L"}'
          />
        </el-form-item>
        <el-form-item label="图片" prop="image">
          <el-input v-model="form.image" placeholder="图片URL地址，可选" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio :value="1">启用</el-radio>
            <el-radio :value="0">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="formVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitting">
          {{ isEdit ? '保存修改' : '确认创建' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import {
  getProductList,
  getProductSkus,
  createProductSku,
  updateProductSku,
  deleteProductSku,
  type Sku,
} from '@/api'

const loading = ref(false)
const tableData = ref<Sku[]>([])
const selectedProductId = ref<number | null>(null)
const selectedProductName = ref('')
const productOptions = ref<{ id: number; name: string }[]>([])
const productSearchLoading = ref(false)

// 搜索商品
async function searchProducts(query: string) {
  if (!query || query.length < 1) {
    productOptions.value = []
    return
  }
  productSearchLoading.value = true
  try {
    const res = await getProductList({ keyword: query, page: 1, pageSize: 20 })
    productOptions.value = res.list.map((p) => ({ id: p.id, name: p.name }))
  } catch {
    productOptions.value = []
  } finally {
    productSearchLoading.value = false
  }
}

// 切换商品
function handleProductChange(val: number | null) {
  if (val) {
    const found = productOptions.value.find((p) => p.id === val)
    selectedProductName.value = found?.name || ''
    fetchSkus()
  } else {
    selectedProductName.value = ''
    tableData.value = []
  }
}

// 获取SKU列表
async function fetchSkus() {
  if (!selectedProductId.value) return
  loading.value = true
  try {
    const res = await getProductSkus(selectedProductId.value)
    tableData.value = res || []
  } catch (e: any) {
    ElMessage.error(e.message || '获取SKU列表失败')
  } finally {
    loading.value = false
  }
}

// 格式化规格属性
function formatAttributes(attrs: string): string {
  try {
    const obj = JSON.parse(attrs)
    return Object.entries(obj).map(([k, v]) => `${k}:${v}`).join('; ')
  } catch {
    return attrs
  }
}

// 表单相关
const formVisible = ref(false)
const isEdit = ref(false)
const submitting = ref(false)
const formRef = ref<FormInstance>()
const form = reactive({
  id: 0,
  name: '',
  price: 0,
  stock: 0,
  skuCode: '',
  image: '',
  attributes: '',
  status: 1,
})

const formRules: FormRules = {
  name: [{ required: true, message: '请输入SKU名称', trigger: 'blur' }],
  price: [{ required: true, message: '请输入价格', trigger: 'blur' }],
}

// 新增
function handleCreate() {
  isEdit.value = false
  form.id = 0
  form.name = ''
  form.price = 0
  form.stock = 0
  form.skuCode = ''
  form.image = ''
  form.attributes = ''
  form.status = 1
  formVisible.value = true
}

// 编辑
function handleEdit(row: Sku) {
  isEdit.value = true
  form.id = row.id
  form.name = row.name
  form.price = row.price
  form.stock = row.stock
  form.skuCode = row.skuCode || ''
  form.image = row.image || ''
  form.attributes = row.attributes || ''
  form.status = row.status
  formVisible.value = true
}

// 提交
async function handleSubmit() {
  if (!formRef.value || !selectedProductId.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  submitting.value = true
  try {
    const data: any = {
      name: form.name.trim(),
      price: form.price,
      stock: form.stock,
      skuCode: form.skuCode || undefined,
      image: form.image || undefined,
      attributes: form.attributes || undefined,
      status: form.status,
    }
    if (isEdit.value) {
      await updateProductSku(selectedProductId.value, form.id, data)
      ElMessage.success('SKU更新成功')
    } else {
      await createProductSku(selectedProductId.value, data)
      ElMessage.success('SKU创建成功')
    }
    formVisible.value = false
    await fetchSkus()
  } catch (e: any) {
    ElMessage.error(e.message || '操作失败')
  } finally {
    submitting.value = false
  }
}

// 删除
async function handleDelete(row: Sku) {
  if (!selectedProductId.value) return
  try {
    await ElMessageBox.confirm(
      `确定要删除SKU「${row.name}」吗？删除后不可恢复。`,
      '删除确认',
      { confirmButtonText: '确定删除', cancelButtonText: '取消', type: 'warning' },
    )
    await deleteProductSku(selectedProductId.value, row.id)
    ElMessage.success('SKU已删除')
    await fetchSkus()
  } catch (e: any) {
    if (e !== 'cancel') {
      ElMessage.error(e.message || '删除失败')
    }
  }
}
</script>

<style scoped>
.page-container {
  padding: 20px;
}

.table-actions {
  display: flex;
  align-items: center;
}

.product-name {
  font-size: 14px;
  color: #606266;
}

.text-muted {
  color: #c0c4cc;
}

.mb-20 { margin-bottom: 20px; }
.ml-10 { margin-left: 10px; }
</style>
