<template>
  <div class="page-container">
    <!-- 搜索表单 -->
    <el-form :inline="true" class="search-form">
      <el-form-item label="订单号">
        <el-input v-model="searchForm.orderNo" placeholder="请输入订单号" clearable />
      </el-form-item>
      <el-form-item label="订单状态">
        <el-select v-model="searchForm.status" placeholder="请选择状态" filterable :key="'status-' + searchForm.status">
          <el-option label="全部" value="" />
          <el-option label="待付款" value="1" />
          <el-option label="待发货" value="2" />
          <el-option label="待收货" value="3" />
          <el-option label="已完成" value="4" />
          <el-option label="已取消" value="5" />
          <el-option label="退款中" value="6" />
          <el-option label="已退款" value="7" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch">搜索</el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>

    <!-- 数据表格 -->
    <el-table :data="tableData" v-loading="loading" border stripe>
      <el-table-column prop="orderNo" label="订单号" width="180" />
      <el-table-column prop="buyer" label="买家" width="120" />
      <el-table-column prop="productCount" label="商品数量" width="100" />
      <el-table-column prop="amount" label="订单金额" width="120">
        <template #default="{ row }">
          ¥{{ row.amount }}
        </template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="getStatusType(row.status)">
            {{ getStatusText(row.status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="createdAt" label="下单时间" width="180">
        <template #default="{ row }">
          {{ dayjs(row.createdAt).format('YYYY-MM-DD HH:mm:ss') }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="handleDetail(row)">详情</el-button>
          <el-button 
            v-if="row.status === 2" 
            type="success" 
            link 
            @click="handleShip(row)"
          >
            发货
          </el-button>
          <el-button 
            v-if="row.status === 1" 
            type="warning" 
            link 
            @click="handleCancel(row)"
          >
            取消
          </el-button>
          <el-button 
            v-if="row.status === 6" 
            type="primary" 
            link 
            @click="handleReviewRefund(row)"
          >
            审核退款
          </el-button>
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
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>

    <!-- 退款审核对话框 -->
    <el-dialog v-model="refundAuditVisible" title="审核退款" width="600px" destroy-on-close>
      <el-descriptions :column="1" border v-if="refundAuditData">
        <el-descriptions-item label="订单号">{{ refundAuditData.orderNo }}</el-descriptions-item>
        <el-descriptions-item label="退款单号">{{ refundAuditData.refundNo }}</el-descriptions-item>
        <el-descriptions-item label="退款金额">
          <span class="text-danger">¥{{ refundAuditData.refundAmount }}</span>
        </el-descriptions-item>
        <el-descriptions-item label="退款原因">{{ getReasonText(refundAuditData.refundReason) }}</el-descriptions-item>
        <el-descriptions-item label="退款说明" v-if="refundAuditData.refundDesc">{{ refundAuditData.refundDesc }}</el-descriptions-item>
        <el-descriptions-item label="申请时间">{{ dayjs(refundAuditData.applyTime).format('YYYY-MM-DD HH:mm:ss') }}</el-descriptions-item>
      </el-descriptions>

      <el-form v-if="refundAuditType === 'reject'" :model="refundAuditForm" label-width="80px" class="mt-20">
        <el-form-item label="拒绝原因" required>
          <el-input
            v-model="refundAuditForm.reason"
            type="textarea"
            :rows="3"
            placeholder="请输入拒绝退款的原因"
          />
        </el-form-item>
      </el-form>
      <div v-else class="audit-confirm-text mt-20">
        确定同意该退款申请吗？同意后订单状态将变更为「已退款」。
      </div>
      <template #footer>
        <el-button @click="refundAuditVisible = false">取消</el-button>
        <el-button type="danger" @click="handleRefundReject" v-if="refundAuditType === 'reject'">确认拒绝</el-button>
        <el-button type="success" @click="handleRefundApprove" v-else>确认同意</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getOrderList, shipOrder, cancelOrder, reviewRefund, getRefundDetail } from '@/api'
import dayjs from 'dayjs'

const router = useRouter()

const reasonTextMap: Record<string, string> = {
  quality_issue: '商品质量问题',
  description_mismatch: '商品与描述不符',
  slow_shipping: '发货速度太慢',
  damaged_goods: '商品损坏',
  changed_mind: '不想要了/拍错',
  other: '其他原因',
}

const getReasonText = (reason: string) => {
  return reasonTextMap[reason] || reason
}

const loading = ref(false)
const searchForm = reactive({
  orderNo: '',
  status: '',
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0,
})

const tableData = ref<any[]>([])

// 退款审核对话框
const refundAuditVisible = ref(false)
const refundAuditType = ref<'approve' | 'reject'>('approve')
const refundAuditData = ref<any>(null)
const refundAuditForm = reactive({ reason: '' })
const refundAuditOrderId = ref(0)

function getStatusType(statusCode: number): 'primary' | 'success' | 'warning' | 'info' | 'danger' | '' {
  const types: Record<number, 'primary' | 'success' | 'warning' | 'info' | 'danger' | ''> = {
    1: 'warning',
    2: 'primary',
    3: '',
    4: 'success',
    5: 'info',
    6: 'warning',
    7: 'info',
  }
  return types[statusCode] || 'info'
}

function getStatusText(statusCode: number) {
  const texts: Record<number, string> = {
    1: '待付款',
    2: '待发货',
    3: '待收货',
    4: '已完成',
    5: '已取消',
    6: '退款中',
    7: '已退款',
  }
  return texts[statusCode] || '未知'
}

function handleSearch() {
  pagination.page = 1
  fetchData()
}

function handleReset() {
  searchForm.orderNo = ''
  searchForm.status = ''
  handleSearch()
}

function handleDetail(row: any) {
  router.push(`/order/detail/${row.id}`)
}

async function handleShip(row: any) {
  try {
    const { value } = await ElMessageBox.prompt('请输入快递单号', '发货', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      inputPattern: /\S+/,
      inputErrorMessage: '请输入快递单号',
    })
    await shipOrder(row.id, value)
    row.status = 3
    ElMessage.success('发货成功')
  } catch {
    // 取消操作
  }
}

async function handleCancel(row: any) {
  try {
    await ElMessageBox.confirm('确定要取消该订单吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
    await cancelOrder(row.id)
    row.status = 5
    ElMessage.success('订单已取消')
  } catch {
    // 取消操作
  }
}

async function handleReviewRefund(row: any) {
  try {
    const detail = await getRefundDetail(row.id)
    refundAuditData.value = detail
    refundAuditOrderId.value = row.id
    refundAuditType.value = 'approve'
    refundAuditForm.reason = ''
    refundAuditVisible.value = true
  } catch (e: any) {
    ElMessage.error(e.message || '获取退款详情失败')
  }
}

async function handleRefundApprove() {
  try {
    await reviewRefund(refundAuditOrderId.value, true)
    ElMessage.success('已批准退款')
    refundAuditVisible.value = false
    await fetchData()
  } catch (e: any) {
    ElMessage.error(e.message || '操作失败')
  }
}

async function handleRefundReject() {
  if (!refundAuditForm.reason.trim()) {
    ElMessage.warning('请输入拒绝原因')
    return
  }
  try {
    await reviewRefund(refundAuditOrderId.value, false, refundAuditForm.reason.trim())
    ElMessage.success('已拒绝退款')
    refundAuditVisible.value = false
    await fetchData()
  } catch (e: any) {
    ElMessage.error(e.message || '操作失败')
  }
}

function handleSizeChange(size: number) {
  pagination.pageSize = size
  fetchData()
}

function handleCurrentChange(page: number) {
  pagination.page = page
  fetchData()
}

async function fetchData() {
  loading.value = true
  try {
    const res = await getOrderList({
      orderNo: searchForm.orderNo || undefined,
      status: searchForm.status ? Number(searchForm.status) : undefined,
      page: pagination.page,
      pageSize: pagination.pageSize
    })
    tableData.value = res.list.map(o => ({
      id: o.id,
      orderNo: o.orderNo,
      buyer: o.receiver,
      productCount: o.items?.length || 0,
      amount: o.payAmount,
      status: o.status,
      createdAt: o.createdAt
    }))
    pagination.total = res.pagination.total
  } catch (e: any) {
    ElMessage.error(e.message || '获取数据失败')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchData()
})
</script>

<style scoped lang="scss">
.search-form {
  margin-bottom: 20px;
  
  :deep(.el-select) {
    width: 150px;
  }
}

.pagination-wrapper {
  display: flex;
  justify-content: flex-end;
}
</style>
