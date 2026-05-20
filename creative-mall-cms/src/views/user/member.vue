<template>
  <div class="page-container">
    <!-- 统计卡片 -->
    <el-row :gutter="20" class="mb-20" v-if="stats">
      <el-col :span="8">
        <el-card shadow="hover">
          <template #header><span>等级概况</span></template>
          <div class="stat-item">
            <span class="stat-label">等级总数</span>
            <span class="stat-value">{{ stats.levelCount }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">启用数</span>
            <span class="stat-value success">{{ stats.activeLevelCount }}</span>
          </div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="hover">
          <template #header><span>用户积分概况</span></template>
          <div class="stat-item">
            <span class="stat-label">有积分用户数</span>
            <span class="stat-value">{{ stats.totalUsersWithPoints }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">平均总积分</span>
            <span class="stat-value">{{ stats.avgTotalPoints }}</span>
          </div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="hover">
          <template #header><span>积分极值</span></template>
          <div class="stat-item">
            <span class="stat-label">平均可用积分</span>
            <span class="stat-value">{{ stats.avgAvailablePoints }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">最高积分</span>
            <span class="stat-value warning">{{ stats.maxTotalPoints }}</span>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 搜索表单 -->
    <el-card class="mb-20">
      <el-form :inline="true" :model="searchForm">
        <el-form-item label="等级名称">
          <el-input v-model="searchForm.keyword" placeholder="请输入等级名称" clearable />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="全部状态" clearable>
            <el-option label="启用" :value="1" />
            <el-option label="禁用" :value="0" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 操作按钮 -->
    <div class="table-actions mb-20">
      <el-button type="primary" @click="handleCreate">
        <el-icon><Plus /></el-icon>
        新增会员等级
      </el-button>
    </div>

    <!-- 数据表格 -->
    <el-card>
      <el-table :data="tableData" v-loading="loading" border stripe>
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column label="图标" width="80">
          <template #default="{ row }">
            <el-avatar v-if="row.icon" :size="40" :src="row.icon" shape="square" />
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="name" label="等级名称" min-width="120" />
        <el-table-column label="折扣" width="80" align="center">
          <template #default="{ row }">
            <el-tag>{{ row.discount }}%</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="积分范围" width="160" align="center">
          <template #default="{ row }">
            {{ row.minPoints }} ~ {{ row.maxPoints || '无上限' }}
          </template>
        </el-table-column>
        <el-table-column label="权益" min-width="200">
          <template #default="{ row }">
            <template v-if="row.benefits">
              <el-tag
                v-for="(b, idx) in parseBenefits(row.benefits)"
                :key="idx"
                size="small"
                class="mr-5"
              >
                {{ b }}
              </el-tag>
            </template>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="sort" label="排序" width="80" align="center" />
        <el-table-column label="状态" width="90" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'">
              {{ row.status === 1 ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="170">
          <template #default="{ row }">
            {{ dayjs(row.createdAt).format('YYYY-MM-DD HH:mm') }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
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

    <!-- 新增/编辑对话框 -->
    <el-dialog
      v-model="formVisible"
      :title="isEdit ? '编辑会员等级' : '新增会员等级'"
      width="560px"
      destroy-on-close
    >
      <el-form ref="formRef" :model="form" :rules="formRules" label-width="100px">
        <el-form-item label="等级名称" prop="name">
          <el-input v-model="form.name" placeholder="如：普通会员、黄金会员" maxlength="20" show-word-limit />
        </el-form-item>
        <el-form-item label="折扣(%)" prop="discount">
          <el-input-number v-model="form.discount" :min="0" :max="100" style="width: 200px" />
          <span class="form-tip ml-10">100 = 原价，90 = 9折</span>
        </el-form-item>
        <el-form-item label="最低积分" prop="minPoints">
          <el-input-number v-model="form.minPoints" :min="0" :step="100" style="width: 200px" />
        </el-form-item>
        <el-form-item label="最高积分" prop="maxPoints">
          <el-input-number v-model="form.maxPoints" :min="0" :step="100" style="width: 200px" />
          <span class="form-tip ml-10">0 = 无上限</span>
        </el-form-item>
        <el-form-item label="权益描述" prop="benefits">
          <el-input
            v-model="form.benefits"
            type="textarea"
            :rows="3"
            placeholder='JSON格式，如：["9折优惠","包邮","专属客服"]'
          />
        </el-form-item>
        <el-form-item label="图标" prop="icon">
          <el-input v-model="form.icon" placeholder="图标URL，可选" />
        </el-form-item>
        <el-form-item label="排序" prop="sort">
          <el-input-number v-model="form.sort" :min="0" :max="9999" style="width: 200px" />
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
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import {
  getMemberLevels,
  createMemberLevel,
  updateMemberLevel,
  deleteMemberLevel,
  getMemberStats,
  type MemberLevel,
  type MemberStats,
} from '@/api'
import dayjs from 'dayjs'

const loading = ref(false)
const tableData = ref<MemberLevel[]>([])
const stats = ref<MemberStats | null>(null)

const searchForm = reactive({
  keyword: '',
  status: undefined as number | undefined,
})

const pagination = reactive({
  page: 1,
  pageSize: 20,
  total: 0,
})

// 解析权益JSON
function parseBenefits(benefits: string): string[] {
  try {
    const arr = JSON.parse(benefits)
    return Array.isArray(arr) ? arr : [benefits]
  } catch {
    return [benefits]
  }
}

// 获取数据
async function fetchData() {
  loading.value = true
  try {
    const res = await getMemberLevels({
      keyword: searchForm.keyword || undefined,
      status: searchForm.status,
      page: pagination.page,
      pageSize: pagination.pageSize,
    })
    tableData.value = res.list
    pagination.total = res.pagination.total
  } catch (e: any) {
    ElMessage.error(e.message || '获取数据失败')
  } finally {
    loading.value = false
  }
}

// 获取统计
async function fetchStats() {
  try {
    stats.value = await getMemberStats()
  } catch {
    // 获取统计失败不阻塞主流程
  }
}

// 搜索/重置/分页
function handleSearch() { pagination.page = 1; fetchData() }
function handleReset() { searchForm.keyword = ''; searchForm.status = undefined; handleSearch() }
function handleSizeChange(size: number) { pagination.pageSize = size; pagination.page = 1; fetchData() }
function handlePageChange(page: number) { pagination.page = page; fetchData() }

// 表单
const formVisible = ref(false)
const isEdit = ref(false)
const submitting = ref(false)
const formRef = ref<FormInstance>()
const form = reactive({
  id: 0,
  name: '',
  discount: 100,
  minPoints: 0,
  maxPoints: 0,
  benefits: '',
  icon: '',
  sort: 0,
  status: 1,
})

const formRules: FormRules = {
  name: [{ required: true, message: '请输入等级名称', trigger: 'blur' }],
}

function handleCreate() {
  isEdit.value = false
  form.id = 0
  form.name = ''
  form.discount = 100
  form.minPoints = 0
  form.maxPoints = 0
  form.benefits = ''
  form.icon = ''
  form.sort = 0
  form.status = 1
  formVisible.value = true
}

function handleEdit(row: MemberLevel) {
  isEdit.value = true
  form.id = row.id
  form.name = row.name
  form.discount = row.discount
  form.minPoints = row.minPoints
  form.maxPoints = row.maxPoints
  form.benefits = row.benefits || ''
  form.icon = row.icon || ''
  form.sort = row.sort
  form.status = row.status
  formVisible.value = true
}

async function handleSubmit() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  submitting.value = true
  try {
    const data = {
      name: form.name.trim(),
      discount: form.discount,
      minPoints: form.minPoints,
      maxPoints: form.maxPoints,
      benefits: form.benefits || undefined,
      icon: form.icon || undefined,
      sort: form.sort,
      status: form.status,
    }
    if (isEdit.value) {
      await updateMemberLevel(form.id, data)
      ElMessage.success('会员等级更新成功')
    } else {
      await createMemberLevel(data)
      ElMessage.success('会员等级创建成功')
    }
    formVisible.value = false
    await fetchData()
    await fetchStats()
  } catch (e: any) {
    ElMessage.error(e.message || '操作失败')
  } finally {
    submitting.value = false
  }
}

async function handleDelete(row: MemberLevel) {
  try {
    await ElMessageBox.confirm(
      `确定要删除会员等级「${row.name}」吗？删除后不可恢复。`,
      '删除确认',
      { confirmButtonText: '确定删除', cancelButtonText: '取消', type: 'warning' },
    )
    await deleteMemberLevel(row.id)
    ElMessage.success('会员等级已删除')
    await fetchData()
    await fetchStats()
  } catch (e: any) {
    if (e !== 'cancel') {
      ElMessage.error(e.message || '删除失败')
    }
  }
}

onMounted(() => {
  fetchData()
  fetchStats()
})
</script>

<style scoped>
.page-container {
  padding: 20px;
}

.table-actions {
  display: flex;
  justify-content: flex-start;
}

.pagination-wrapper {
  display: flex;
  justify-content: flex-end;
}

.stat-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  font-size: 14px;
}

.stat-label {
  color: #909399;
}

.stat-value {
  font-size: 20px;
  font-weight: bold;
  color: #303133;
}

.stat-value.success { color: #67c23a; }
.stat-value.warning { color: #e6a23c; }

.form-tip {
  font-size: 12px;
  color: #909399;
}

.text-muted {
  color: #c0c4cc;
}

.mb-20 { margin-bottom: 20px; }
.mt-20 { margin-top: 20px; }
.ml-10 { margin-left: 10px; }
.mr-5 { margin-right: 5px; }
</style>
