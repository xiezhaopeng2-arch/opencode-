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
      <el-button type="primary" @click="handleCreate">新增分销商</el-button>
    </div>

    <el-card>
      <el-table :data="tableData" v-loading="loading" border stripe>
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="nickname" label="昵称" min-width="120" />
        <el-table-column prop="phone" label="手机号" width="130" />
        <el-table-column label="等级" width="100">
          <template #default="{ row }">
            <el-tag :type="(row.level === 1 ? undefined : 'success') as 'success' | undefined">Lv.{{ row.level }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="commission" label="累计佣金" width="120" align="right">
          <template #default="{ row }">¥{{ row.commission.toFixed(2) }}</template>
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
        <el-table-column label="操作" width="200" fixed="right">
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

    <el-dialog v-model="formVisible" :title="isEdit ? '编辑分销商' : '新增分销商'" width="500px" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="formRules" label-width="100px">
        <el-form-item label="用户ID" prop="userId">
          <el-input-number v-model="form.userId" :min="1" :disabled="isEdit" controls-position="right" style="width:100%" />
        </el-form-item>
        <el-form-item label="分销等级" prop="level">
          <el-select v-model="form.level">
            <el-option label="Lv.1 初级" :value="1" />
            <el-option label="Lv.2 中级" :value="2" />
            <el-option label="Lv.3 高级" :value="3" />
          </el-select>
        </el-form-item>
        <el-form-item label="上级分销商ID">
          <el-input-number v-model="form.parentUserId" :min="0" controls-position="right" style="width:100%" placeholder="留空表示无上级" />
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
          {{ isEdit ? '保存' : '创建' }}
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
  getDistributionMerchants, createDistributionMerchant, updateDistributionMerchant,
  deleteDistributionMerchant, type DistributionMerchant,
} from '@/api'
import dayjs from 'dayjs'

const loading = ref(false)
const tableData = ref<DistributionMerchant[]>([])
const searchForm = reactive({ status: '' })
const pagination = reactive({ page: 1, pageSize: 20, total: 0 })

const formVisible = ref(false)
const isEdit = ref(false)
const submitting = ref(false)
const formRef = ref<FormInstance>()
const form = reactive({
  id: 0, userId: 0, level: 1, status: 'active', parentUserId: 0,
})

const formRules: FormRules = {
  userId: [{ required: true, message: '请输入用户ID', trigger: 'blur' }],
}

async function fetchData() {
  loading.value = true
  try {
    const res = await getDistributionMerchants({
      status: searchForm.status || undefined,
      page: pagination.page, pageSize: pagination.pageSize,
    })
    tableData.value = res.list
    pagination.total = res.pagination.total
  } catch (e: any) {
    ElMessage.error(e.message || '获取数据失败')
  } finally { loading.value = false }
}

function handleSearch() { pagination.page = 1; fetchData() }
function handleReset() { searchForm.status = ''; handleSearch() }
function handleSizeChange(s: number) { pagination.pageSize = s; pagination.page = 1; fetchData() }
function handlePageChange(p: number) { pagination.page = p; fetchData() }

function handleCreate() {
  isEdit.value = false; form.id = 0; form.userId = 0; form.level = 1; form.status = 'active'; form.parentUserId = 0
  formVisible.value = true
}
function handleEdit(row: DistributionMerchant) {
  isEdit.value = true; form.id = row.id; form.userId = row.userId; form.level = row.level
  form.status = row.status; form.parentUserId = row.parentUserId || 0
  formVisible.value = true
}

async function handleSubmit() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  submitting.value = true
  try {
    if (isEdit.value) {
      await updateDistributionMerchant(form.id, {
        level: form.level, status: form.status,
        parentUserId: form.parentUserId > 0 ? form.parentUserId : null,
      })
      ElMessage.success('更新成功')
    } else {
      await createDistributionMerchant({
        userId: form.userId, level: form.level,
        parentUserId: form.parentUserId > 0 ? form.parentUserId : undefined,
      })
      ElMessage.success('创建成功')
    }
    formVisible.value = false; await fetchData()
  } catch (e: any) { ElMessage.error(e.message || '操作失败') }
  finally { submitting.value = false }
}

async function handleDelete(row: DistributionMerchant) {
  try {
    await ElMessageBox.confirm(`确定删除「${row.nickname}」吗？`, '确认', { type: 'warning' })
    await deleteDistributionMerchant(row.id)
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
</style>
