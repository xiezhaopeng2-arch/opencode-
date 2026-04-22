<template>
  <div class="page-container">
    <!-- 操作按钮 -->
    <div class="table-actions mb-20">
      <el-button type="primary" @click="handleCreate">
        <el-icon><Plus /></el-icon>
        新增积分规则
      </el-button>
    </div>

    <!-- 积分规则列表 -->
    <el-table :data="ruleList" border v-loading="loading">
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="ruleType" label="规则类型" width="120">
        <template #default="{ row }">
          <el-tag :type="getRuleTypeTag(row.ruleType)">
            {{ getRuleTypeText(row.ruleType) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="pointsValue" label="积分值" width="120" />
      <el-table-column prop="description" label="规则描述" />
      <el-table-column prop="isActive" label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="row.isActive ? 'success' : 'danger'">
            {{ row.isActive ? '启用' : '禁用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="createdAt" label="创建时间" width="180">
        <template #default="{ row }">
          {{ formatDateTime(row.createdAt) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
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

    <!-- 创建积分规则表单 -->
    <el-dialog v-model="createFormVisible" title="创建积分规则" width="500px">
      <el-form ref="createFormRef" :model="createFormData" :rules="createRules" label-width="120px">
        <el-form-item label="规则类型" prop="ruleType">
          <el-select v-model="createFormData.ruleType">
            <el-option
              v-for="item in ruleTypeOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        
        <el-form-item label="积分值" prop="pointsValue">
          <el-input v-model="createFormData.pointsValue" type="number" autocomplete="off" />
        </el-form-item>
        
        <el-form-item label="规则描述" prop="description">
          <el-input
            v-model="createFormData.description"
            type="textarea"
            :rows="3"
            placeholder="请输入规则描述"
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

    <!-- 编辑积分规则表单 -->
    <el-dialog v-model="editFormVisible" title="编辑积分规则" width="500px">
      <el-form ref="editFormRef" :model="editFormData" :rules="editRules" label-width="120px">
        <el-form-item label="规则类型" prop="ruleType">
          <el-select v-model="editFormData.ruleType">
            <el-option
              v-for="item in ruleTypeOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        
        <el-form-item label="积分值" prop="pointsValue">
          <el-input v-model="editFormData.pointsValue" type="number" autocomplete="off" />
        </el-form-item>
        
        <el-form-item label="规则描述" prop="description">
          <el-input
            v-model="editFormData.description"
            type="textarea"
            :rows="3"
            placeholder="请输入规则描述"
          />
        </el-form-item>
        
        <el-form-item label="状态" prop="isActive">
          <el-switch v-model="editFormData.isActive" />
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
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import {
  getPointsRuleList,
  createPointsRule,
  updatePointsRule,
  deletePointsRule,
  type PointsRule,
  type PointsRuleParams
} from '@/api/modules/marketing'
import { formatDateTime } from '@/utils/format'

const loading = ref(false)
const ruleList = ref<PointsRule[]>([])
const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

// 创建表单
const createFormVisible = ref(false)
const createFormRef = ref<FormInstance>()
const createFormData = reactive({
  ruleType: 'consume',
  pointsValue: '',
  description: ''
})

// 编辑表单
const editFormVisible = ref(false)
const editFormRef = ref<FormInstance>()
const editFormData = reactive({
  id: 0,
  ruleType: 'consume',
  pointsValue: '',
  description: '',
  isActive: true
})

// 选项
const ruleTypeOptions = [
  { label: '消费', value: 'consume' },
  { label: '签到', value: 'signin' },
  { label: '活动', value: 'activity' },
  { label: '其他', value: 'other' }
]

// 表单验证规则
const createRules: FormRules = {
  ruleType: [{ required: true, message: '请选择规则类型', trigger: 'change' }],
  pointsValue: [{ required: true, message: '请输入积分值', trigger: 'blur' }]
}

const editRules: FormRules = {
  ruleType: [{ required: true, message: '请选择规则类型', trigger: 'change' }],
  pointsValue: [{ required: true, message: '请输入积分值', trigger: 'blur' }]
}

// 获取规则类型标签
const getRuleTypeTag = (ruleType: string) => {
  switch (ruleType) {
    case 'consume':
      return 'success'
    case 'signin':
      return 'warning'
    case 'activity':
      return 'danger'
    default:
      return 'info'
  }
}

// 获取规则类型文本
const getRuleTypeText = (ruleType: string) => {
  switch (ruleType) {
    case 'consume':
      return '消费'
    case 'signin':
      return '签到'
    case 'activity':
      return '活动'
    default:
      return '其他'
  }
}

// 加载积分规则列表
const loadRuleList = async () => {
  loading.value = true
  try {
    const params: PointsRuleParams = {
      page: pagination.page,
      pageSize: pagination.pageSize
    }
    const res = await getPointsRuleList(params)
    if (res.success) {
      ruleList.value = res.data.list
      pagination.total = res.data.pagination.total
    }
  } catch (error) {
    console.error('加载积分规则列表失败:', error)
    ElMessage.error('加载积分规则列表失败')
  } finally {
    loading.value = false
  }
}

// 创建积分规则
const handleCreate = () => {
  createFormVisible.value = true
  // 重置表单
  Object.assign(createFormData, {
    ruleType: 'consume',
    pointsValue: '',
    description: ''
  })
}

const handleCreateSubmit = async (formEl: FormInstance | undefined) => {
  if (!formEl) return
  await formEl.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        const data = {
          ruleType: createFormData.ruleType,
          pointsValue: parseInt(createFormData.pointsValue),
          description: createFormData.description
        }
        const res = await createPointsRule(data)
        if (res.success) {
          ElMessage.success('积分规则创建成功')
          createFormVisible.value = false
          loadRuleList()
        } else {
          ElMessage.error(res.message || '创建失败')
        }
      } catch (error) {
        console.error('创建积分规则失败:', error)
        ElMessage.error('创建积分规则失败')
      } finally {
        loading.value = false
      }
    }
  })
}

// 编辑积分规则
const handleEdit = (row: PointsRule) => {
  editFormVisible.value = true
  Object.assign(editFormData, {
    id: row.id,
    ruleType: row.ruleType,
    pointsValue: row.pointsValue.toString(),
    description: row.description || '',
    isActive: row.isActive
  })
}

const handleEditSubmit = async (formEl: FormInstance | undefined) => {
  if (!formEl) return
  await formEl.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        const data = {
          ruleType: editFormData.ruleType,
          pointsValue: parseInt(editFormData.pointsValue),
          description: editFormData.description,
          isActive: editFormData.isActive
        }
        const res = await updatePointsRule(editFormData.id, data)
        if (res.success) {
          ElMessage.success('积分规则更新成功')
          editFormVisible.value = false
          loadRuleList()
        } else {
          ElMessage.error(res.message || '更新失败')
        }
      } catch (error) {
        console.error('更新积分规则失败:', error)
        ElMessage.error('更新积分规则失败')
      } finally {
        loading.value = false
      }
    }
  })
}

// 删除积分规则
const handleDelete = (row: PointsRule) => {
  ElMessageBox.confirm(
    `确定要删除积分规则 "${row.description || '规则ID:' + row.id}" 吗？`,
    '删除确认',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(async () => {
    loading.value = true
    try {
      const res = await deletePointsRule(row.id)
      if (res.success) {
        ElMessage.success('积分规则删除成功')
        loadRuleList()
      } else {
        ElMessage.error(res.message || '删除失败')
      }
    } catch (error) {
      console.error('删除积分规则失败:', error)
      ElMessage.error('删除积分规则失败')
    } finally {
      loading.value = false
    }
  }).catch(() => {
    // 取消删除
  })
}

// 分页处理
const handleSizeChange = () => {
  pagination.page = 1
  loadRuleList()
}

const handlePageChange = () => {
  loadRuleList()
}

// 初始化
onMounted(() => {
  loadRuleList()
})
</script>

<style scoped>
.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>