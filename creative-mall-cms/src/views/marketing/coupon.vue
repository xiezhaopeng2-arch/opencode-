<template>
  <div class="page-container">
    <!-- 操作按钮 -->
    <div class="table-actions mb-20">
      <el-button type="primary" @click="handleCreate">
        <el-icon><Plus /></el-icon>
        新增优惠券
      </el-button>
    </div>

    <!-- 创建优惠券表单 -->
    <el-dialog v-model="createFormVisible" title="创建优惠券" width="600px">
      <el-form ref="createFormRef" :model="createFormData" label-width="120px">
        <el-form-item label="优惠券名称" prop="name">
          <el-input v-model="createFormData.name" autocomplete="off" />
        </el-form-item>
        
        <el-form-item label="优惠类型" prop="discountType">
          <el-select v-model="createFormData.discountType">
            <el-option
              v-for="item in discountTypeOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        
        <el-form-item label="优惠值" prop="discountValue">
          <el-input v-model="createFormData.discountValue" type="number" autocomplete="off" />
        </el-form-item>
        
        <el-form-item label="最低消费金额" prop="minAmount">
          <el-input v-model="createFormData.minAmount" type="number" autocomplete="off" />
        </el-form-item>
        
        <el-form-item label="使用限制" prop="usageLimit">
          <el-input v-model="createFormData.usageLimit" type="number" autocomplete="off" />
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
        
        <el-form-item label="状态" prop="status">
          <el-switch v-model="createFormData.status" active-value="1" inactive-value="0" />
        </el-form-item>
        
        <el-divider content-position="left">积分兑换设置</el-divider>
        
        <el-form-item label="是否可兑换" prop="isExchangeable">
          <el-switch v-model="createFormData.isExchangeable" />
        </el-form-item>
        
        <el-form-item label="兑换所需积分" prop="pointsRequired" v-if="createFormData.isExchangeable">
          <el-input v-model="createFormData.pointsRequired" type="number" autocomplete="off" />
        </el-form-item>
        
        <el-form-item label="兑换数量限制" prop="exchangeLimit" v-if="createFormData.isExchangeable">
          <el-input v-model="createFormData.exchangeLimit" type="number" autocomplete="off" placeholder="0表示无限" />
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

    <!-- 编辑优惠券表单 -->
    <el-dialog v-model="editFormVisible" title="编辑优惠券" width="600px">
      <el-form ref="editFormRef" :model="editFormData" label-width="120px">
        <el-form-item label="优惠券名称" prop="name">
          <el-input v-model="editFormData.name" autocomplete="off" />
        </el-form-item>
        
        <el-form-item label="优惠类型" prop="discountType">
          <el-select v-model="editFormData.discountType">
            <el-option
              v-for="item in discountTypeOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        
        <el-form-item label="优惠值" prop="discountValue">
          <el-input v-model="editFormData.discountValue" type="number" autocomplete="off" />
        </el-form-item>
        
        <el-form-item label="最低消费金额" prop="minAmount">
          <el-input v-model="editFormData.minAmount" type="number" autocomplete="off" />
        </el-form-item>
        
        <el-form-item label="使用限制" prop="usageLimit">
          <el-input v-model="editFormData.usageLimit" type="number" autocomplete="off" />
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
          <el-switch v-model="editFormData.status" active-value="1" inactive-value="0" />
        </el-form-item>
        
        <el-divider content-position="left">积分兑换设置</el-divider>
        
        <el-form-item label="是否可兑换" prop="isExchangeable">
          <el-switch v-model="editFormData.isExchangeable" />
        </el-form-item>
        
        <el-form-item label="兑换所需积分" prop="pointsRequired" v-if="editFormData.isExchangeable">
          <el-input v-model="editFormData.pointsRequired" type="number" autocomplete="off" />
        </el-form-item>
        
        <el-form-item label="兑换数量限制" prop="exchangeLimit" v-if="editFormData.isExchangeable">
          <el-input v-model="editFormData.exchangeLimit" type="number" autocomplete="off" placeholder="0表示无限" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editFormVisible = false">取消</el-button>
        <el-button
          type="primary"
          @click="handleEditSubmit(editFormRef, editFormData.id)"
          :loading="loading"
        >
          确定
        </el-button>
      </template>
    </el-dialog>

    <!-- 数据表格 -->
    <el-table :data="tableData" v-loading="loading" border stripe>
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="name" label="优惠券名称" min-width="150" />
      <el-table-column prop="discountType" label="优惠类型" width="100">
        <template #default="{ row }">
          <el-tag :type="row.discountType === 'fixed' ? 'primary' : 'success'">
            {{ row.discountType === 'fixed' ? '满减券' : '折扣券' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="discountValue" label="优惠值" width="120">
        <template #default="{ row }">
          {{ row.discountType === 'fixed' ? `¥${row.discountValue}` : `${row.discountValue}折` }}
        </template>
      </el-table-column>
      <el-table-column prop="minAmount" label="最低消费" width="120">
        <template #default="{ row }">
          满¥{{ row.minAmount }}可用
        </template>
      </el-table-column>
      <el-table-column prop="usageLimit" label="使用限制" width="100" />
      <el-table-column prop="usedCount" label="已使用" width="100" />
      <el-table-column prop="isExchangeable" label="可兑换" width="100">
        <template #default="{ row }">
          <el-tag :type="row.isExchangeable ? 'success' : 'info'">
            {{ row.isExchangeable ? '是' : '否' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="pointsRequired" label="兑换积分" width="100" v-if="hasExchangeableCoupons" />
      <el-table-column prop="exchangeLimit" label="兑换限制" width="100" v-if="hasExchangeableCoupons" />
      <el-table-column prop="exchangedCount" label="已兑换" width="100" v-if="hasExchangeableCoupons" />
      <el-table-column prop="status" label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="row.status === 'active' ? 'success' : 'info'">
            {{ row.status === 'active' ? '启用' : '禁用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="有效期" width="180">
        <template #default="{ row }">
          {{ formatDate(row.startTime) }} ~ {{ formatDate(row.endTime) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="150" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
          <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页 -->
    <div class="pagination-wrapper mt-20">
      <el-pagination
        v-model:current-page="pagination.page"
        v-model:page-size="pagination.pageSize"
        :page-sizes="[10, 20, 50, 100]"
        :total="pagination.total"
        layout="total, sizes, prev, pager, next, jumper"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox, ElForm, ElFormItem, ElInput, ElSelect, ElOption, ElDatePicker, ElSwitch, ElButton, ElDivider } from 'element-plus'
import { getCouponList, createCoupon, updateCoupon, deleteCoupon, type Coupon } from '@/api/modules/marketing'

const loading = ref(false)
const createFormVisible = ref(false)
const editFormVisible = ref(false)
const editFormData = ref<Partial<Coupon>>({})
const createFormData = ref({
  name: '',
  discountType: 'fixed',
  discountValue: '',
  minAmount: '',
  usageLimit: '',
  startTime: '',
  endTime: '',
  status: 'active',
  isExchangeable: false,
  pointsRequired: 0,
  exchangeLimit: 0
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0,
})

const tableData = ref<Coupon[]>([])

const discountTypeOptions = [
  { label: '满减券', value: 'fixed' },
  { label: '折扣券', value: 'percentage' }
]

const statusOptions = [
  { label: '禁用', value: 'inactive' },
  { label: '启用', value: 'active' }
]

// 检查是否有可兑换的优惠券
const hasExchangeableCoupons = computed(() => {
  return tableData.value.some(coupon => coupon.isExchangeable)
})

// 格式化日期
const formatDate = (dateStr: string) => {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return date.toLocaleDateString()
}

async function fetchData() {
  loading.value = true
  try {
    const response = await getCouponList({ 
      page: pagination.page, 
      pageSize: pagination.pageSize 
    })
    tableData.value = response.list
    pagination.total = response.pagination.total
  } catch (error) {
    ElMessage.error('获取优惠券列表失败')
  } finally {
    loading.value = false
  }
}

function handleCreate() {
  // 重置表单
  createFormData.value = {
    name: '',
    discountType: 'fixed',
    discountValue: '',
    minAmount: '',
    usageLimit: '',
    startTime: '',
    endTime: '',
    status: 'active',
    isExchangeable: false,
    pointsRequired: 0,
    exchangeLimit: 0
  }
  createFormVisible.value = true
}

async function handleCreateSubmit(formRef: any) {
  if (!formRef.value) return
  
  try {
    await formRef.value.validate()
    
    // 准备提交数据
    const submitData = {
      ...createFormData.value,
      discountValue: parseFloat(createFormData.value.discountValue),
      minAmount: parseFloat(createFormData.value.minAmount),
      usageLimit: parseInt(createFormData.value.usageLimit),
      pointsRequired: createFormData.value.isExchangeable ? createFormData.value.pointsRequired : 0,
      exchangeLimit: createFormData.value.isExchangeable ? createFormData.value.exchangeLimit : 0
    }
    
    const response = await createCoupon(submitData)
    ElMessage.success('创建成功')
    createFormVisible.value = false
    await fetchData()
  } catch (error) {
    ElMessage.error('创建失败')
  }
}

function handleEdit(row: Coupon) {
  // 填充表单数据
  editFormData.value = { ...row }
  editFormVisible.value = true
}

async function handleEditSubmit(formRef: any, id: number) {
  if (!formRef.value) return
  
  try {
    await formRef.value.validate()
    
    // 准备提交数据
    const submitData = {
      ...editFormData.value,
      pointsRequired: editFormData.value.isExchangeable ? editFormData.value.pointsRequired : 0,
      exchangeLimit: editFormData.value.isExchangeable ? editFormData.value.exchangeLimit : 0
    }
    
    const response = await updateCoupon(id, submitData)
    ElMessage.success('编辑成功')
    editFormVisible.value = false
    await fetchData()
  } catch (error) {
    ElMessage.error('编辑失败')
  }
}

async function handleDelete(row: any) {
  try {
    await ElMessageBox.confirm('确定要删除该优惠券吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
    await deleteCoupon(row.id)
    ElMessage.success('删除成功')
    await fetchData()
  } catch (error) {
    // 取消操作
  }
}

onMounted(() => {
  fetchData()
})
</script>

<style scoped lang="scss">
.pagination-wrapper {
  display: flex;
  justify-content: flex-end;
}
</style>
