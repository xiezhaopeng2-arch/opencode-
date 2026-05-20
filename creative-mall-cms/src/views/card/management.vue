<template>
  <div class="page-container">
    <!-- 搜索表单 -->
    <el-card class="mb-20">
      <el-form :inline="true">
        <el-form-item label="卡号">
          <el-input v-model="searchForm.cardNo" placeholder="请输入卡号" clearable />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="全部状态" clearable>
            <el-option label="正常" value="active" />
            <el-option label="已冻结" value="frozen" />
            <el-option label="已过期" value="expired" />
            <el-option label="已作废" value="cancelled" />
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
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="cardNo" label="卡号" width="200" />
        <el-table-column label="余额" width="130">
          <template #default="{ row }">
            <span class="text-primary">¥{{ row.balance }}</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="110">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)" size="small">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="绑定用户" width="180">
          <template #default="{ row }">
            <span v-if="row.user">{{ row.user.nickname || row.user.phone || '-' }}</span>
            <el-tag v-else type="info" size="small">未绑定</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="有效期" width="160">
          <template #default="{ row }">
            <span>{{ row.expiryDate ? formatDate(row.expiryDate) : '长期有效' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="最后使用" width="160">
          <template #default="{ row }">
            <span>{{ row.lastUsedAt ? formatDate(row.lastUsedAt) : '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="160">
          <template #default="{ row }">
            <span>{{ formatDate(row.createdAt) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button size="small" @click="showDetail(row)">详情</el-button>
            <el-button
              v-if="row.status === 'active'"
              size="small"
              type="warning"
              @click="handleStatusChange(row, 'frozen')"
            >
              冻结
            </el-button>
            <el-button
              v-if="row.status === 'frozen'"
              size="small"
              type="success"
              @click="handleStatusChange(row, 'active')"
            >
              解冻
            </el-button>
            <el-button
              v-if="row.status === 'active' || row.status === 'frozen'"
              size="small"
              type="danger"
              @click="handleStatusChange(row, 'cancelled')"
            >
              作废
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-wrap">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handlePageChange"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>

    <!-- 详情弹窗 -->
    <el-dialog v-model="detailVisible" title="卡券详情" width="700px">
      <template v-if="detailCard">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="卡号">{{ detailCard.cardNo }}</el-descriptions-item>
          <el-descriptions-item label="余额">¥{{ detailCard.balance }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="getStatusType(detailCard.status)" size="small">
              {{ getStatusText(detailCard.status) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="有效期">
            {{ detailCard.expiryDate ? formatDate(detailCard.expiryDate) : '长期有效' }}
          </el-descriptions-item>
          <el-descriptions-item label="绑定用户">
            {{ detailCard.user ? (detailCard.user.nickname + ' (' + detailCard.user.phone + ')') : '未绑定' }}
          </el-descriptions-item>
          <el-descriptions-item label="最后使用">
            {{ detailCard.lastUsedAt ? formatDate(detailCard.lastUsedAt) : '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ formatDate(detailCard.createdAt) }}</el-descriptions-item>
          <el-descriptions-item label="更新时间">{{ formatDate(detailCard.updatedAt) }}</el-descriptions-item>
        </el-descriptions>

        <!-- 交易记录 -->
        <div class="tx-section" v-if="detailCard.transactions && detailCard.transactions.length > 0">
          <h4 class="tx-title">交易记录（最近50条）</h4>
          <el-table :data="detailCard.transactions" size="small" border stripe max-height="300">
            <el-table-column prop="id" label="ID" width="60" />
            <el-table-column label="类型" width="80">
              <template #default="{ row }">
                <el-tag :type="row.type === 'use' ? 'danger' : row.type === 'charge' ? 'success' : 'info'" size="small">
                  {{ getTxTypeText(row.type) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="金额" width="100">
              <template #default="{ row }">
                <span :class="row.type === 'use' ? 'text-danger' : 'text-success'">
                  {{ row.type === 'use' ? '-' : '+' }}¥{{ row.amount }}
                </span>
              </template>
            </el-table-column>
            <el-table-column label="交易后余额" width="120">
              <template #default="{ row }">¥{{ row.balanceAfter }}</template>
            </el-table-column>
            <el-table-column label="关联订单" width="100">
              <template #default="{ row }">{{ row.orderId || '-' }}</template>
            </el-table-column>
            <el-table-column prop="description" label="描述" min-width="150" />
            <el-table-column label="时间" width="160">
              <template #default="{ row }">{{ formatDate(row.createdAt) }}</template>
            </el-table-column>
          </el-table>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getCardList, getCardDetail, updateCardStatus, CardRecord, CardTransaction } from '@/api/modules/card'

const loading = ref(false)
const tableData = ref<CardRecord[]>([])
const detailVisible = ref(false)
const detailCard = ref<CardRecord | null>(null)

const searchForm = reactive({
  cardNo: '',
  status: '',
})

const pagination = reactive({
  page: 1,
  pageSize: 20,
  total: 0,
  totalPage: 0,
})

const statusMap: Record<string, string> = {
  active: '正常',
  frozen: '已冻结',
  expired: '已过期',
  cancelled: '已作废',
}

const txTypeMap: Record<string, string> = {
  charge: '充值',
  use: '消费',
  refund: '退款',
}

const getStatusText = (status: string) => statusMap[status] || status
const getTxTypeText = (type: string) => txTypeMap[type] || type

const getStatusType = (status: string) => {
  if (status === 'active') return 'success'
  if (status === 'frozen') return 'warning'
  return 'info'
}

const formatDate = (dateStr: string) => {
  const d = new Date(dateStr)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

const fetchList = async () => {
  try {
    loading.value = true
    const res = await getCardList({
      page: pagination.page,
      pageSize: pagination.pageSize,
      cardNo: searchForm.cardNo || undefined,
      status: searchForm.status || undefined,
    })
    tableData.value = res.list
    pagination.total = res.pagination.total
    pagination.totalPage = res.pagination.totalPage
  } catch (e) {
    ElMessage.error('获取卡券列表失败')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.page = 1
  fetchList()
}

const handleReset = () => {
  searchForm.cardNo = ''
  searchForm.status = ''
  pagination.page = 1
  fetchList()
}

const handlePageChange = () => {
  fetchList()
}

const showDetail = async (row: CardRecord) => {
  try {
    const data = await getCardDetail(row.id)
    detailCard.value = data
    detailVisible.value = true
  } catch (e) {
    ElMessage.error('获取卡券详情失败')
  }
}

const handleStatusChange = (row: CardRecord, newStatus: string) => {
  const statusText = getStatusText(newStatus)
  ElMessageBox.confirm(
    `确定要将卡号 ${row.cardNo} 的状态改为"${statusText}"吗？`,
    '确认操作',
    { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' }
  ).then(async () => {
    try {
      await updateCardStatus(row.id, newStatus)
      ElMessage.success('状态更新成功')
      fetchList()
    } catch (e) {
      ElMessage.error('状态更新失败')
    }
  }).catch(() => {})
}

onMounted(() => {
  fetchList()
})
</script>

<style scoped>
.page-container { padding: 20px; }
.mb-20 { margin-bottom: 20px; }
.pagination-wrap { margin-top: 20px; display: flex; justify-content: flex-end; }
.text-primary { color: #409eff; font-weight: bold; }
.text-danger { color: #f56c6c; }
.text-success { color: #67c23a; }
.tx-section { margin-top: 24px; }
.tx-title { font-size: 15px; font-weight: 600; margin-bottom: 12px; color: #303133; }
</style>
