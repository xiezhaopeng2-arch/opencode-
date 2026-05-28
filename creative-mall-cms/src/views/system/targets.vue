<template>
  <div class="targets-container">
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span class="card-title">经营目标配置</span>
          <el-button type="primary" @click="handleAdd">新增目标</el-button>
        </div>
      </template>

      <el-row :gutter="20" style="margin-bottom: 20px">
        <el-col :span="6">
          <el-select v-model="filterYear" placeholder="选择年度" style="width: 100%">
            <el-option v-for="y in yearOptions" :key="y" :label="y" :value="y" />
          </el-select>
        </el-col>
        <el-col :span="6">
          <el-select v-model="filterMonth" placeholder="选择月份" style="width: 100%">
            <el-option label="全部月份" :value="0" />
            <el-option v-for="m in 12" :key="m" :label="`${m}月`" :value="m" />
          </el-select>
        </el-col>
        <el-col :span="6">
          <el-button type="primary" @click="loadTargets">查询</el-button>
          <el-button @click="resetFilter">重置</el-button>
        </el-col>
      </el-row>

      <el-table :data="tableData" v-loading="loading" border stripe>
        <el-table-column prop="year" label="年度" width="80" align="center" />
        <el-table-column prop="month" label="月份" width="80" align="center">
          <template #default="{ row }">
            {{ row.month }}月
          </template>
        </el-table-column>
        <el-table-column label="销售额目标" align="right">
          <template #default="{ row }">
            ¥{{ (row.salesTarget || 0).toLocaleString() }}
          </template>
        </el-table-column>
        <el-table-column label="订单数目标" align="right">
          <template #default="{ row }">
            {{ row.orderTarget || 0 }} 笔
          </template>
        </el-table-column>
        <el-table-column label="客单价目标" align="right">
          <template #default="{ row }">
            ¥{{ (row.avgOrderTarget || 0).toFixed(2) }}
          </template>
        </el-table-column>
        <el-table-column label="退货率上限" align="right">
          <template #default="{ row }">
            {{ (row.refundRateCap || 0).toFixed(1) }}%
          </template>
        </el-table-column>
        <el-table-column label="毛利率底线" align="right">
          <template #default="{ row }">
            {{ (row.marginFloor || 0).toFixed(1) }}%
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120" align="center">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
            <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 编辑弹窗 -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="500px" destroy-on-close>
      <el-form :model="form" :rules="rules" ref="formRef" label-width="120px">
        <el-form-item label="年度" prop="year">
          <el-select v-model="form.year" style="width: 100%">
            <el-option v-for="y in yearOptions" :key="y" :label="y" :value="y" />
          </el-select>
        </el-form-item>
        <el-form-item label="月份" prop="month">
          <el-select v-model="form.month" style="width: 100%">
            <el-option v-for="m in 12" :key="m" :label="`${m}月`" :value="m" />
          </el-select>
        </el-form-item>
        <el-form-item label="销售额目标" prop="salesTarget">
          <el-input-number v-model="form.salesTarget" :min="0" :step="1000" style="width: 100%" controls-position="right" />
        </el-form-item>
        <el-form-item label="订单数目标" prop="orderTarget">
          <el-input-number v-model="form.orderTarget" :min="0" :step="10" style="width: 100%" controls-position="right" />
        </el-form-item>
        <el-form-item label="客单价目标">
          <el-input-number v-model="form.avgOrderTarget" :min="0" :precision="2" style="width: 100%" controls-position="right" />
        </el-form-item>
        <el-form-item label="退货率上限">
          <el-input-number v-model="form.refundRateCap" :min="0" :max="100" :precision="1" style="width: 100%" controls-position="right" />
        </el-form-item>
        <el-form-item label="毛利率底线">
          <el-input-number v-model="form.marginFloor" :min="0" :max="100" :precision="1" style="width: 100%" controls-position="right" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSave" :loading="saving">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import request from '@/api/request'

interface TargetItem {
  id: number
  year: number
  month: number
  salesTarget: number
  orderTarget: number
  avgOrderTarget: number
  refundRateCap: number
  marginFloor: number
}

const loading = ref(false)
const saving = ref(false)
const dialogVisible = ref(false)
const isEdit = ref(false)
const tableData = ref<TargetItem[]>([])
const formRef = ref()

const currentYear = new Date().getFullYear()
const yearOptions = Array.from({ length: 5 }, (_, i) => currentYear - i)

const filterYear = ref(currentYear)
const filterMonth = ref(0)

const form = reactive({
  id: 0,
  year: currentYear,
  month: new Date().getMonth() + 1,
  salesTarget: 0,
  orderTarget: 0,
  avgOrderTarget: 0,
  refundRateCap: 0,
  marginFloor: 0,
})

const rules = {
  year: [{ required: true, message: '请选择年度', trigger: 'change' }],
  month: [{ required: true, message: '请选择月份', trigger: 'change' }],
  salesTarget: [{ required: true, message: '请输入销售额目标', trigger: 'blur' }],
  orderTarget: [{ required: true, message: '请输入订单数目标', trigger: 'blur' }],
}

const dialogTitle = computed(() => isEdit.value ? '编辑目标' : '新增目标')

const loadTargets = async () => {
  loading.value = true
  try {
    const params: any = { year: filterYear.value }
    if (filterMonth.value > 0) params.month = filterMonth.value

    const res = await request.get('/stats/targets', { params }) as any
    tableData.value = Array.isArray(res) ? res : (res?.data ?? [])
  } catch (error) {
    console.error('加载目标配置失败:', error)
    ElMessage.error('加载目标配置失败')
  } finally {
    loading.value = false
  }
}

const handleAdd = () => {
  isEdit.value = false
  form.id = 0
  form.year = currentYear
  form.month = new Date().getMonth() + 1
  form.salesTarget = 0
  form.orderTarget = 0
  form.avgOrderTarget = 0
  form.refundRateCap = 0
  form.marginFloor = 0
  dialogVisible.value = true
}

const handleEdit = (row: TargetItem) => {
  isEdit.value = true
  Object.assign(form, row)
  dialogVisible.value = true
}

const handleDelete = async (row: TargetItem) => {
  try {
    await ElMessageBox.confirm(`确定删除 ${row.year}年${row.month}月 的目标配置吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
    await request.delete(`/stats/targets/${row.id}`)
    ElMessage.success('删除成功')
    loadTargets()
  } catch (error: any) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

const handleSave = async () => {
  if (!formRef.value) return
  try {
    await formRef.value.validate()
    saving.value = true
    await request.post('/stats/targets', form)
    ElMessage.success('保存成功')
    dialogVisible.value = false
    loadTargets()
  } catch (error: any) {
    if (error !== 'cancel') {
      ElMessage.error('保存失败')
    }
  } finally {
    saving.value = false
  }
}

const resetFilter = () => {
  filterYear.value = currentYear
  filterMonth.value = 0
  loadTargets()
}

onMounted(() => {
  loadTargets()
})
</script>

<style scoped lang="scss">
.targets-container {
  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;

    .card-title {
      font-size: 16px;
      font-weight: 600;
    }
  }
}
</style>