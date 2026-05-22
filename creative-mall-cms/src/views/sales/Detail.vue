<template>
  <div class="sales-detail-container">
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span class="card-title">销售详情</span>
          <div class="filter-bar">
            <el-date-picker
              v-model="dateRange"
              type="daterange"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              format="YYYY-MM-DD"
              value-format="YYYY-MM-DD"
              @change="handleDateChange"
            />
            <el-button @click="resetFilter">重置</el-button>
          </div>
        </div>
      </template>

      <!-- 销售概览 -->
      <el-row :gutter="20" class="summary-cards">
        <el-col :xs="24" :sm="12" :md="6">
          <div class="summary-card">
            <div class="summary-label">总销售额</div>
            <div class="summary-value">¥{{ summary.totalSales.toFixed(2) }}</div>
          </div>
        </el-col>
        <el-col :xs="24" :sm="12" :md="6">
          <div class="summary-card">
            <div class="summary-label">订单数</div>
            <div class="summary-value">{{ summary.orderCount }}</div>
          </div>
        </el-col>
        <el-col :xs="24" :sm="12" :md="6">
          <div class="summary-card">
            <div class="summary-label">客单价</div>
            <div class="summary-value">¥{{ summary.avgOrderValue.toFixed(2) }}</div>
          </div>
        </el-col>
        <el-col :xs="24" :sm="12" :md="6">
          <div class="summary-card">
            <div class="summary-label">退款金额</div>
            <div class="summary-value">¥{{ summary.refundAmount.toFixed(2) }}</div>
          </div>
        </el-col>
      </el-row>

      <!-- 销售趋势图 -->
      <div class="trend-header">
        <span class="trend-title">销售趋势</span>
        <el-radio-group v-model="granularity" @change="handleGranularityChange">
          <el-radio-button value="hour">按小时</el-radio-button>
          <el-radio-button value="day">按日</el-radio-button>
          <el-radio-button value="month">按月</el-radio-button>
        </el-radio-group>
      </div>
      <div class="trend-chart" ref="chartRef"></div>

      <!-- 销售明细表格 -->
      <el-table :data="tableData" v-loading="loading" style="width: 100%" border>
        <el-table-column prop="category" label="类别" width="100" show-overflow-tooltip />
        <el-table-column prop="productName" label="品名" min-width="180" show-overflow-tooltip />
        <el-table-column prop="unit" label="单位" width="60" />
        <el-table-column prop="originalPrice" label="原价" width="80">
          <template #default="{ row }">
            ¥{{ (row.originalPrice || 0).toFixed(2) }}
          </template>
        </el-table-column>
        <el-table-column prop="price" label="售价" width="80">
          <template #default="{ row }">
            ¥{{ (row.price || 0).toFixed(2) }}
          </template>
        </el-table-column>
        <el-table-column prop="quantity" label="数量" width="60" align="right" />
        <el-table-column prop="amount" label="金额" width="100">
          <template #default="{ row }">
            ¥{{ (row.amount || 0).toFixed(2) }}
          </template>
        </el-table-column>
        <el-table-column prop="profit" label="销售毛利" width="100">
          <template #default="{ row }">
            ¥{{ (row.profit || 0).toFixed(2) }}
          </template>
        </el-table-column>
        <el-table-column prop="profitRate" label="毛利率%" width="80">
          <template #default="{ row }">
            {{ (row.profitRate || 0).toFixed(2) }}%
          </template>
        </el-table-column>
        <el-table-column prop="discount" label="折扣%" width="80">
          <template #default="{ row }">
            {{ (row.discount || 0).toFixed(2) }}%
          </template>
        </el-table-column>
        <el-table-column prop="promotionFlag" label="促销标识" width="100" show-overflow-tooltip />
        <el-table-column prop="payMethod" label="交易方式" width="100" />
        <el-table-column prop="createdAt" label="交易时间" width="160">
          <template #default="{ row }">
            {{ formatDate(row.createdAt) }}
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-wrapper">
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
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import { getSalesDetail, type SalesDetailItem, type SalesDetailTrend } from '@/api/modules/statistics'
import { ElMessage } from 'element-plus'
import * as echarts from 'echarts'

// 日期筛选
const dateRange = ref<[string, string] | null>(null)

// 加载状态
const loading = ref(false)

// 颗粒度
const granularity = ref<'hour' | 'day' | 'month'>('day')

// 销售概览
const summary = reactive({
  totalSales: 0,
  orderCount: 0,
  avgOrderValue: 0,
  refundAmount: 0,
})

// 趋势数据
const trendData = ref<SalesDetailTrend[]>([])

// 表格数据
const tableData = ref<SalesDetailItem[]>([])

// 分页
const pagination = reactive({
  page: 1,
  pageSize: 20,
  total: 0,
})

// 图表实例
const chartRef = ref<HTMLElement>()
let chartInstance: echarts.ECharts | null = null

// 加载数据
const loadData = async () => {
  loading.value = true
  try {
    const params: any = {
      page: pagination.page,
      pageSize: pagination.pageSize,
      granularity: granularity.value,
    }
    
    if (dateRange.value && dateRange.value.length === 2) {
      params.startDate = dateRange.value[0]
      params.endDate = dateRange.value[1]
    }
    
    const res = await getSalesDetail(params)
    
    // 更新概览数据
    summary.totalSales = res.summary.totalSales
    summary.orderCount = res.summary.orderCount
    summary.avgOrderValue = res.summary.avgOrderValue
    summary.refundAmount = res.summary.refundAmount
    
    // 更新趋势数据
    trendData.value = res.trend
    
    // 更新表格数据
    tableData.value = res.items
    
    // 更新分页
    pagination.total = res.pagination.total
    
    // 更新图表
    updateChart()
  } catch (error) {
    console.error('加载销售详情失败:', error)
    ElMessage.error('加载销售详情失败')
  } finally {
    loading.value = false
  }
}

// 日期筛选变化
const handleDateChange = () => {
  pagination.page = 1
  loadData()
}

// 颗粒度切换
const handleGranularityChange = () => {
  loadData()
}

// 重置筛选
const resetFilter = () => {
  dateRange.value = null
  pagination.page = 1
  loadData()
}

// 分页变化
const handleSizeChange = (size: number) => {
  pagination.pageSize = size
  pagination.page = 1
  loadData()
}

const handlePageChange = (page: number) => {
  pagination.page = page
  loadData()
}

// 格式化日期
const formatDate = (dateStr: string) => {
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// 更新图表
const updateChart = () => {
  if (!chartRef.value) return
  
  if (!chartInstance) {
    chartInstance = echarts.init(chartRef.value)
  }
  
  const labels = trendData.value.map((item) => item.label)
  const sales = trendData.value.map((item) => item.sales)
  const orders = trendData.value.map((item) => item.orders)
  
  const granularityTitle: Record<string, string> = {
    hour: '按小时',
    day: '按日',
    month: '按月',
  }
  
  const option: echarts.EChartsOption = {
    title: {
      text: `销售趋势（${granularityTitle[granularity.value] || '按日'}）`,
      left: 'center',
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'cross',
      },
    },
    legend: {
      data: ['销售额', '订单数'],
      top: 30,
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: labels,
      axisLabel: {
        rotate: granularity.value === 'hour' ? 45 : 0,
        fontSize: granularity.value === 'hour' ? 10 : 12,
      },
    },
    yAxis: [
      {
        type: 'value',
        name: '销售额（元）',
        position: 'left',
      },
      {
        type: 'value',
        name: '订单数',
        position: 'right',
      },
    ],
    series: [
      {
        name: '销售额',
        type: 'line',
        yAxisIndex: 0,
        data: sales,
        smooth: true,
        areaStyle: {
          opacity: 0.3,
        },
      },
      {
        name: '订单数',
        type: 'bar',
        yAxisIndex: 1,
        data: orders,
        barWidth: '40%',
      },
    ],
  }
  
  chartInstance.setOption(option)
}

// 组件挂载时加载数据
onMounted(() => {
  loadData()
  
  // 窗口大小变化时重新渲染图表
  window.addEventListener('resize', () => {
    chartInstance?.resize()
  })
})

// 组件卸载时销毁图表
onUnmounted(() => {
  chartInstance?.dispose()
  window.removeEventListener('resize', () => {
    chartInstance?.resize()
  })
})
</script>

<style scoped lang="scss">
.sales-detail-container {
  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    
    .card-title {
      font-size: 16px;
      font-weight: 600;
    }
    
    .filter-bar {
      display: flex;
      gap: 12px;
      align-items: center;
    }
  }
  
  .summary-cards {
    margin-bottom: 20px;
    
    .summary-card {
      background: #f5f7fa;
      border-radius: 8px;
      padding: 20px;
      text-align: center;
      
      .summary-label {
        font-size: 14px;
        color: #909399;
        margin-bottom: 8px;
      }
      
      .summary-value {
        font-size: 24px;
        font-weight: 600;
        color: #303133;
      }
    }
  }
  
  .trend-chart {
    width: 100%;
    height: 350px;
    margin-bottom: 20px;
  }
  
  .trend-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
    
    .trend-title {
      font-size: 15px;
      font-weight: 600;
      color: #303133;
    }
  }
  
  .pagination-wrapper {
    display: flex;
    justify-content: flex-end;
    margin-top: 20px;
  }
}
</style>
