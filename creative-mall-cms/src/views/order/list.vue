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
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getOrderList, shipOrder, cancelOrder, reviewRefund } from '@/api'
import dayjs from 'dayjs'

const router = useRouter()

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

function getStatusType(statusCode: number) {
  const types: Record<number, string> = {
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
    await ElMessageBox.confirm('确定要批准退款吗？', '审核退款', {
      confirmButtonText: '批准退款',
      cancelButtonText: '拒绝退款',
      type: 'warning',
    })
    // 用户点击了批准退款
    const { value } = await ElMessageBox.prompt('请输入退款理由（可选）', '批准退款', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
    })
    await reviewRefund(row.id, true, value || undefined)
    row.status = 7
    ElMessage.success('已批准退款')
  } catch (error: any) {
    // 用户点击了拒绝退款按钮
    if (error === 'cancel') {
      try {
        const { value } = await ElMessageBox.prompt('请输入拒绝理由（可选）', '拒绝退款', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
        })
        await reviewRefund(row.id, false, value || undefined)
        row.status = 2 // 恢复原状态为待发货
        ElMessage.success('已拒绝退款')
      } catch {
        // 取消操作
      }
    }
    // 其他错误（如网络错误）已在拦截器中处理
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
