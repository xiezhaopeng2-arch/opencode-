<template>
  <div class="page-container">
    <el-card class="mb-20">
      <el-form :inline="true" :model="searchForm">
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="全部" clearable>
            <el-option label="启用" value="active" />
            <el-option label="禁用" value="inactive" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <div class="table-actions mb-20">
      <el-button type="primary" @click="handleCreate">添加分销商品</el-button>
    </div>

    <el-card>
      <el-table :data="tableData" v-loading="loading" border stripe>
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column label="图片" width="80">
          <template #default="{ row }">
            <el-image :src="row.productImage" fit="cover" style="width:50px;height:50px;border-radius:4px" />
          </template>
        </el-table-column>
        <el-table-column prop="productName" label="商品名称" min-width="160" />
        <el-table-column prop="productPrice" label="售价" width="100" align="right">
          <template #default="{ row }">¥{{ row.productPrice }}</template>
        </el-table-column>
        <el-table-column label="佣金比例" width="120" align="center">
          <template #default="{ row }">{{ (row.commissionRate * 100).toFixed(0) }}%</template>
        </el-table-column>
        <el-table-column label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 'active' ? 'success' : 'info'">
              {{ row.status === 'active' ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="170">
          <template #default="{ row }">{{ dayjs(row.createdAt).format('YYYY-MM-DD HH:mm') }}</template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
            <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-wrapper mt-20">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>

    <el-dialog v-model="formVisible" :title="isEdit ? '编辑分销商品' : '添加分销商品'" width="500px" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="formRules" label-width="100px">
        <el-form-item label="商品ID" prop="productId">
          <el-input-number v-model="form.productId" :min="1" :disabled="isEdit" controls-position="right" style="width:100%" />
        </el-form-item>
        <el-form-item label="佣金比例" prop="commissionRate">
          <el-input-number v-model="form.commissionRate" :min="0.01" :max="1" :step="0.01" :precision="2" style="width:100%" />
          <span class="ml-8 text-muted">范围 0.01~1（1=100%）</span>
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio value="active">启用</el-radio>
            <el-radio value="inactive">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="formVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitting">
          {{ isEdit ? '保存' : '添加' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import {
  getDistributionProducts, createDistributionProduct, updateDistributionProduct,
  deleteDistributionProduct, type DistributionProduct,
} from '@/api'
import dayjs from 'dayjs'

const loading = ref(false)
const tableData = ref<DistributionProduct[]>([])
const searchForm = reactive({ status: '' })
const pagination = reactive({ page: 1, pageSize: 20, total: 0 })

const formVisible = ref(false)
const isEdit = ref(false)
const submitting = ref(false)
const formRef = ref<FormInstance>()
const form = reactive({ id: 0, productId: 0, commissionRate: 0.1, status: 'active' })

const formRules: FormRules = {
  productId: [{ required: true, message: '请输入商品ID', trigger: 'blur' }],
  commissionRate: [{ required: true, message: '请输入佣金比例', trigger: 'blur' }],
}

async function fetchData() {
  loading.value = true
  try {
    const res = await getDistributionProducts({
      status: searchForm.status || undefined,
      page: pagination.page, pageSize: pagination.pageSize,
    })
    tableData.value = res.list; pagination.total = res.pagination.total
  } catch (e: any) { ElMessage.error(e.message || '获取数据失败') }
  finally { loading.value = false }
}

function handleSearch() { pagination.page = 1; fetchData() }
function handleReset() { searchForm.status = ''; handleSearch() }
function handleSizeChange(s: number) { pagination.pageSize = s; pagination.page = 1; fetchData() }
function handlePageChange(p: number) { pagination.page = p; fetchData() }

function handleCreate() {
  isEdit.value = false; form.id = 0; form.productId = 0; form.commissionRate = 0.1; form.status = 'active'
  formVisible.value = true
}
function handleEdit(row: DistributionProduct) {
  isEdit.value = true; form.id = row.id; form.productId = row.productId
  form.commissionRate = row.commissionRate; form.status = row.status
  formVisible.value = true
}

async function handleSubmit() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  submitting.value = true
  try {
    if (isEdit.value) {
      await updateDistributionProduct(form.id, { commissionRate: form.commissionRate, status: form.status })
      ElMessage.success('更新成功')
    } else {
      await createDistributionProduct({ productId: form.productId, commissionRate: form.commissionRate })
      ElMessage.success('添加成功')
    }
    formVisible.value = false; await fetchData()
  } catch (e: any) { ElMessage.error(e.message || '操作失败') }
  finally { submitting.value = false }
}

async function handleDelete(row: DistributionProduct) {
  try {
    await ElMessageBox.confirm(`确定移除「${row.productName}」的分销配置？`, '确认', { type: 'warning' })
    await deleteDistributionProduct(row.id)
    ElMessage.success('已删除'); await fetchData()
  } catch (e: any) { if (e !== 'cancel') ElMessage.error(e.message || '删除失败') }
}

onMounted(() => fetchData())
</script>

<style scoped>
.page-container { padding: 20px; }
.table-actions { display: flex; justify-content: flex-start; }
.pagination-wrapper { display: flex; justify-content: flex-end; }
.mb-20 { margin-bottom: 20px; } .mt-20 { margin-top: 20px; } .ml-8 { margin-left: 8px; }
.text-muted { color: #c0c4cc; }
</style>
