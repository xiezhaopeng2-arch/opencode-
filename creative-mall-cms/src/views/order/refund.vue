<template>
  <div class="page-container">
    <!-- 统计卡片 -->
    <el-row :gutter="20" class="mb-20">
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-value warning">{{ stats.pendingCount }}</div>
          <div class="stat-label">待审核</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-value success">{{ stats.approvedCount }}</div>
          <div class="stat-label">已同意</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-value danger">{{ stats.rejectedCount }}</div>
          <div class="stat-label">已拒绝</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-value primary">{{ stats.totalCount }}</div>
          <div class="stat-label">总计</div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 今日退款统计 -->
    <el-card class="mb-20" v-if="stats.todayRefundCount > 0">
      <template #header>
        <span>今日退款统计</span>
      </template>
      <div class="today-stats">
        <span>今日退款 <b>{{ stats.todayRefundCount }}</b> 笔，</span>
        <span>累计金额 <b class="text-danger">¥{{ stats.todayRefundAmount }}</b></span>
      </div>
    </el-card>

    <!-- 搜索表单 -->
    <el-card class="mb-20">
      <el-form :inline="true">
        <el-form-item label="订单号">
          <el-input v-model="searchForm.orderNo" placeholder="请输入订单号" clearable />
        </el-form-item>
        <el-form-item label="退款状态">
          <el-select v-model="searchForm.status" placeholder="全部状态" clearable>
            <el-option label="待审核" value="pending" />
            <el-option label="已同意" value="approved" />
            <el-option label="已拒绝" value="rejected" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 数据表格 -->
    <el-card>
      <el-table :data="tableData" v-loading="loading" border stripe>
        <el-table-column prop="refundNo" label="退款单号" width="180" />
        <el-table-column prop="orderNo" label="订单号" width="180" />
        <el-table-column label="用户" width="140">
          <template #default="{ row }">
            <div class="user-info">
              <el-avatar :size="32" :src="row.order?.user?.avatar" />
              <span class="ml-8">{{ row.order?.user?.nickname || '-' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="退款金额" width="120">
          <template #default="{ row }">
            <span class="text-danger">¥{{ row.refundAmount }}</span>
          </template>
        </el-table-column>
        <el-table-column label="退款原因" min-width="140">
          <template #default="{ row }">
            {{ getReasonText(row.refundReason) }}
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusTagType(row.status)">
              {{ row.statusText }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="申请时间" width="170">
          <template #default="{ row }">
            {{ dayjs(row.applyTime).format('YYYY-MM-DD HH:mm') }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleDetail(row)">详情</el-button>
            <template v-if="row.status === 'pending'">
              <el-button type="success" link @click="handleApprove(row)">同意</el-button>
              <el-button type="danger" link @click="handleReject(row)">拒绝</el-button>
            </template>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-wrapper mt-20">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[20, 50, 100]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>

    <!-- 退款详情对话框 -->
    <el-dialog v-model="detailVisible" title="退款详情" width="700px" destroy-on-close>
      <el-descriptions :column="2" border v-if="currentDetail">
        <el-descriptions-item label="退款单号">{{ currentDetail.refundNo }}</el-descriptions-item>
        <el-descriptions-item label="订单号">{{ currentDetail.orderNo }}</el-descriptions-item>
        <el-descriptions-item label="退款金额">
          <span class="text-danger">¥{{ currentDetail.refundAmount }}</span>
        </el-descriptions-item>
        <el-descriptions-item label="原支付金额">¥{{ currentDetail.payAmount }}</el-descriptions-item>
        <el-descriptions-item label="退款原因">{{ getReasonText(currentDetail.refundReason) }}</el-descriptions-item>
        <el-descriptions-item label="申请类型">{{ currentDetail.applyType === 'full' ? '全额退款' : '部分退款' }}</el-descriptions-item>
        <el-descriptions-item label="退款说明" :span="2">{{ currentDetail.refundDesc || '-' }}</el-descriptions-item>
        <el-descriptions-item label="申请时间">{{ dayjs(currentDetail.applyTime).format('YYYY-MM-DD HH:mm:ss') }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="getStatusTagType(currentDetail.status)">{{ currentDetail.statusText }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="审核时间" v-if="currentDetail.auditTime">
          {{ dayjs(currentDetail.auditTime).format('YYYY-MM-DD HH:mm:ss') }}
        </el-descriptions-item>
        <el-descriptions-item label="审核备注" v-if="currentDetail.auditRemark" :span="2">
          {{ currentDetail.auditRemark }}
        </el-descriptions-item>
        <el-descriptions-item label="退款时间" v-if="currentDetail.refundTime">
          {{ dayjs(currentDetail.refundTime).format('YYYY-MM-DD HH:mm:ss') }}
        </el-descriptions-item>
      </el-descriptions>
    </el-dialog>

    <!-- 审核对话框 -->
    <el-dialog
      v-model="auditVisible"
      :title="auditType === 'approve' ? '同意退款' : '拒绝退款'"
      width="600px"
      destroy-on-close
    >
      <!-- 退款信息 -->
      <el-descriptions :column="1" border v-if="auditTarget">
        <el-descriptions-item label="订单号">{{ auditTarget.orderNo }}</el-descriptions-item>
        <el-descriptions-item label="退款金额">
          <span class="text-danger">¥{{ auditTarget.refundAmount }}</span>
        </el-descriptions-item>
        <el-descriptions-item label="退款原因">{{ getReasonText(auditTarget.refundReason) }}</el-descriptions-item>
        <el-descriptions-item label="退款说明" v-if="auditTarget.refundDesc">{{ auditTarget.refundDesc }}</el-descriptions-item>
      </el-descriptions>

      <!-- 操作按钮 -->
      <div class="audit-actions mt-20">
        <el-button type="danger" @click="auditType = 'reject'" v-if="auditType === 'approve'">拒绝退款</el-button>
      </div>

      <!-- 拒绝原因输入 -->
      <el-form v-if="auditType === 'reject'" :model="auditForm" label-width="80px" class="mt-20">
        <el-form-item label="拒绝原因" required>
          <el-input
            v-model="auditForm.reason"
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
        <el-button @click="auditVisible = false">取消</el-button>
        <el-button :type="auditType === 'approve' ? 'success' : 'danger'" @click="confirmAudit">
          {{ auditType === 'approve' ? '确认同意' : '确认拒绝' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getRefundList, getRefundStats, approveRefund, rejectRefund } from '@/api'
import type { RefundRecord } from '@/api'
import dayjs from 'dayjs'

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

const getStatusTagType = (status: string): 'primary' | 'success' | 'warning' | 'info' | 'danger' => {
  const map: Record<string, 'primary' | 'success' | 'warning' | 'info' | 'danger'> = {
    pending: 'warning',
    approved: 'success',
    rejected: 'danger',
  }
  return map[status] ?? 'info'
}

const loading = ref(false)
const tableData = ref<RefundRecord[]>([])
const stats = reactive({
  totalCount: 0,
  pendingCount: 0,
  approvedCount: 0,
  rejectedCount: 0,
  todayRefundCount: 0,
  todayRefundAmount: '0',
})

const searchForm = reactive({
  orderNo: '',
  status: '' as string,
})

const pagination = reactive({
  page: 1,
  pageSize: 20,
  total: 0,
  totalPage: 0,
})

// 详情对话框
const detailVisible = ref(false)
const currentDetail = ref<RefundRecord | null>(null)

// 审核对话框
const auditVisible = ref(false)
const auditType = ref<'approve' | 'reject'>('approve')
const auditTarget = ref<RefundRecord | null>(null)
const auditForm = reactive({
  reason: '',
})

const fetchData = async () => {
  loading.value = true
  try {
    const [listRes, statsRes] = await Promise.all([
      getRefundList({
        orderNo: searchForm.orderNo || undefined,
        status: searchForm.status || undefined,
        page: pagination.page,
        pageSize: pagination.pageSize,
      }),
      getRefundStats(),
    ])
    tableData.value = listRes.list
    pagination.total = listRes.pagination.total
    pagination.totalPage = listRes.pagination.totalPage
    Object.assign(stats, statsRes)
  } catch (e: any) {
    ElMessage.error(e.message || '加载数据失败')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.page = 1
  fetchData()
}

const handleReset = () => {
  searchForm.orderNo = ''
  searchForm.status = ''
  handleSearch()
}

const handlePageChange = (page: number) => {
  pagination.page = page
  fetchData()
}

const handleSizeChange = (size: number) => {
  pagination.pageSize = size
  pagination.page = 1
  fetchData()
}

const handleDetail = (row: RefundRecord) => {
  currentDetail.value = row
  detailVisible.value = true
}

const handleApprove = (row: RefundRecord) => {
  auditTarget.value = row
  auditType.value = 'approve'
  auditVisible.value = true
}

const handleReject = (row: RefundRecord) => {
  auditTarget.value = row
  auditType.value = 'reject'
  auditForm.reason = ''
  auditVisible.value = true
}

const confirmAudit = async () => {
  if (!auditTarget.value) return

  if (auditType.value === 'reject' && !auditForm.reason.trim()) {
    ElMessage.warning('请输入拒绝原因')
    return
  }

  try {
    if (auditType.value === 'approve') {
      await approveRefund(auditTarget.value.orderId)
    } else {
      await rejectRefund(auditTarget.value.orderId, auditForm.reason.trim())
    }
    ElMessage.success(auditType.value === 'approve' ? '退款已同意' : '退款已拒绝')
    auditVisible.value = false
    auditTarget.value = null
    await fetchData()
  } catch (e: any) {
    ElMessage.error(e.message || '操作失败')
  }
}

onMounted(() => {
  fetchData()
})
</script>

<style scoped>
.page-container {
  padding: 20px;
}

.stat-card {
  text-align: center;
}

.stat-value {
  font-size: 36px;
  font-weight: bold;
  margin-bottom: 8px;
}

.stat-value.warning { color: #e6a23c; }
.stat-value.success { color: #67c23a; }
.stat-value.danger { color: #f56c6c; }
.stat-value.primary { color: #409eff; }

.stat-label {
  font-size: 14px;
  color: #909399;
}

.today-stats {
  font-size: 14px;
  color: #606266;
}

.today-stats b {
  color: #303133;
}

.text-danger {
  color: #f56c6c;
  font-weight: bold;
}

.pagination-wrapper {
  display: flex;
  justify-content: flex-end;
}

.user-info {
  display: flex;
  align-items: center;
}

.audit-confirm-text {
  font-size: 14px;
  color: #606266;
  line-height: 1.6;
}

.mb-20 { margin-bottom: 20px; }
.ml-8 { margin-left: 8px; }
.mt-20 { margin-top: 20px; }
</style>
