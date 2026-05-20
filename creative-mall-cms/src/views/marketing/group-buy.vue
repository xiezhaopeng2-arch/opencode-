<template>
  <div class="page-container">
    <el-card class="mb-20">
      <el-form :inline="true" :model="searchForm">
        <el-form-item label="标题">
          <el-input v-model="searchForm.title" placeholder="活动标题" clearable />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="全部" clearable>
            <el-option label="草稿" value="draft" />
            <el-option label="进行中" value="active" />
            <el-option label="已结束" value="ended" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <div class="table-actions mb-20">
      <el-button type="primary" @click="handleCreate">创建拼团活动</el-button>
    </div>

    <el-card>
      <el-table :data="tableData" v-loading="loading" border stripe>
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="title" label="活动标题" min-width="150" />
        <el-table-column label="商品" width="140">
          <template #default="{ row }">{{ row.productName }}<br/><span class="text-muted">ID:{{ row.productId }}</span></template>
        </el-table-column>
        <el-table-column label="拼团/原价" width="140">
          <template #default="{ row }">
            ¥{{ row.price }}<br/><span class="text-muted line-through">¥{{ row.originalPrice }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="groupSize" label="成团人数" width="90" align="center" />
        <el-table-column label="拼团数据" width="130" align="center">
          <template #default="{ row }">
            {{ row.orderCount }}单/{{ row.successCount }}成/{{ row.groupCount }}团
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="statusMap[row.status]?.type || 'info'">{{ statusMap[row.status]?.label }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="有效期" width="210">
          <template #default="{ row }">
            {{ dayjs(row.startTime).format('MM-DD HH:mm') }} ~ {{ dayjs(row.endTime).format('MM-DD HH:mm') }}
          </template>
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

    <el-dialog v-model="formVisible" :title="isEdit ? '编辑拼团活动' : '创建拼团活动'" width="550px" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="formRules" label-width="100px">
        <el-form-item label="活动标题" prop="title">
          <el-input v-model="form.title" maxlength="50" show-word-limit />
        </el-form-item>
        <el-form-item label="商品ID" prop="productId">
          <el-input-number v-model="form.productId" :min="1" :disabled="isEdit" controls-position="right" style="width:100%" />
        </el-form-item>
        <el-form-item label="拼团价格" prop="price">
          <el-input-number v-model="form.price" :min="0.01" :precision="2" style="width:100%" />
        </el-form-item>
        <el-form-item label="原价" prop="originalPrice">
          <el-input-number v-model="form.originalPrice" :min="0.01" :precision="2" style="width:100%" />
        </el-form-item>
        <el-form-item label="成团人数" prop="groupSize">
          <el-input-number v-model="form.groupSize" :min="2" :max="200" style="width:100%" />
        </el-form-item>
        <el-form-item label="最大团数">
          <el-input-number v-model="form.maxGroups" :min="0" style="width:100%" placeholder="0=不限" />
        </el-form-item>
        <el-form-item label="开始时间" prop="startTime">
          <el-date-picker v-model="form.startTime" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" style="width:100%" />
        </el-form-item>
        <el-form-item label="结束时间" prop="endTime">
          <el-date-picker v-model="form.endTime" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" style="width:100%" />
        </el-form-item>
        <el-form-item v-if="isEdit" label="状态" prop="status">
          <el-select v-model="form.status">
            <el-option label="草稿" value="draft" />
            <el-option label="进行中" value="active" />
            <el-option label="已结束" value="ended" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="formVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitting">{{ isEdit ? '保存' : '创建' }}</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import {
  getGroupBuyActivities, createGroupBuyActivity, updateGroupBuyActivity,
  deleteGroupBuyActivity, type GroupBuyActivity,
} from '@/api'
import dayjs from 'dayjs'

const loading = ref(false)
const tableData = ref<GroupBuyActivity[]>([])
const searchForm = reactive({ title: '', status: '' })
const pagination = reactive({ page: 1, pageSize: 20, total: 0 })

const statusMap: Record<string, { label: string; type: 'primary' | 'success' | 'warning' | 'info' | 'danger' | undefined }> = {
  draft: { label: '草稿', type: 'info' },
  active: { label: '进行中', type: 'success' },
  ended: { label: '已结束', type: undefined },
}

const formVisible = ref(false); const isEdit = ref(false); const submitting = ref(false)
const formRef = ref<FormInstance>()
const form = reactive({ id: 0, title: '', productId: 0, price: 0, originalPrice: 0, groupSize: 2, maxGroups: 0, startTime: '', endTime: '', status: 'active' })

const formRules: FormRules = {
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
  productId: [{ required: true, message: '请输入商品ID', trigger: 'blur' }],
  price: [{ required: true, message: '请输入拼团价', trigger: 'blur' }],
  originalPrice: [{ required: true, message: '请输入原价', trigger: 'blur' }],
  groupSize: [{ required: true, message: '请输入成团人数', trigger: 'blur' }],
  startTime: [{ required: true, message: '请选择开始时间', trigger: 'change' }],
  endTime: [{ required: true, message: '请选择结束时间', trigger: 'change' }],
}

async function fetchData() {
  loading.value = true
  try {
    const res = await getGroupBuyActivities({
      title: searchForm.title || undefined, status: searchForm.status || undefined,
      page: pagination.page, pageSize: pagination.pageSize,
    })
    tableData.value = res.list; pagination.total = res.pagination.total
  } catch (e: any) { ElMessage.error(e.message || '获取失败') }
  finally { loading.value = false }
}

function handleSearch() { pagination.page = 1; fetchData() }
function handleReset() { searchForm.title = ''; searchForm.status = ''; handleSearch() }
function handleSizeChange(s: number) { pagination.pageSize = s; pagination.page = 1; fetchData() }
function handlePageChange(p: number) { pagination.page = p; fetchData() }

function handleCreate() {
  isEdit.value = false
  Object.assign(form, { id: 0, title: '', productId: 0, price: 0, originalPrice: 0, groupSize: 2, maxGroups: 0, startTime: '', endTime: '', status: 'active' })
  formVisible.value = true
}
function handleEdit(row: GroupBuyActivity) {
  isEdit.value = true
  Object.assign(form, { id: row.id, title: row.title, productId: row.productId, price: row.price, originalPrice: row.originalPrice, groupSize: row.groupSize, maxGroups: row.maxGroups || 0, startTime: row.startTime, endTime: row.endTime, status: row.status })
  formVisible.value = true
}

async function handleSubmit() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  submitting.value = true
  try {
    const data = {
      title: form.title.trim(), productId: form.productId, price: form.price, originalPrice: form.originalPrice,
      groupSize: form.groupSize, maxGroups: form.maxGroups > 0 ? form.maxGroups : null,
      startTime: form.startTime, endTime: form.endTime,
      ...(isEdit.value ? { status: form.status } : {}),
    }
    if (isEdit.value) { await updateGroupBuyActivity(form.id, data); ElMessage.success('更新成功') }
    else { await createGroupBuyActivity(data); ElMessage.success('创建成功') }
    formVisible.value = false; await fetchData()
  } catch (e: any) { ElMessage.error(e.message || '操作失败') }
  finally { submitting.value = false }
}

async function handleDelete(row: GroupBuyActivity) {
  try {
    await ElMessageBox.confirm(`确定删除「${row.title}」？`, '确认', { type: 'warning' })
    await deleteGroupBuyActivity(row.id)
    ElMessage.success('已删除'); await fetchData()
  } catch (e: any) { if (e !== 'cancel') ElMessage.error(e.message || '删除失败') }
}

onMounted(() => fetchData())
</script>

<style scoped>
.page-container { padding: 20px; }
.table-actions { display: flex; justify-content: flex-start; }
.pagination-wrapper { display: flex; justify-content: flex-end; }
.mb-20 { margin-bottom: 20px; } .mt-20 { margin-top: 20px; }
.text-muted { color: #c0c4cc; } .line-through { text-decoration: line-through; }
</style>
