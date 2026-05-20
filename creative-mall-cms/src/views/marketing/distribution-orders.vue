<template>
  <div class="page-container">
    <el-card class="mb-20">
      <el-form :inline="true" :model="searchForm">
        <el-form-item label="佣金状态">
          <el-select v-model="searchForm.status" placeholder="全部" clearable>
            <el-option label="待支付" value="pending" />
            <el-option label="已支付" value="paid" />
            <el-option label="已提现" value="withdrawn" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card>
      <el-table :data="tableData" v-loading="loading" border stripe show-summary :summary-method="getSummaries">
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="orderNo" label="订单号" width="180" />
        <el-table-column prop="merchantName" label="分销商" width="120" />
        <el-table-column label="订单金额" width="110" align="right">
          <template #default="{ row }">¥{{ row.totalAmount.toFixed(2) }}</template>
        </el-table-column>
        <el-table-column label="佣金" width="110" align="right">
          <template #default="{ row }">¥{{ row.commission.toFixed(2) }}</template>
        </el-table-column>
        <el-table-column label="佣金状态" width="110" align="center">
          <template #default="{ row }">
            <el-tag :type="statusMap[row.status]?.type || 'info'">
              {{ statusMap[row.status]?.label || row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="订单状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.orderStatus === 4 ? 'success' : 'warning'">
              {{ row.orderStatus === 4 ? '已完成' : '进行中' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="170">
          <template #default="{ row }">{{ dayjs(row.createdAt).format('YYYY-MM-DD HH:mm') }}</template>
        </el-table-column>
      </el-table>

      <div class="pagination-wrapper mt-20">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getDistributionOrders, type DistributionOrder } from '@/api'
import dayjs from 'dayjs'

const loading = ref(false)
const tableData = ref<DistributionOrder[]>([])
const totalCommission = ref(0)
const searchForm = reactive({ status: '' })
const pagination = reactive({ page: 1, pageSize: 20, total: 0 })

const statusMap: Record<string, { label: string; type: 'primary' | 'success' | 'warning' | 'info' | 'danger' | '' }> = {
  pending: { label: '待支付', type: 'warning' },
  paid: { label: '已支付', type: 'success' },
  withdrawn: { label: '已提现', type: 'info' },
}

async function fetchData() {
  loading.value = true
  try {
    const res = await getDistributionOrders({
      status: searchForm.status || undefined,
      page: pagination.page, pageSize: pagination.pageSize,
    })
    tableData.value = res.list
    pagination.total = res.pagination.total
    totalCommission.value = (res as any).totalCommission || 0
  } catch (e: any) { ElMessage.error(e.message || '获取数据失败') }
  finally { loading.value = false }
}

function getSummaries() {
  return ['合计', '', '', '', `¥${totalCommission.value.toFixed(2)}`, '', '', '']
}

function handleSearch() { pagination.page = 1; fetchData() }
function handleReset() { searchForm.status = ''; handleSearch() }
function handleSizeChange(s: number) { pagination.pageSize = s; pagination.page = 1; fetchData() }
function handlePageChange(p: number) { pagination.page = p; fetchData() }

onMounted(() => fetchData())
</script>

<style scoped>
.page-container { padding: 20px; }
.pagination-wrapper { display: flex; justify-content: flex-end; }
.mb-20 { margin-bottom: 20px; } .mt-20 { margin-top: 20px; }
</style>
