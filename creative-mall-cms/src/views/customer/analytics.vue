<template>
  <div class="customer-analytics-container">
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span class="card-title">客户价值分析</span>
          <div class="filter-bar">
            <el-date-picker
              v-model="dateRange"
              type="daterange"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              format="YYYY-MM-DD"
              value-format="YYYY-MM-DD"
              @change="loadData"
            />
          </div>
        </div>
      </template>

      <el-row :gutter="20" class="summary-cards">
        <el-col :xs="24" :sm="12" :md="6">
          <div class="summary-card">
            <div class="summary-label">付费用户数</div>
            <div class="summary-value">{{ summary.totalBuyers }}</div>
          </div>
        </el-col>
        <el-col :xs="24" :sm="12" :md="6">
          <div class="summary-card">
            <div class="summary-label">复购率</div>
            <div class="summary-value">{{ summary.repurchaseRate }}%</div>
          </div>
        </el-col>
        <el-col :xs="24" :sm="12" :md="6">
          <div class="summary-card">
            <div class="summary-label">平均LTV</div>
            <div class="summary-value">¥{{ summary.avgLTV }}</div>
          </div>
        </el-col>
        <el-col :xs="24" :sm="12" :md="6">
          <div class="summary-card" :class="{ 'warning': summary.churnWarningCount > 0 }">
            <div class="summary-label">流失预警</div>
            <div class="summary-value">{{ summary.churnWarningCount }} 人</div>
          </div>
        </el-col>
      </el-row>

      <el-row :gutter="20">
        <el-col :xs="24" :lg="12">
          <el-card shadow="never" class="top-buyers-card">
            <template #header>
              <span class="sub-title">Top5 高价值客户</span>
            </template>
            <el-table :data="summary.topBuyers" style="width: 100%">
              <el-table-column prop="nickname" label="用户" width="100" />
              <el-table-column prop="totalSpent" label="累计消费" align="right">
                <template #default="{ row }">
                  ¥{{ row.totalSpent.toFixed(2) }}
                </template>
              </el-table-column>
              <el-table-column prop="orderCount" label="订单数" align="center" width="80" />
              <el-table-column prop="lastOrderDate" label="最近购买" width="120" />
            </el-table>
          </el-card>
        </el-col>
      </el-row>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import request from '@/api/request'

interface CustomerSummary {
  totalBuyers: number
  repurchaseRate: number
  avgLTV: number
  churnWarningCount: number
  topBuyers: Array<{
    userId: number
    nickname: string
    totalSpent: number
    orderCount: number
    lastOrderDate: string
  }>
}

const dateRange = ref<[string, string] | null>(null)
const summary = reactive<CustomerSummary>({
  totalBuyers: 0,
  repurchaseRate: 0,
  avgLTV: 0,
  churnWarningCount: 0,
  topBuyers: [],
})

const loadData = async () => {
  try {
    const params: any = {}
    if (dateRange.value && dateRange.value.length === 2) {
      params.startDate = dateRange.value[0]
      params.endDate = dateRange.value[1]
    }
    const res = await request.get('/stats/customers', { params }) as any
    Object.assign(summary, res)
  } catch (error) {
    console.error('加载客户数据失败:', error)
    ElMessage.error('加载客户数据失败')
  }
}

onMounted(() => {
  loadData()
})
</script>

<style scoped lang="scss">
.customer-analytics-container {
  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;

    .card-title {
      font-size: 16px;
      font-weight: 600;
    }
  }

  .summary-cards {
    margin-bottom: 20px;

    .summary-card {
      background: #f5f7fa;
      border-radius: 8px;
      padding: 20px;
      text-align: center;

      &.warning {
        background: #fef0f0;
        border: 1px solid #fde2e2;
      }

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

  .top-buyers-card {
    .sub-title {
      font-size: 14px;
      font-weight: 600;
    }
  }
}
</style>