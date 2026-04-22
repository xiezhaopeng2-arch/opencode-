<template>
  <div class="page-container">
    <!-- 操作按钮 -->
    <div class="table-actions mb-20">
      <el-button type="primary" @click="handleCreate">
        <el-icon><Plus /></el-icon>
        新增优惠券模板
      </el-button>
    </div>

    <!-- 优惠券模板列表 -->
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
      <el-table-column prop="usedCount" label="已使用" width="100" />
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
          <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
          <el-button type="success" link @click="handleGrant(row)">发放</el-button>
          <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页 -->
    <div class="pagination-container">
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

    <!-- 创建优惠券模板表单 -->
    <el-dialog v-model="createFormVisible" title="创建优惠券模板" width="600px">
      <el-form ref="createFormRef" :model="createFormData" :rules="createRules" label-width="120px">
        <el-form-item label="模板名称" prop="name">
          <el-input v-model="createFormData.name" autocomplete="off" />
        </el-form-item>
        
        <el-form-item label="优惠类型" prop="type">
          <el-select v-model="createFormData.type">
            <el-option
              v-for="item in discountTypeOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        
        <el-form-item label="优惠值" prop="value">
          <el-input v-model="createFormData.value" type="number" autocomplete="off" />
        </el-form-item>
        
        <el-form-item label="最低消费金额" prop="minAmount">
          <el-input v-model="createFormData.minAmount" type="number" autocomplete="off" />
        </el-form-item>
        
        <el-form-item label="发放总数" prop="totalCount">
          <el-input v-model="createFormData.totalCount" type="number" autocomplete="off" />
        </el-form-item>
        
        <el-form-item label="开始时间" prop="startTime">
          <el-date-picker
            v-model="createFormData.startTime"
            type="datetime"
            placeholder="选择开始时间"
          />
        </el-form-item>
        
        <el-form-item label="结束时间" prop="endTime">
          <el-date-picker
            v-model="createFormData.endTime"
            type="datetime"
            placeholder="选择结束时间"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createFormVisible = false">取消</el-button>
        <el-button
          type="primary"
          @click="handleCreateSubmit(createFormRef)"
          :loading="loading"
        >
          确定
        </el-button>
      </template>
    </el-dialog>

    <!-- 编辑优惠券模板表单 -->
    <el-dialog v-model="editFormVisible" title="编辑优惠券模板" width="600px">
      <el-form ref="editFormRef" :model="editFormData" :rules="editRules" label-width="120px">
        <el-form-item label="模板名称" prop="name">
          <el-input v-model="editFormData.name" autocomplete="off" />
        </el-form-item>
        
        <el-form-item label="优惠类型" prop="type">
          <el-select v-model="editFormData.type">
            <el-option
              v-for="item in discountTypeOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        
        <el-form-item label="优惠值" prop="value">
          <el-input v-model="editFormData.value" type="number" autocomplete="off" />
        </el-form-item>
        
        <el-form-item label="最低消费金额" prop="minAmount">
          <el-input v-model="editFormData.minAmount" type="number" autocomplete="off" />
        </el-form-item>
        
        <el-form-item label="发放总数" prop="totalCount">
          <el-input v-model="editFormData.totalCount" type="number" autocomplete="off" />
        </el-form-item>
        
        <el-form-item label="开始时间" prop="startTime">
          <el-date-picker
            v-model="editFormData.startTime"
            type="datetime"
            placeholder="选择开始时间"
          />
        </el-form-item>
        
        <el-form-item label="结束时间" prop="endTime">
          <el-date-picker
            v-model="editFormData.endTime"
            type="datetime"
            placeholder="选择结束时间"
          />
        </el-form-item>
        
        <el-form-item label="状态" prop="status">
          <el-select v-model="editFormData.status">
            <el-option label="启用" value="active" />
            <el-option label="禁用" value="inactive" />
            <el-option label="过期" value="expired" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editFormVisible = false">取消</el-button>
        <el-button
          type="primary"
          @click="handleEditSubmit(editFormRef)"
          :loading="loading"
        >
          确定
        </el-button>
      </template>
    </el-dialog>

    <!-- 发放优惠券表单 -->
    <el-dialog v-model="grantFormVisible" title="发放优惠券" width="500px">
      <el-form ref="grantFormRef" :model="grantFormData" :rules="grantRules" label-width="120px">
        <el-form-item label="用户ID列表" prop="userIds">
          <el-input
            v-model="grantFormData.userIdsText"
            type="textarea"
            :rows="4"
            placeholder="请输入用户ID，多个用逗号分隔"
          />
        </el-form-item>
        
        <el-form-item label="发放数量" prop="count">
          <el-input v-model="grantFormData.count" type="number" autocomplete="off" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="grantFormVisible = false">取消</el-button>
        <el-button
          type="primary"
          @click="handleGrantSubmit(grantFormRef)"
          :loading="loading"
        >
          确定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import {
  getCouponTemplateList,
  createCouponTemplate,
  updateCouponTemplate,
  deleteCouponTemplate,
  batchGrantCoupons,
  type CouponTemplate,
  type CouponTemplateParams
} from '@/api/modules/marketing'
import { formatDateTime } from '@/utils/format'

const loading = ref(false)
const templateList = ref<CouponTemplate[]>([])
const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

// 创建表单
const createFormVisible = ref(false)
const createFormRef = ref<FormInstance>()
const createFormData = reactive({
  name: '',
  type: 'fixed',
  value: '',
  minAmount: '0',
  totalCount: '',
  startTime: '',
  endTime: ''
})

// 编辑表单
const editFormVisible = ref(false)
const editFormRef = ref<FormInstance>()
const editFormData = reactive({
  id: 0,
  name: '',
  type: 'fixed',
  value: '',
  minAmount: '0',
  totalCount: '',
  startTime: '',
  endTime: '',
  status: 'active'
})

// 发放表单
const grantFormVisible = ref(false)
const grantFormRef = ref<FormInstance>()
const grantFormData = reactive({
  templateId: 0,
  userIdsText: '',
  count: '1'
})

// 选项
const discountTypeOptions = [
  { label: '满减', value: 'fixed' },
  { label: '折扣', value: 'percentage' }
]

// 表单验证规则
const createRules: FormRules = {
  name: [{ required: true, message: '请输入模板名称', trigger: 'blur' }],
  type: [{ required: true, message: '请选择优惠类型', trigger: 'change' }],
  value: [{ required: true, message: '请输入优惠值', trigger: 'blur' }],
  totalCount: [{ required: true, message: '请输入发放总数', trigger: 'blur' }],
  startTime: [{ required: true, message: '请选择开始时间', trigger: 'change' }],
  endTime: [{ required: true, message: '请选择结束时间', trigger: 'change' }]
}

const editRules: FormRules = {
  name: [{ required: true, message: '请输入模板名称', trigger: 'blur' }],
  type: [{ required: true, message: '请选择优惠类型', trigger: 'change' }],
  value: [{ required: true, message: '请输入优惠值', trigger: 'blur' }],
  totalCount: [{ required: true, message: '请输入发放总数', trigger: 'blur' }],
  startTime: [{ required: true, message: '请选择开始时间', trigger: 'change' }],
  endTime: [{ required: true, message: '请选择结束时间', trigger: 'change' }]
}

const grantRules: FormRules = {
  userIdsText: [{ required: true, message: '请输入用户ID', trigger: 'blur' }],
  count: [{ required: true, message: '请输入发放数量', trigger: 'blur' }]
}

// 获取状态类型
const getStatusType = (status: string) => {
  switch (status) {
    case 'active':
      return 'success'
    case 'inactive':
      return 'warning'
    case 'expired':
      return 'danger'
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
      return '过期'
    default:
      return '未知'
  }
}

// 加载优惠券模板列表
const loadTemplateList = async () => {
  loading.value = true
  try {
    const params: CouponTemplateParams = {
      page: pagination.page,
      pageSize: pagination.pageSize
    }
    const res = await getCouponTemplateList(params)
    if (res.success) {
      templateList.value = res.data.list
      pagination.total = res.data.pagination.total
    }
  } catch (error) {
    console.error('加载优惠券模板列表失败:', error)
    ElMessage.error('加载优惠券模板列表失败')
  } finally {
    loading.value = false
  }
}

// 创建优惠券模板
const handleCreate = () => {
  createFormVisible.value = true
  // 重置表单
  Object.assign(createFormData, {
    name: '',
    type: 'fixed',
    value: '',
    minAmount: '0',
    totalCount: '',
    startTime: '',
    endTime: ''
  })
}

const handleCreateSubmit = async (formEl: FormInstance | undefined) => {
  if (!formEl) return
  await formEl.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        const data = {
          name: createFormData.name,
          type: createFormData.type,
          value: parseFloat(createFormData.value),
          minAmount: parseFloat(createFormData.minAmount),
          totalCount: parseInt(createFormData.totalCount),
          startTime: createFormData.startTime,
          endTime: createFormData.endTime
        }
        const res = await createCouponTemplate(data)
        if (res.success) {
          ElMessage.success('优惠券模板创建成功')
          createFormVisible.value = false
          loadTemplateList()
        } else {
          ElMessage.error(res.message || '创建失败')
        }
      } catch (error) {
        console.error('创建优惠券模板失败:', error)
        ElMessage.error('创建优惠券模板失败')
      } finally {
        loading.value = false
      }
    }
  })
}

// 编辑优惠券模板
const handleEdit = (row: CouponTemplate) => {
  editFormVisible.value = true
  Object.assign(editFormData, {
    id: row.id,
    name: row.name,
    type: row.type,
    value: row.value.toString(),
    minAmount: row.minAmount.toString(),
    totalCount: row.totalCount.toString(),
    startTime: row.startTime,
    endTime: row.endTime,
    status: row.status
  })
}

const handleEditSubmit = async (formEl: FormInstance | undefined) => {
  if (!formEl) return
  await formEl.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        const data = {
          name: editFormData.name,
          type: editFormData.type,
          value: parseFloat(editFormData.value),
          minAmount: parseFloat(editFormData.minAmount),
          totalCount: parseInt(editFormData.totalCount),
          startTime: editFormData.startTime,
          endTime: editFormData.endTime,
          status: editFormData.status
        }
        const res = await updateCouponTemplate(editFormData.id, data)
        if (res.success) {
          ElMessage.success('优惠券模板更新成功')
          editFormVisible.value = false
          loadTemplateList()
        } else {
          ElMessage.error(res.message || '更新失败')
        }
      } catch (error) {
        console.error('更新优惠券模板失败:', error)
        ElMessage.error('更新优惠券模板失败')
      } finally {
        loading.value = false
      }
    }
  })
}

// 删除优惠券模板
const handleDelete = (row: CouponTemplate) => {
  ElMessageBox.confirm(
    `确定要删除优惠券模板 "${row.name}" 吗？`,
    '删除确认',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(async () => {
    loading.value = true
    try {
      const res = await deleteCouponTemplate(row.id)
      if (res.success) {
        ElMessage.success('优惠券模板删除成功')
        loadTemplateList()
      } else {
        ElMessage.error(res.message || '删除失败')
      }
    } catch (error) {
      console.error('删除优惠券模板失败:', error)
      ElMessage.error('删除优惠券模板失败')
    } finally {
      loading.value = false
    }
  }).catch(() => {
    // 取消删除
  })
}

// 发放优惠券
const handleGrant = (row: CouponTemplate) => {
  grantFormVisible.value = true
  grantFormData.templateId = row.id
  grantFormData.userIdsText = ''
  grantFormData.count = '1'
}

const handleGrantSubmit = async (formEl: FormInstance | undefined) => {
  if (!formEl) return
  await formEl.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        // 解析用户ID列表
        const userIds = grantFormData.userIdsText
          .split(',')
          .map(id => parseInt(id.trim()))
          .filter(id => !isNaN(id))
        
        if (userIds.length === 0) {
          ElMessage.error('请输入有效的用户ID')
          return
        }

        const data = {
          templateId: grantFormData.templateId,
          userIds,
          count: parseInt(grantFormData.count)
        }
        const res = await batchGrantCoupons(data)
        if (res.success) {
          ElMessage.success('优惠券发放成功')
          grantFormVisible.value = false
          loadTemplateList()
        } else {
          ElMessage.error(res.message || '发放失败')
        }
      } catch (error) {
        console.error('发放优惠券失败:', error)
        ElMessage.error('发放优惠券失败')
      } finally {
        loading.value = false
      }
    }
  })
}

// 分页处理
const handleSizeChange = () => {
  pagination.page = 1
  loadTemplateList()
}

const handlePageChange = () => {
  loadTemplateList()
}

// 初始化
onMounted(() => {
  loadTemplateList()
})
</script>

<style scoped>
.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>