<template>
  <div class="page-container">
    <!-- 操作按钮 -->
    <div class="table-actions mb-20">
      <el-button type="primary" @click="handleCreate">
        <el-icon><Plus /></el-icon>
        新增限制配置
      </el-button>
      <el-button @click="handleRefresh">
        <el-icon><Refresh /></el-icon>
        刷新
      </el-button>
    </div>

    <!-- 限制配置列表 -->
    <el-table :data="configList" border v-loading="loading">
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="templateId" label="模板ID" width="100" />
      <el-table-column prop="templateName" label="模板名称" width="200" />
      <el-table-column prop="weeklyLimit" label="每周限制" width="100">
        <template #default="{ row }">
          {{ row.weeklyLimit === 0 ? '无限制' : row.weeklyLimit }}
        </template>
      </el-table-column>
      <el-table-column prop="dailyLimit" label="每日限制" width="100">
        <template #default="{ row }">
          {{ row.dailyLimit === 0 ? '无限制' : row.dailyLimit }}
        </template>
      </el-table-column>
      <el-table-column prop="totalLimit" label="总量限制" width="100">
        <template #default="{ row }">
          {{ row.totalLimit === 0 ? '无限制' : row.totalLimit }}
        </template>
      </el-table-column>
      <el-table-column prop="resetDay" label="重置日" width="100">
        <template #default="{ row }">
          {{ getResetDayText(row.resetDay) }}
        </template>
      </el-table-column>
      <el-table-column prop="resetHour" label="重置时间" width="100">
        <template #default="{ row }">
          {{ row.resetHour }}:00
        </template>
      </el-table-column>
      <el-table-column prop="createdAt" label="创建时间" width="180">
        <template #default="{ row }">
          {{ formatDateTime(row.createdAt) }}
        </template>
      </el-table-column>
      <el-table-column prop="updatedAt" label="更新时间" width="180">
        <template #default="{ row }">
          {{ formatDateTime(row.updatedAt) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="150" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="handleEdit(row)">
            编辑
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
      :title="dialogType === 'create' ? '新增限制配置' : '编辑限制配置'"
      width="600px"
      destroy-on-close
    >
      <el-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="120px"
      >
        <el-form-item label="优惠券模板" prop="templateId">
          <el-select
            v-model="formData.templateId"
            placeholder="请选择优惠券模板"
            filterable
            :disabled="dialogType === 'edit'"
          >
            <el-option
              v-for="template in templateOptions"
              :key="template.id"
              :label="template.name"
              :value="template.id"
            />
          </el-select>
        </el-form-item>
        
        <el-form-item label="每周限制" prop="weeklyLimit">
          <el-input-number
            v-model="formData.weeklyLimit"
            :min="0"
            :step="1"
            placeholder="0表示无限制"
          />
          <span class="form-tip">每个用户每周最多领取数量</span>
        </el-form-item>
        
        <el-form-item label="每日限制" prop="dailyLimit">
          <el-input-number
            v-model="formData.dailyLimit"
            :min="0"
            :step="1"
            placeholder="0表示无限制"
          />
          <span class="form-tip">每个用户每日最多领取数量</span>
        </el-form-item>
        
        <el-form-item label="总量限制" prop="totalLimit">
          <el-input-number
            v-model="formData.totalLimit"
            :min="0"
            :step="1"
            placeholder="0表示无限制"
          />
          <span class="form-tip">每个用户总共最多领取数量</span>
        </el-form-item>
        
        <el-form-item label="每周重置日" prop="resetDay">
          <el-select v-model="formData.resetDay" placeholder="请选择重置日">
            <el-option :value="1" label="周一" />
            <el-option :value="2" label="周二" />
            <el-option :value="3" label="周三" />
            <el-option :value="4" label="周四" />
            <el-option :value="5" label="周五" />
            <el-option :value="6" label="周六" />
            <el-option :value="7" label="周日" />
          </el-select>
          <span class="form-tip">每周重置领取次数的日子</span>
        </el-form-item>
        
        <el-form-item label="重置时间" prop="resetHour">
          <el-input-number
            v-model="formData.resetHour"
            :min="0"
            :max="23"
            :step="1"
            placeholder="0-23"
          />
          <span class="form-tip">重置小时（0-23）</span>
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitting">
          确定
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
  getCouponLimitConfigList,
  createCouponLimitConfig,
  updateCouponLimitConfig,
  deleteCouponLimitConfig,
  getCouponTemplateList
} from '@/api/marketing'

interface ConfigItem {
  id: number
  templateId: number
  templateName: string
  weeklyLimit: number
  dailyLimit: number
  totalLimit: number
  resetDay: number
  resetHour: number
  createdAt: string
  updatedAt: string
}

interface TemplateOption {
  id: number
  name: string
}

const loading = ref(false)
const submitting = ref(false)
const dialogVisible = ref(false)
const dialogType = ref<'create' | 'edit'>('create')
const configList = ref<ConfigItem[]>([])
const templateOptions = ref<TemplateOption[]>([])
const formRef = ref<FormInstance>()

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const formData = reactive({
  id: 0,
  templateId: 0,
  weeklyLimit: 0,
  dailyLimit: 0,
  totalLimit: 0,
  resetDay: 1,
  resetHour: 0
})

const formRules: FormRules = {
  templateId: [
    { required: true, message: '请选择优惠券模板', trigger: 'change' }
  ],
  weeklyLimit: [
    { required: true, message: '请输入每周限制', trigger: 'blur' }
  ],
  dailyLimit: [
    { required: true, message: '请输入每日限制', trigger: 'blur' }
  ],
  totalLimit: [
    { required: true, message: '请输入总量限制', trigger: 'blur' }
  ],
  resetDay: [
    { required: true, message: '请选择重置日', trigger: 'change' }
  ],
  resetHour: [
    { required: true, message: '请输入重置时间', trigger: 'blur' }
  ]
}

// 获取配置列表
const fetchConfigList = async () => {
  loading.value = true
  try {
    const res = await getCouponLimitConfigList({
      page: pagination.page,
      pageSize: pagination.pageSize
    })
    if (res.success) {
      configList.value = res.data.list
      pagination.total = res.data.total
    }
  } catch (error) {
    console.error('获取配置列表失败:', error)
    ElMessage.error('获取配置列表失败')
  } finally {
    loading.value = false
  }
}

// 获取模板选项
const fetchTemplateOptions = async () => {
  try {
    const res = await getCouponTemplateList({
      page: 1,
      pageSize: 1000
    })
    if (res.success) {
      templateOptions.value = res.data.list.map((item: any) => ({
        id: item.id,
        name: item.name
      }))
    }
  } catch (error) {
    console.error('获取模板选项失败:', error)
  }
}

// 新增
const handleCreate = () => {
  dialogType.value = 'create'
  resetFormData()
  dialogVisible.value = true
}

// 编辑
const handleEdit = (row: ConfigItem) => {
  dialogType.value = 'edit'
  formData.id = row.id
  formData.templateId = row.templateId
  formData.weeklyLimit = row.weeklyLimit
  formData.dailyLimit = row.dailyLimit
  formData.totalLimit = row.totalLimit
  formData.resetDay = row.resetDay
  formData.resetHour = row.resetHour
  dialogVisible.value = true
}

// 删除
const handleDelete = async (row: ConfigItem) => {
  try {
    await ElMessageBox.confirm('确定要删除该配置吗？', '提示', {
      type: 'warning'
    })
    
    const res = await deleteCouponLimitConfig(row.id)
    if (res.success) {
      ElMessage.success('删除成功')
      fetchConfigList()
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除失败:', error)
      ElMessage.error('删除失败')
    }
  }
}

// 提交表单
const handleSubmit = async () => {
  if (!formRef.value) return
  
  try {
    await formRef.value.validate()
    submitting.value = true
    
    let res
    if (dialogType.value === 'create') {
      res = await createCouponLimitConfig(formData)
    } else {
      res = await updateCouponLimitConfig(formData.id, formData)
    }
    
    if (res.success) {
      ElMessage.success(dialogType.value === 'create' ? '创建成功' : '更新成功')
      dialogVisible.value = false
      fetchConfigList()
    }
  } catch (error) {
    console.error('提交失败:', error)
    ElMessage.error('提交失败')
  } finally {
    submitting.value = false
  }
}

// 重置表单数据
const resetFormData = () => {
  formData.id = 0
  formData.templateId = 0
  formData.weeklyLimit = 0
  formData.dailyLimit = 0
  formData.totalLimit = 0
  formData.resetDay = 1
  formData.resetHour = 0
}

// 刷新
const handleRefresh = () => {
  fetchConfigList()
}

// 分页
const handleSizeChange = () => {
  pagination.page = 1
  fetchConfigList()
}

const handlePageChange = () => {
  fetchConfigList()
}

// 格式化日期时间
const formatDateTime = (dateStr: string) => {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

// 获取重置日文本
const getResetDayText = (day: number) => {
  const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  return days[day] || ''
}

onMounted(() => {
  fetchConfigList()
  fetchTemplateOptions()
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