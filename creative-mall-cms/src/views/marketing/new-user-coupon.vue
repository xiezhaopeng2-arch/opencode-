<template>
  <div class="page-container">
    <!-- 操作按钮 -->
    <div class="table-actions mb-20">
      <el-button type="primary" @click="handleCreate">
        <el-icon><Plus /></el-icon>
        新增新人券模板
      </el-button>
      <el-button @click="handleRefresh">
        <el-icon><Refresh /></el-icon>
        刷新
      </el-button>
    </div>

    <!-- 新人券模板列表 -->
    <el-table :data="templateList" border v-loading="loading">
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="name" label="模板名称" width="200" />
      <el-table-column prop="type" label="优惠类型" width="120">
        <template #default="{ row }">
          <el-tag :type="row.type === 'fixed' ? 'success' : 'warning'">
            {{ row.type === 'fixed' ? '满减' : '折扣' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="value" label="优惠值" width="120">
        <template #default="{ row }">
          {{ row.type === 'fixed' ? `¥${row.value}` : `${row.value}%` }}
        </template>
      </el-table-column>
      <el-table-column prop="minAmount" label="最低消费" width="120">
        <template #default="{ row }">
          ¥{{ row.minAmount }}
        </template>
      </el-table-column>
      <el-table-column prop="totalCount" label="发放总数" width="100" />
      <el-table-column prop="usedCount" label="已发放" width="100" />
      <el-table-column prop="isNewUserCoupon" label="新人券" width="100">
        <template #default="{ row }">
          <el-tag :type="row.isNewUserCoupon ? 'danger' : 'info'">
            {{ row.isNewUserCoupon ? '是' : '否' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="weeklyLimit" label="每周限制" width="100" />
      <el-table-column prop="dailyLimit" label="每日限制" width="100" />
      <el-table-column prop="totalLimit" label="总量限制" width="100" />
      <el-table-column prop="status" label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="getStatusType(row.status)">
            {{ getStatusText(row.status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="startTime" label="开始时间" width="180">
        <template #default="{ row }">
          {{ formatDateTime(row.startTime) }}
        </template>
      </el-table-column>
      <el-table-column prop="endTime" label="结束时间" width="180">
        <template #default="{ row }">
          {{ formatDateTime(row.endTime) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="handleEdit(row)">
            编辑
          </el-button>
          <el-button type="success" link @click="handleIssue(row)" v-if="row.isNewUserCoupon">
            手动发放
          </el-button>
          <el-button type="danger" link @click="handleDelete(row)">
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页 -->
    <div class="pagination-wrapper">
      <el-pagination
        v-model:current-page="pagination.page"
        v-model:page-size="pagination.pageSize"
        :page-sizes="[10, 20, 50, 100]"
        :total="pagination.total"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handlePageChange"
      />
    </div>

    <!-- 新增/编辑对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogType === 'create' ? '新增新人券模板' : '编辑新人券模板'"
      width="800px"
      destroy-on-close
    >
      <el-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="120px"
      >
        <el-form-item label="模板名称" prop="name">
          <el-input v-model="formData.name" placeholder="请输入模板名称" />
        </el-form-item>
        
        <el-form-item label="优惠类型" prop="type">
          <el-radio-group v-model="formData.type">
            <el-radio value="fixed">满减</el-radio>
            <el-radio value="percentage">折扣</el-radio>
          </el-radio-group>
        </el-form-item>
        
        <el-form-item label="优惠值" prop="value">
          <el-input-number
            v-model="formData.value"
            :min="0"
            :precision="2"
            :step="1"
            placeholder="请输入优惠值"
          />
          <span class="form-tip" v-if="formData.type === 'fixed'">元</span>
          <span class="form-tip" v-else>%</span>
        </el-form-item>
        
        <el-form-item label="最低消费" prop="minAmount">
          <el-input-number
            v-model="formData.minAmount"
            :min="0"
            :precision="2"
            :step="10"
            placeholder="请输入最低消费金额"
          />
          <span class="form-tip">元</span>
        </el-form-item>
        
        <el-form-item label="发放总数" prop="totalCount">
          <el-input-number
            v-model="formData.totalCount"
            :min="1"
            :step="100"
            placeholder="请输入发放总数"
          />
        </el-form-item>
        
        <el-form-item label="有效期" prop="timeRange">
          <el-date-picker
            v-model="formData.timeRange"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            format="YYYY-MM-DD HH:mm:ss"
            value-format="YYYY-MM-DD HH:mm:ss"
          />
        </el-form-item>
        
        <el-form-item label="是否新人券" prop="isNewUserCoupon">
          <el-switch v-model="formData.isNewUserCoupon" />
          <span class="form-tip">开启后，新用户注册时自动发放此券</span>
        </el-form-item>
        
        <el-form-item label="每周领取限制" prop="weeklyLimit">
          <el-input-number
            v-model="formData.weeklyLimit"
            :min="0"
            :step="1"
            placeholder="0表示无限制"
          />
          <span class="form-tip">每个用户每周最多领取数量</span>
        </el-form-item>
        
        <el-form-item label="每日领取限制" prop="dailyLimit">
          <el-input-number
            v-model="formData.dailyLimit"
            :min="0"
            :step="1"
            placeholder="0表示无限制"
          />
          <span class="form-tip">每个用户每日最多领取数量</span>
        </el-form-item>
        
        <el-form-item label="总领取限制" prop="totalLimit">
          <el-input-number
            v-model="formData.totalLimit"
            :min="0"
            :step="1"
            placeholder="0表示无限制"
          />
          <span class="form-tip">每个用户总共最多领取数量</span>
        </el-form-item>
        
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="formData.status">
            <el-radio value="active">启用</el-radio>
            <el-radio value="inactive">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitting">
          确定
        </el-button>
      </template>
    </el-dialog>

    <!-- 手动发放对话框 -->
    <el-dialog
      v-model="issueDialogVisible"
      title="手动发放新人券"
      width="500px"
      destroy-on-close
    >
      <el-form
        ref="issueFormRef"
        :model="issueFormData"
        :rules="issueFormRules"
        label-width="100px"
      >
        <el-form-item label="用户ID" prop="userId">
          <el-input-number
            v-model="issueFormData.userId"
            :min="1"
            placeholder="请输入用户ID"
          />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="issueDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleIssueSubmit" :loading="issueSubmitting">
          确定发放
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { Plus, Refresh } from '@element-plus/icons-vue'
import {
  getCouponTemplateList,
  createCouponTemplate,
  updateCouponTemplate,
  deleteCouponTemplate,
  issueNewUserCoupons
} from '@/api/marketing'

interface TemplateItem {
  id: number
  name: string
  type: string
  value: number
  minAmount: number
  totalCount: number
  usedCount: number
  startTime: string
  endTime: string
  status: string
  isNewUserCoupon: boolean
  weeklyLimit: number
  dailyLimit: number
  totalLimit: number
}

const loading = ref(false)
const submitting = ref(false)
const issueSubmitting = ref(false)
const dialogVisible = ref(false)
const issueDialogVisible = ref(false)
const dialogType = ref<'create' | 'edit'>('create')
const templateList = ref<TemplateItem[]>([])
const formRef = ref<FormInstance>()
const issueFormRef = ref<FormInstance>()

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const formData = reactive({
  id: 0,
  name: '',
  type: 'fixed',
  value: 0,
  minAmount: 0,
  totalCount: 100,
  timeRange: [] as string[],
  isNewUserCoupon: true,
  weeklyLimit: 0,
  dailyLimit: 0,
  totalLimit: 0,
  status: 'active'
})

const issueFormData = reactive({
  userId: 0
})

const formRules: FormRules = {
  name: [
    { required: true, message: '请输入模板名称', trigger: 'blur' }
  ],
  type: [
    { required: true, message: '请选择优惠类型', trigger: 'change' }
  ],
  value: [
    { required: true, message: '请输入优惠值', trigger: 'blur' }
  ],
  minAmount: [
    { required: true, message: '请输入最低消费金额', trigger: 'blur' }
  ],
  totalCount: [
    { required: true, message: '请输入发放总数', trigger: 'blur' }
  ],
  timeRange: [
    { required: true, message: '请选择有效期', trigger: 'change' }
  ]
}

const issueFormRules: FormRules = {
  userId: [
    { required: true, message: '请输入用户ID', trigger: 'blur' }
  ]
}

// 获取模板列表
const fetchTemplateList = async () => {
  loading.value = true
  try {
    const res = await getCouponTemplateList({
      page: pagination.page,
      pageSize: pagination.pageSize
    })
    if (res.success) {
      templateList.value = res.data.list
      pagination.total = res.data.total
    }
  } catch (error) {
    console.error('获取模板列表失败:', error)
    ElMessage.error('获取模板列表失败')
  } finally {
    loading.value = false
  }
}

// 新增
const handleCreate = () => {
  dialogType.value = 'create'
  resetFormData()
  dialogVisible.value = true
}

// 编辑
const handleEdit = (row: TemplateItem) => {
  dialogType.value = 'edit'
  formData.id = row.id
  formData.name = row.name
  formData.type = row.type
  formData.value = row.value
  formData.minAmount = row.minAmount
  formData.totalCount = row.totalCount
  formData.timeRange = [row.startTime, row.endTime]
  formData.isNewUserCoupon = row.isNewUserCoupon
  formData.weeklyLimit = row.weeklyLimit
  formData.dailyLimit = row.dailyLimit
  formData.totalLimit = row.totalLimit
  formData.status = row.status
  dialogVisible.value = true
}

// 删除
const handleDelete = async (row: TemplateItem) => {
  try {
    await ElMessageBox.confirm('确定要删除该模板吗？', '提示', {
      type: 'warning'
    })
    
    const res = await deleteCouponTemplate(row.id)
    if (res.success) {
      ElMessage.success('删除成功')
      fetchTemplateList()
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除失败:', error)
      ElMessage.error('删除失败')
    }
  }
}

// 手动发放
const handleIssue = (row: TemplateItem) => {
  issueFormData.userId = 0
  issueDialogVisible.value = true
}

// 提交表单
const handleSubmit = async () => {
  if (!formRef.value) return
  
  try {
    await formRef.value.validate()
    submitting.value = true
    
    const data = {
      ...formData,
      startTime: formData.timeRange[0],
      endTime: formData.timeRange[1]
    }
    
    let res
    if (dialogType.value === 'create') {
      res = await createCouponTemplate(data)
    } else {
      res = await updateCouponTemplate(formData.id, data)
    }
    
    if (res.success) {
      ElMessage.success(dialogType.value === 'create' ? '创建成功' : '更新成功')
      dialogVisible.value = false
      fetchTemplateList()
    }
  } catch (error) {
    console.error('提交失败:', error)
    ElMessage.error('提交失败')
  } finally {
    submitting.value = false
  }
}

// 提交发放
const handleIssueSubmit = async () => {
  if (!issueFormRef.value) return
  
  try {
    await issueFormRef.value.validate()
    issueSubmitting.value = true
    
    const res = await issueNewUserCoupons(issueFormData.userId)
    if (res.success) {
      ElMessage.success('发放成功')
      issueDialogVisible.value = false
    }
  } catch (error) {
    console.error('发放失败:', error)
    ElMessage.error('发放失败')
  } finally {
    issueSubmitting.value = false
  }
}

// 重置表单数据
const resetFormData = () => {
  formData.id = 0
  formData.name = ''
  formData.type = 'fixed'
  formData.value = 0
  formData.minAmount = 0
  formData.totalCount = 100
  formData.timeRange = []
  formData.isNewUserCoupon = true
  formData.weeklyLimit = 0
  formData.dailyLimit = 0
  formData.totalLimit = 0
  formData.status = 'active'
}

// 刷新
const handleRefresh = () => {
  fetchTemplateList()
}

// 分页
const handleSizeChange = () => {
  pagination.page = 1
  fetchTemplateList()
}

const handlePageChange = () => {
  fetchTemplateList()
}

// 格式化日期时间
const formatDateTime = (dateStr: string) => {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

// 获取状态类型
const getStatusType = (status: string) => {
  switch (status) {
    case 'active':
      return 'success'
    case 'inactive':
      return 'warning'
    case 'expired':
      return 'info'
    default:
      return 'info'
  }
}

// 获取状态文本
const getStatusText = (status: string) => {
  switch (status) {
    case 'active':
      return '启用'
    case 'inactive':
      return '禁用'
    case 'expired':
      return '已过期'
    default:
      return status
  }
}

onMounted(() => {
  fetchTemplateList()
})
</script>

<style lang="scss" scoped>
.page-container {
  padding: 20px;
}

.table-actions {
  margin-bottom: 20px;
}

.pagination-wrapper {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.form-tip {
  margin-left: 10px;
  color: #909399;
  font-size: 12px;
}
</style>