<template>
  <div class="page-container">
    <!-- Tab 切换 -->
    <el-tabs v-model="activeTab" type="border-card" @tab-change="handleTabChange">
      <!-- 管理员列表 Tab -->
      <el-tab-pane label="管理员列表" name="admins">
        <!-- 搜索 -->
        <el-card class="mb-20">
          <el-form :inline="true" :model="searchForm">
            <el-form-item label="用户名/昵称">
              <el-input v-model="searchForm.keyword" placeholder="请输入" clearable />
            </el-form-item>
            <el-form-item label="角色">
              <el-select v-model="searchForm.role" placeholder="全部角色" clearable>
                <el-option label="超级管理员" value="super_admin" />
                <el-option label="管理员" value="admin" />
                <el-option label="编辑" value="editor" />
              </el-select>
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
            新增管理员
          </el-button>
        </div>

        <!-- 表格 -->
        <el-card>
          <el-table :data="tableData" v-loading="loading" border stripe>
            <el-table-column prop="id" label="ID" width="70" />
            <el-table-column prop="username" label="用户名" width="130" />
            <el-table-column prop="nickname" label="昵称" min-width="120">
              <template #default="{ row }">
                {{ row.nickname || '-' }}
              </template>
            </el-table-column>
            <el-table-column label="角色" width="130" align="center">
              <template #default="{ row }">
                <el-tag :type="roleTagType(row.role)">{{ roleLabel(row.role) }}</el-tag>
              </template>
            </el-table-column>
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
            <el-table-column label="操作" width="220" fixed="right">
              <template #default="{ row }">
                <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
                <el-button
                  :type="row.status === 1 ? 'warning' : 'success'"
                  link
                  @click="handleToggleStatus(row)"
                >
                  {{ row.status === 1 ? '禁用' : '启用' }}
                </el-button>
                <el-button
                  type="danger"
                  link
                  :disabled="row.id === currentAdminId"
                  @click="handleDelete(row)"
                >
                  删除
                </el-button>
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
      </el-tab-pane>

      <!-- 操作日志 Tab -->
      <el-tab-pane label="操作日志" name="logs">
        <el-card class="mb-20">
          <el-form :inline="true" :model="logSearchForm">
            <el-form-item label="操作类型">
              <el-select v-model="logSearchForm.action" placeholder="全部" clearable>
                <el-option label="创建" value="create" />
                <el-option label="更新" value="update" />
                <el-option label="删除" value="delete" />
                <el-option label="登录" value="login" />
                <el-option label="登出" value="logout" />
              </el-select>
            </el-form-item>
            <el-form-item label="操作资源">
              <el-select v-model="logSearchForm.resource" placeholder="全部" clearable>
                <el-option label="管理员" value="admin" />
                <el-option label="会员等级" value="member_level" />
                <el-option label="SKU" value="sku" />
                <el-option label="分类" value="category" />
                <el-option label="轮播图" value="banner" />
                <el-option label="商品" value="product" />
                <el-option label="订单" value="order" />
              </el-select>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="handleLogSearch">搜索</el-button>
              <el-button @click="handleLogReset">重置</el-button>
            </el-form-item>
          </el-form>
        </el-card>

        <el-card>
          <el-table :data="logTableData" v-loading="logLoading" border stripe max-height="600">
            <el-table-column prop="id" label="ID" width="70" />
            <el-table-column prop="adminName" label="操作人" width="120">
              <template #default="{ row }">
                {{ row.adminName || `ID:${row.adminId}` }}
              </template>
            </el-table-column>
            <el-table-column label="操作" width="90" align="center">
              <template #default="{ row }">
                <el-tag :type="actionTagType(row.action)" size="small">{{ row.action }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="resource" label="资源" width="110" />
            <el-table-column prop="resourceId" label="资源ID" width="80" align="center" />
            <el-table-column label="详情" min-width="200">
              <template #default="{ row }">
                <el-popover
                  v-if="row.details"
                  placement="left"
                  :width="300"
                  trigger="click"
                >
                  <template #reference>
                    <el-button type="primary" link size="small">查看详情</el-button>
                  </template>
                  <pre class="log-details">{{ formatJson(row.details) }}</pre>
                </el-popover>
                <span v-else class="text-muted">-</span>
              </template>
            </el-table-column>
            <el-table-column prop="ip" label="IP" width="130" />
            <el-table-column prop="createdAt" label="操作时间" width="170">
              <template #default="{ row }">
                {{ dayjs(row.createdAt).format('YYYY-MM-DD HH:mm:ss') }}
              </template>
            </el-table-column>
          </el-table>

          <div class="pagination-wrapper mt-20">
            <el-pagination
              v-model:current-page="logPagination.page"
              v-model:page-size="logPagination.pageSize"
              :page-sizes="[10, 20, 50]"
              :total="logPagination.total"
              layout="total, sizes, prev, pager, next, jumper"
              @size-change="handleLogSizeChange"
              @current-change="handleLogPageChange"
            />
          </div>
        </el-card>
      </el-tab-pane>
    </el-tabs>

    <!-- 新增/编辑管理员对话框 -->
    <el-dialog
      v-model="formVisible"
      :title="isEdit ? '编辑管理员' : '新增管理员'"
      width="500px"
      destroy-on-close
    >
      <el-form ref="formRef" :model="form" :rules="formRules" label-width="80px">
        <el-form-item label="用户名" prop="username">
          <el-input
            v-model="form.username"
            placeholder="请输入用户名"
            :disabled="isEdit"
            maxlength="20"
            show-word-limit
          />
          <span v-if="isEdit" class="form-tip">用户名不可修改</span>
        </el-form-item>
        <el-form-item label="昵称" prop="nickname">
          <el-input v-model="form.nickname" placeholder="请输入昵称" maxlength="20" />
        </el-form-item>
        <el-form-item
          :label="isEdit ? '新密码' : '密码'"
          prop="password"
        >
          <el-input
            v-model="form.password"
            type="password"
            :placeholder="isEdit ? '留空则不修改密码' : '请输入密码'"
            show-password
            maxlength="30"
          />
        </el-form-item>
        <el-form-item label="角色" prop="role">
          <el-select v-model="form.role" placeholder="请选择角色">
            <el-option label="超级管理员" value="super_admin" />
            <el-option label="管理员" value="admin" />
            <el-option label="编辑" value="editor" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="isEdit" label="状态" prop="status">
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
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import {
  getAdminList,
  createAdmin,
  updateAdmin,
  deleteAdmin,
  getOperationLogs,
  getAdminInfo,
  type AdminUser,
  type OperationLog,
} from '@/api'
import dayjs from 'dayjs'

// 当前登录管理员ID
const currentAdminId = ref(0)

// ==================== 管理员列表 ====================
const activeTab = ref('admins')
const loading = ref(false)
const tableData = ref<AdminUser[]>([])

const searchForm = reactive({
  keyword: '',
  role: '' as string,
  status: undefined as number | undefined,
})

const pagination = reactive({
  page: 1,
  pageSize: 20,
  total: 0,
})

// 角色显示
function roleLabel(role: string) {
  const map: Record<string, string> = { super_admin: '超级管理员', admin: '管理员', editor: '编辑' }
  return map[role] || role
}

function roleTagType(role: string): 'danger' | 'warning' | 'info' {
  const map: Record<string, 'danger' | 'warning' | 'info'> = { super_admin: 'danger', admin: 'warning', editor: 'info' }
  return map[role] || 'info'
}

// 获取管理员列表
async function fetchAdmins() {
  loading.value = true
  try {
    const res = await getAdminList({
      keyword: searchForm.keyword || undefined,
      role: searchForm.role || undefined,
      status: searchForm.status,
      page: pagination.page,
      pageSize: pagination.pageSize,
    })
    tableData.value = res.list
    pagination.total = res.pagination.total
  } catch (e: any) {
    ElMessage.error(e.message || '获取管理员列表失败')
  } finally {
    loading.value = false
  }
}

function handleSearch() { pagination.page = 1; fetchAdmins() }
function handleReset() { searchForm.keyword = ''; searchForm.role = ''; searchForm.status = undefined; handleSearch() }
function handleSizeChange(size: number) { pagination.pageSize = size; pagination.page = 1; fetchAdmins() }
function handlePageChange(page: number) { pagination.page = page; fetchAdmins() }

// 表单
const formVisible = ref(false)
const isEdit = ref(false)
const submitting = ref(false)
const formRef = ref<FormInstance>()
const form = reactive({
  id: 0,
  username: '',
  password: '',
  nickname: '',
  role: 'admin' as string,
  status: 1,
})

const formRules = computed<FormRules>(() => ({
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [
    {
      required: !isEdit.value,
      message: '请输入密码',
      trigger: 'blur',
    },
    {
      validator: (_rule: any, value: string, callback: any) => {
        if (isEdit.value && !value) return callback() // 编辑时允许不填
        if (!isEdit.value && !value) return callback(new Error('请输入密码'))
        if (value && value.length < 6) return callback(new Error('密码长度不能少于6位'))
        callback()
      },
      trigger: 'blur',
    },
  ],
}))

function handleCreate() {
  isEdit.value = false
  form.id = 0
  form.username = ''
  form.password = ''
  form.nickname = ''
  form.role = 'admin'
  form.status = 1
  formVisible.value = true
}

function handleEdit(row: AdminUser) {
  isEdit.value = true
  form.id = row.id
  form.username = row.username
  form.password = ''
  form.nickname = row.nickname || ''
  form.role = row.role
  form.status = row.status
  formVisible.value = true
}

async function handleSubmit() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  submitting.value = true
  try {
    if (isEdit.value) {
      const data: any = { nickname: form.nickname || undefined, role: form.role, status: form.status }
      if (form.password) data.password = form.password
      await updateAdmin(form.id, data)
      ElMessage.success('管理员信息更新成功')
    } else {
      await createAdmin({
        username: form.username.trim(),
        password: form.password,
        nickname: form.nickname || undefined,
        role: form.role,
      })
      ElMessage.success('管理员创建成功')
    }
    formVisible.value = false
    await fetchAdmins()
  } catch (e: any) {
    ElMessage.error(e.message || '操作失败')
  } finally {
    submitting.value = false
  }
}

// 切换状态
async function handleToggleStatus(row: AdminUser) {
  const action = row.status === 1 ? '禁用' : '启用'
  try {
    await ElMessageBox.confirm(`确定要${action}管理员「${row.username}」吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
    await updateAdmin(row.id, { status: row.status === 1 ? 0 : 1 })
    row.status = row.status === 1 ? 0 : 1
    ElMessage.success(`${action}成功`)
  } catch {
    // 取消操作
  }
}

// 删除
async function handleDelete(row: AdminUser) {
  if (row.id === currentAdminId.value) {
    ElMessage.warning('不能删除自己的账号')
    return
  }
  try {
    await ElMessageBox.confirm(
      `确定要删除管理员「${row.username}」吗？此操作不可恢复。`,
      '删除确认',
      { confirmButtonText: '确定删除', cancelButtonText: '取消', type: 'warning' },
    )
    await deleteAdmin(row.id)
    ElMessage.success('管理员已删除')
    await fetchAdmins()
  } catch (e: any) {
    if (e !== 'cancel') {
      ElMessage.error(e.message || '删除失败')
    }
  }
}

// ==================== 操作日志 ====================
const logLoading = ref(false)
const logTableData = ref<OperationLog[]>([])

const logSearchForm = reactive({
  action: '' as string,
  resource: '' as string,
})

const logPagination = reactive({
  page: 1,
  pageSize: 20,
  total: 0,
})

function actionTagType(action: string): 'success' | 'warning' | 'danger' | 'info' {
  const map: Record<string, 'success' | 'warning' | 'danger' | 'info'> = { create: 'success', update: 'warning', delete: 'danger', login: 'info', logout: 'info' }
  return map[action] || 'info'
}

function formatJson(str: string): string {
  try {
    return JSON.stringify(JSON.parse(str), null, 2)
  } catch {
    return str
  }
}

async function fetchLogs() {
  logLoading.value = true
  try {
    const res = await getOperationLogs({
      action: logSearchForm.action || undefined,
      resource: logSearchForm.resource || undefined,
      page: logPagination.page,
      pageSize: logPagination.pageSize,
    })
    logTableData.value = res.list
    logPagination.total = res.pagination.total
  } catch (e: any) {
    ElMessage.error(e.message || '获取操作日志失败')
  } finally {
    logLoading.value = false
  }
}

function handleLogSearch() { logPagination.page = 1; fetchLogs() }
function handleLogReset() { logSearchForm.action = ''; logSearchForm.resource = ''; handleLogSearch() }
function handleLogSizeChange(size: number) { logPagination.pageSize = size; logPagination.page = 1; fetchLogs() }
function handleLogPageChange(page: number) { logPagination.page = page; fetchLogs() }

// Tab切换
function handleTabChange(tab: string) {
  if (tab === 'admins') fetchAdmins()
  else if (tab === 'logs') fetchLogs()
}

// 获取当前登录管理员信息
async function fetchCurrentAdmin() {
  try {
    const info = await getAdminInfo()
    currentAdminId.value = info.id
  } catch {
    // 获取失败不影响主流程
  }
}

onMounted(() => {
  fetchCurrentAdmin()
  fetchAdmins()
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

.log-details {
  margin: 0;
  padding: 8px;
  background: #f5f7fa;
  border-radius: 4px;
  font-size: 12px;
  max-height: 300px;
  overflow-y: auto;
  white-space: pre-wrap;
  word-break: break-all;
}

.form-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
  display: block;
}

.text-muted {
  color: #c0c4cc;
}

.mb-20 { margin-bottom: 20px; }
.mt-20 { margin-top: 20px; }
</style>
