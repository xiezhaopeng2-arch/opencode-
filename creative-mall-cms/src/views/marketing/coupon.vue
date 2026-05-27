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
          <el-input v-model="createFormData.name" autocomplete="off" placeholder="如：新人专享券" />
        </el-form-item>
        
        <el-form-item label="优惠类型" prop="discountType">
          <el-select v-model="createFormData.discountType" @change="handleDiscountTypeChange('create')">
            <el-option
              v-for="item in discountTypeOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        
        <!-- 动态显示：优惠值字段 -->
        <el-form-item 
          v-if="shouldShowDiscountValue(createFormData.discountType)"
          :label="getDiscountValueLabel(createFormData.discountType)" 
          prop="discountValue"
        >
          <el-input 
            v-model="createFormData.discountValue" 
            type="number" 
            autocomplete="off" 
            :placeholder="getDiscountValuePlaceholder(createFormData.discountType)"
          >
            <template #append>{{ getDiscountValueUnit(createFormData.discountType) }}</template>
          </el-input>
          <div class="form-tip">{{ getDiscountValueTip(createFormData.discountType) }}</div>
        </el-form-item>
        
        <!-- 动态显示：最低消费金额 -->
        <el-form-item 
          v-if="shouldShowMinAmount(createFormData.discountType)"
          label="最低消费金额" 
          prop="minAmount"
        >
          <el-input v-model="createFormData.minAmount" type="number" autocomplete="off" placeholder="如 50">
            <template #append>元</template>
          </el-input>
          <div class="form-tip">用户订单金额需达到此数值才可使用该券（0表示无门槛）</div>
        </el-form-item>
        
        <!-- 动态显示：减免运费上限（仅运费券） -->
        <el-form-item 
          v-if="createFormData.discountType === 'shipping'"
          label="减免运费上限" 
          prop="shippingLimit"
        >
          <el-input v-model="createFormData.shippingLimit" type="number" autocomplete="off" placeholder="如 10">
            <template #append>元</template>
          </el-input>
          <div class="form-tip">运费不超过此金额时可全额减免，超过则不减免</div>
        </el-form-item>
        
        <el-form-item label="使用限制" prop="usageLimit">
          <el-input v-model="createFormData.usageLimit" type="number" autocomplete="off" placeholder="0表示不限制" />
          <div class="form-tip">该优惠券最多可被使用的次数</div>
        </el-form-item>
        
        <el-form-item label="开始时间" prop="startTime">
          <el-date-picker
            v-model="createFormData.startTime"
            type="datetime"
            placeholder="选择开始时间"
            value-format="YYYY-MM-DD HH:mm:ss"
          />
        </el-form-item>
        
        <el-form-item label="结束时间" prop="endTime">
          <el-date-picker
            v-model="createFormData.endTime"
            type="datetime"
            placeholder="选择结束时间"
            value-format="YYYY-MM-DD HH:mm:ss"
          />
        </el-form-item>
        
        <el-form-item label="状态" prop="status">
          <el-switch v-model="createFormData.status" active-value="1" inactive-value="0" active-text="启用" inactive-text="禁用" />
        </el-form-item>
        
        <el-divider content-position="left">积分兑换设置</el-divider>
        
        <el-form-item label="是否可兑换" prop="isExchangeable">
          <el-switch v-model="createFormData.isExchangeable" />
        </el-form-item>
        
        <el-form-item label="兑换所需积分" prop="pointsRequired" v-if="createFormData.isExchangeable">
          <el-input v-model="createFormData.pointsRequired" type="number" autocomplete="off" placeholder="如 100" />
          <div class="form-tip">用户需要多少积分才能兑换此券</div>
        </el-form-item>
        
        <el-form-item label="兑换数量限制" prop="exchangeLimit" v-if="createFormData.isExchangeable">
          <el-input v-model="createFormData.exchangeLimit" type="number" autocomplete="off" placeholder="0表示无限" />
          <div class="form-tip">此券最多可被积分兑换的次数</div>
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
          <el-input v-model="editFormData.name" autocomplete="off" placeholder="如：新人专享券" />
        </el-form-item>
        
        <el-form-item label="优惠类型" prop="discountType">
          <el-select v-model="editFormData.discountType" @change="handleDiscountTypeChange('edit')">
            <el-option
              v-for="item in discountTypeOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        
        <!-- 动态显示：优惠值字段 -->
        <el-form-item 
          v-if="shouldShowDiscountValue(editFormData.discountType)"
          :label="getDiscountValueLabel(editFormData.discountType)" 
          prop="discountValue"
        >
          <el-input 
            v-model="editFormData.discountValue" 
            type="number" 
            autocomplete="off" 
            :placeholder="getDiscountValuePlaceholder(editFormData.discountType)"
          >
            <template #append>{{ getDiscountValueUnit(editFormData.discountType) }}</template>
          </el-input>
          <div class="form-tip">{{ getDiscountValueTip(editFormData.discountType) }}</div>
        </el-form-item>
        
        <!-- 动态显示：最低消费金额 -->
        <el-form-item 
          v-if="shouldShowMinAmount(editFormData.discountType)"
          label="最低消费金额" 
          prop="minAmount"
        >
          <el-input v-model="editFormData.minAmount" type="number" autocomplete="off" placeholder="如 50">
            <template #append>元</template>
          </el-input>
          <div class="form-tip">用户订单金额需达到此数值才可使用该券（0表示无门槛）</div>
        </el-form-item>
        
        <!-- 动态显示：减免运费上限（仅运费券） -->
        <el-form-item 
          v-if="editFormData.discountType === 'shipping'"
          label="减免运费上限" 
          prop="shippingLimit"
        >
          <el-input v-model="editFormData.shippingLimit" type="number" autocomplete="off" placeholder="如 10">
            <template #append>元</template>
          </el-input>
          <div class="form-tip">运费不超过此金额时可全额减免，超过则不减免</div>
        </el-form-item>
        
        <el-form-item label="使用限制" prop="usageLimit">
          <el-input v-model="editFormData.usageLimit" type="number" autocomplete="off" placeholder="0表示不限制" />
          <div class="form-tip">该优惠券最多可被使用的次数</div>
        </el-form-item>
        
        <el-form-item label="开始时间" prop="startTime">
          <el-date-picker
            v-model="editFormData.startTime"
            type="datetime"
            placeholder="选择开始时间"
            value-format="YYYY-MM-DD HH:mm:ss"
          />
        </el-form-item>
        
        <el-form-item label="结束时间" prop="endTime">
          <el-date-picker
            v-model="editFormData.endTime"
            type="datetime"
            placeholder="选择结束时间"
            value-format="YYYY-MM-DD HH:mm:ss"
          />
        </el-form-item>
        
        <el-form-item label="状态" prop="status">
          <el-switch v-model="editFormData.status" active-value="1" inactive-value="0" active-text="启用" inactive-text="禁用" />
        </el-form-item>
        
        <el-divider content-position="left">积分兑换设置</el-divider>
        
        <el-form-item label="是否可兑换" prop="isExchangeable">
          <el-switch v-model="editFormData.isExchangeable" />
        </el-form-item>
        
        <el-form-item label="兑换所需积分" prop="pointsRequired" v-if="editFormData.isExchangeable">
          <el-input v-model="editFormData.pointsRequired" type="number" autocomplete="off" placeholder="如 100" />
          <div class="form-tip">用户需要多少积分才能兑换此券</div>
        </el-form-item>
        
        <el-form-item label="兑换数量限制" prop="exchangeLimit" v-if="editFormData.isExchangeable">
          <el-input v-model="editFormData.exchangeLimit" type="number" autocomplete="off" placeholder="0表示无限" />
          <div class="form-tip">此券最多可被积分兑换的次数</div>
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
      <el-table-column prop="discountType" label="优惠类型" width="120">
        <template #default="{ row }">
          <el-tag :type="getDiscountTypeTagType(row.discountType)">
            {{ getDiscountTypeLabel(row.discountType) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="discountValue" label="优惠值" width="120">
        <template #default="{ row }">
          {{ formatDiscountValue(row.discountType, row.discountValue) }}
        </template>
      </el-table-column>
      <el-table-column prop="minAmount" label="最低消费" width="120">
        <template #default="{ row }">
          <span v-if="shouldShowMinAmount(row.discountType)">满¥{{ row.minAmount }}可用</span>
          <span v-else-if="row.discountType === 'shipping'" class="text-muted">运费券</span>
          <span v-else class="text-muted">无门槛</span>
        </template>
      </el-table-column>
      <el-table-column prop="shippingLimit" label="运费减免上限" width="120" v-if="hasShippingCoupons">
        <template #default="{ row }">
          <span v-if="row.discountType === 'shipping'">¥{{ (row as any).shippingLimit || 0 }}</span>
          <span v-else class="text-muted">-</span>
        </template>
      </el-table-column>
      <el-table-column prop="usageLimit" label="使用限制" width="100">
        <template #default="{ row }">
          {{ row.usageLimit > 0 ? row.usageLimit : '不限' }}
        </template>
      </el-table-column>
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
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { getCouponList, createCoupon, updateCoupon, deleteCoupon, type Coupon } from '@/api/modules/marketing'

// 表单数据类型（部分字段为字符串类型以兼容表单输入）
interface CouponFormData {
  id?: number
  name?: string
  discountType?: string
  discountValue?: string
  minAmount?: string
  shippingLimit?: string
  usageLimit?: string
  startTime?: string
  endTime?: string
  status?: string
  isExchangeable?: boolean
  pointsRequired?: number
  exchangeLimit?: number
}

const loading = ref(false)
const createFormVisible = ref(false)
const editFormVisible = ref(false)
const editFormData = ref<CouponFormData>({})
const createFormRef = ref()
const editFormRef = ref()

// 表单初始数据
const initialFormData = {
  name: '',
  discountType: 'fixed',
  discountValue: '',
  minAmount: '',
  usageLimit: '',
  startTime: '',
  endTime: '',
  status: '1',
  isExchangeable: false,
  pointsRequired: 0,
  exchangeLimit: 0,
  shippingLimit: ''
}

const createFormData = ref({ ...initialFormData })

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0,
})

const tableData = ref<Coupon[]>([])

// 优惠类型选项
const discountTypeOptions = [
  { label: '满减券', value: 'fixed' },
  { label: '折扣券', value: 'percentage' },
  { label: '无门槛券', value: 'no_threshold' },
  { label: '运费券', value: 'shipping' }
]

// 检查是否有可兑换的优惠券
const hasExchangeableCoupons = computed(() => {
  return tableData.value.some(coupon => coupon.isExchangeable)
})

// 检查是否有运费券
const hasShippingCoupons = computed(() => {
  return tableData.value.some(coupon => coupon.discountType === 'shipping')
})

// ==================== 动态表单逻辑 ====================

// 是否显示优惠值字段
const shouldShowDiscountValue = (type: string) => {
  return type === 'fixed' || type === 'percentage' || type === 'no_threshold'
}

// 是否显示最低消费金额字段
const shouldShowMinAmount = (type: string) => {
  return type === 'fixed' || type === 'percentage'
}

// 获取优惠值字段标签
const getDiscountValueLabel = (type: string) => {
  const labels: Record<string, string> = {
    fixed: '优惠金额',
    percentage: '折扣力度',
    no_threshold: '优惠金额'
  }
  return labels[type] || '优惠值'
}

// 获取优惠值字段占位符
const getDiscountValuePlaceholder = (type: string) => {
  const placeholders: Record<string, string> = {
    fixed: '如 20',
    percentage: '如 8.5',
    no_threshold: '如 10'
  }
  return placeholders[type] || ''
}

// 获取优惠值字段单位
const getDiscountValueUnit = (type: string) => {
  const units: Record<string, string> = {
    fixed: '元',
    percentage: '折',
    no_threshold: '元'
  }
  return units[type] || ''
}

// 获取优惠值字段提示
const getDiscountValueTip = (type: string) => {
  const tips: Record<string, string> = {
    fixed: '满足条件后可减免的金额',
    percentage: '0-10之间的数字，如8.5表示85折',
    no_threshold: '无门槛直接减免的金额'
  }
  return tips[type] || ''
}

// 获取优惠类型标签文本
const getDiscountTypeLabel = (type: string) => {
  const option = discountTypeOptions.find(opt => opt.value === type)
  return option?.label || type
}

// 获取优惠类型标签样式
const getDiscountTypeTagType = (type: string): 'primary' | 'success' | 'warning' | 'info' | 'danger' => {
  const types: Record<string, 'primary' | 'success' | 'warning' | 'info' | 'danger'> = {
    fixed: 'primary',
    percentage: 'success',
    no_threshold: 'warning',
    shipping: 'info'
  }
  return types[type] || 'info'
}

// 格式化优惠值显示
const formatDiscountValue = (type: string, value: number) => {
  if (type === 'fixed' || type === 'no_threshold') {
    return `¥${value}`
  } else if (type === 'percentage') {
    return `${value}折`
  } else if (type === 'shipping') {
    return '免运费'
  }
  return value
}

// 处理优惠类型切换
const handleDiscountTypeChange = (formType: 'create' | 'edit') => {
  const formData = formType === 'create' ? createFormData.value : editFormData.value
  const type = formData.discountType
  
  // 根据类型清空不相关的字段
  if (!shouldShowDiscountValue(type)) {
    formData.discountValue = ''
  }
  if (!shouldShowMinAmount(type)) {
    formData.minAmount = ''
  }
  if (type !== 'shipping') {
    formData.shippingLimit = ''
  }
}

// ==================== 工具函数 ====================

// 格式化日期
const formatDate = (dateStr: string) => {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return date.toLocaleDateString()
}

// ==================== 数据获取 ====================

async function fetchData() {
  loading.value = true
  try {
    const response = await getCouponList({ 
      page: pagination.page, 
      pageSize: pagination.pageSize 
    })
    tableData.value = response.list
    pagination.total = response.pagination.total
  } catch (_error) {
    ElMessage.error('获取优惠券列表失败')
  } finally {
    loading.value = false
  }
}

// ==================== 创建优惠券 ====================

function handleCreate() {
  createFormData.value = { ...initialFormData }
  createFormVisible.value = true
}

async function handleCreateSubmit(formRef: any) {
  if (!formRef) return
  
  try {
    // 手动验证必填字段
    if (!createFormData.value.name) {
      ElMessage.warning('请输入优惠券名称')
      return
    }
    if (!createFormData.value.discountValue && shouldShowDiscountValue(createFormData.value.discountType)) {
      ElMessage.warning('请输入优惠值')
      return
    }
    if (!createFormData.value.startTime || !createFormData.value.endTime) {
      ElMessage.warning('请选择有效期')
      return
    }
    
    loading.value = true
    
    // 准备提交数据
    const submitData: any = {
      name: createFormData.value.name,
      discountType: createFormData.value.discountType,
      discountValue: shouldShowDiscountValue(createFormData.value.discountType) 
        ? parseFloat(createFormData.value.discountValue) 
        : 0,
      minAmount: shouldShowMinAmount(createFormData.value.discountType) 
        ? parseFloat(createFormData.value.minAmount || '0') 
        : 0,
      shippingLimit: createFormData.value.discountType === 'shipping'
        ? parseFloat(createFormData.value.shippingLimit || '0')
        : 0,
      usageLimit: parseInt(createFormData.value.usageLimit || '0'),
      startTime: createFormData.value.startTime,
      endTime: createFormData.value.endTime,
      status: createFormData.value.status,
      isExchangeable: createFormData.value.isExchangeable,
      pointsRequired: createFormData.value.isExchangeable ? createFormData.value.pointsRequired : 0,
      exchangeLimit: createFormData.value.isExchangeable ? createFormData.value.exchangeLimit : 0
    }
    
    await createCoupon(submitData)
    ElMessage.success('创建成功')
    createFormVisible.value = false
    await fetchData()
  } catch (error: any) {
    ElMessage.error(error.message || '创建失败')
  } finally {
    loading.value = false
  }
}

// ==================== 编辑优惠券 ====================

function handleEdit(row: Coupon) {
  // 填充表单数据
  editFormData.value = {
    id: row.id,
    name: row.name,
    discountType: row.discountType,
    discountValue: String(row.discountValue),
    minAmount: String(row.minAmount),
    shippingLimit: String((row as any).shippingLimit || ''),
    usageLimit: String(row.usageLimit),
    startTime: row.startTime,
    endTime: row.endTime,
    status: row.status === 'active' ? '1' : '0',
    isExchangeable: row.isExchangeable,
    pointsRequired: row.pointsRequired,
    exchangeLimit: row.exchangeLimit
  }
  editFormVisible.value = true
}

async function handleEditSubmit(formRef: any, id: number) {
  if (!formRef || !id) return
  
  try {
    // 手动验证必填字段
    if (!editFormData.value.name) {
      ElMessage.warning('请输入优惠券名称')
      return
    }
    if (!editFormData.value.discountValue && shouldShowDiscountValue(editFormData.value.discountType)) {
      ElMessage.warning('请输入优惠值')
      return
    }
    if (!editFormData.value.startTime || !editFormData.value.endTime) {
      ElMessage.warning('请选择有效期')
      return
    }
    
    loading.value = true
    
    // 准备提交数据
    const submitData: any = {
      name: editFormData.value.name,
      discountType: editFormData.value.discountType,
      discountValue: shouldShowDiscountValue(editFormData.value.discountType) 
        ? parseFloat(editFormData.value.discountValue) 
        : 0,
      minAmount: shouldShowMinAmount(editFormData.value.discountType) 
        ? parseFloat(editFormData.value.minAmount || '0') 
        : 0,
      shippingLimit: editFormData.value.discountType === 'shipping'
        ? parseFloat(editFormData.value.shippingLimit || '0')
        : 0,
      usageLimit: parseInt(editFormData.value.usageLimit || '0'),
      startTime: editFormData.value.startTime,
      endTime: editFormData.value.endTime,
      status: editFormData.value.status,
      isExchangeable: editFormData.value.isExchangeable,
      pointsRequired: editFormData.value.isExchangeable ? editFormData.value.pointsRequired : 0,
      exchangeLimit: editFormData.value.isExchangeable ? editFormData.value.exchangeLimit : 0
    }
    
    await updateCoupon(id, submitData)
    ElMessage.success('编辑成功')
    editFormVisible.value = false
    await fetchData()
  } catch (error: any) {
    ElMessage.error(error.message || '编辑失败')
  } finally {
    loading.value = false
  }
}

// ==================== 删除优惠券 ====================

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
  } catch (_error) {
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

.form-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
  line-height: 1.5;
}

.text-muted {
  color: #909399;
}

.mb-20 {
  margin-bottom: 20px;
}

.mt-20 {
  margin-top: 20px;
}
</style>
