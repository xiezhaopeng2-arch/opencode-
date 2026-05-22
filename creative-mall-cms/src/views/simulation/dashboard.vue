<template>
  <div class="simulation-dashboard">
    <el-page-header @back="router.push('/dashboard')" content="推演系统 - 基线概览" class="page-header" />

    <el-row :gutter="20" class="stat-cards">
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-value">¥{{ baseline.totalRevenue?.toLocaleString() || '0' }}</div>
          <div class="stat-label">总营收</div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-value">{{ baseline.totalTransactions || 0 }}</div>
          <div class="stat-label">交易笔数</div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-value">¥{{ baseline.avgOrderValue?.toFixed(2) || '0.00' }}</div>
          <div class="stat-label">平均客单价</div>
        </el-card>
      </el-col>
      <el-col :xs="24" :sm="12" :md="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-value">{{ baseline.returnRate?.toFixed(2) || '0.00' }}%</div>
          <div class="stat-label">退货率</div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20">
      <el-col :xs="24" :lg="12">
        <el-card shadow="never" class="section-card">
          <template #header>
            <span class="card-title">时段分布（24小时）</span>
          </template>
          <el-table :data="baseline.hourlyDistribution || []" size="small" max-height="400" border>
            <el-table-column prop="hour" label="时段" width="80">
              <template #default="{ row }">{{ row.hour }}:00</template>
            </el-table-column>
            <el-table-column prop="transactions" label="交易笔数" width="100" />
            <el-table-column prop="revenue" label="金额" width="120">
              <template #default="{ row }">¥{{ row.revenue?.toFixed(2) }}</template>
            </el-table-column>
            <el-table-column prop="avgOrderValue" label="客单价" width="100">
              <template #default="{ row }">¥{{ row.avgOrderValue?.toFixed(2) }}</template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>

      <el-col :xs="24" :lg="12">
        <el-card shadow="never" class="section-card">
          <template #header>
            <span class="card-title">品类结构（Top 15）</span>
          </template>
          <el-table :data="baseline.categoryBreakdown || []" size="small" max-height="400" border>
            <el-table-column prop="name" label="品类" min-width="120" />
            <el-table-column prop="revenue" label="营收" width="120">
              <template #default="{ row }">¥{{ row.revenue?.toFixed(0) }}</template>
            </el-table-column>
            <el-table-column prop="profitRate" label="毛利率" width="90">
              <template #default="{ row }">{{ row.profitRate?.toFixed(1) }}%</template>
            </el-table-column>
            <el-table-column prop="isolationScore" label="孤岛率" width="90">
              <template #default="{ row }">{{ row.isolationScore?.toFixed(1) }}%</template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never" class="section-card weak-spots">
      <template #header>
        <div class="card-header">
          <span class="card-title">薄弱环节</span>
          <el-button type="primary" size="small" @click="handleRunFull" :loading="running">重新推演</el-button>
        </div>
      </template>
      <el-row :gutter="20">
        <el-col :xs="24" :sm="8" v-for="spot in baseline.weakSpots || []" :key="spot.id">
          <el-alert :title="spot.name" :type="getSeverityType(spot.severity)" :closable="false" show-icon class="weak-alert">
            <template #default>
              <p>{{ spot.description }}</p>
              <p class="metric-text">指标：{{ spot.metric }} = {{ spot.currentValue }}</p>
            </template>
          </el-alert>
        </el-col>
        <el-col :xs="24" v-if="!baseline.weakSpots || baseline.weakSpots.length === 0">
          <el-empty description="暂无薄弱环节数据" />
        </el-col>
      </el-row>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { reactive, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { simulationApi, type BaselineReport } from '@/api/modules/simulation'
import { ElMessage } from 'element-plus'

const router = useRouter()
const baseline = reactive<Partial<BaselineReport>>({})
const running = ref(false)

function getSeverityType(severity: string): 'error' | 'warning' | 'info' {
  if (severity === 'high') return 'error'
  if (severity === 'medium') return 'warning'
  return 'info'
}

async function loadBaseline() {
  try {
    const data = await simulationApi.getBaseline()
    Object.assign(baseline, data)
  } catch (e) {
    ElMessage.warning('基线数据不存在，请先运行推演')
  }
}

async function handleRunFull() {
  running.value = true
  try {
    await simulationApi.runFull()
    ElMessage.success('推演完成')
    await loadBaseline()
  } catch (e) {
    ElMessage.error('推演失败')
  } finally {
    running.value = false
  }
}

onMounted(() => {
  loadBaseline()
})
</script>

<style scoped lang="scss">
.simulation-dashboard {
  .page-header {
    margin-bottom: 20px;
  }

  .stat-cards {
    margin-bottom: 20px;
  }

  .stat-card {
    text-align: center;
    padding: 10px 0;

    .stat-value {
      font-size: 28px;
      font-weight: 700;
      color: #303133;
    }

    .stat-label {
      font-size: 14px;
      color: #909399;
      margin-top: 8px;
    }
  }

  .section-card {
    margin-bottom: 20px;

    .card-title {
      font-size: 16px;
      font-weight: 600;
    }

    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
  }

  .weak-spots {
    .weak-alert {
      margin-bottom: 12px;

      .metric-text {
        margin-top: 8px;
        font-size: 13px;
        color: #606266;
      }
    }
  }
}
</style>
