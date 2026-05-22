<template>
  <div class="simulation-proposals">
    <el-page-header @back="router.push('/simulation/dashboard')" content="推演系统 - 推演提案" class="page-header" />

    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span class="card-title">提案列表</span>
          <div class="header-actions">
            <el-button size="small" @click="handleViewReport" :loading="reportLoading">查看报告</el-button>
            <el-button type="primary" size="small" @click="handleRunProposals" :loading="running">重新生成提案</el-button>
          </div>
        </div>
      </template>

      <el-table :data="proposals" size="small" border @row-click="handleRowClick" style="cursor: pointer">
        <el-table-column prop="title" label="提案名称" min-width="180" />
        <el-table-column prop="action_type" label="类型" width="110">
          <template #default="{ row }">
            <el-tag :type="getTypeColor(row.action_type)">{{ getTypeText(row.action_type) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="gmv_delta" label="GMV变化" width="110" sortable>
          <template #default="{ row }">
            <span v-if="row.gmv_delta != null" :class="row.gmv_delta >= 0 ? 'positive' : 'negative'">
              {{ row.gmv_delta >= 0 ? '+' : '' }}{{ row.gmv_delta?.toFixed(2) }}%
            </span>
            <span v-else class="pending">未模拟</span>
          </template>
        </el-table-column>
        <el-table-column label="置信区间" width="180">
          <template #default="{ row }">
            <span v-if="row.confidence_lower != null && row.confidence_upper != null">
              [{{ row.confidence_lower?.toFixed(2) }}, {{ row.confidence_upper?.toFixed(2) }}]
            </span>
            <span v-else class="pending">-</span>
          </template>
        </el-table-column>
        <el-table-column label="风险" width="100">
          <template #default="{ row }">
            <el-tag v-if="row.risk_flags && JSON.parse(row.risk_flags).length > 0" type="danger" size="small">有风险</el-tag>
            <el-tag v-else-if="row.gmv_delta != null" type="success" size="small">无风险</el-tag>
            <span v-else class="pending">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag v-if="row.status === 'active'" type="success" size="small">已执行</el-tag>
            <el-tag v-else-if="row.status === 'rejected'" type="info" size="small">已搁置</el-tag>
            <el-tag v-else-if="row.status === 'simulated'" type="warning" size="small">已模拟</el-tag>
            <el-tag v-else type="info" size="small">待模拟</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="260" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click.stop="handleSimulate(row)">重新模拟</el-button>
            <el-button v-if="row.gmv_delta != null" type="primary" link size="small" @click.stop="showChart(row)">效果对比</el-button>
            <el-button v-if="row.status === 'simulated' || row.status === 'rejected'" type="success" link size="small" @click.stop="handleSetStatus(row, 'active')">执行提案</el-button>
            <el-button v-if="row.status === 'active'" type="warning" link size="small" @click.stop="handleSetStatus(row, 'rejected')">搁置提案</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="detailVisible" title="提案详情" width="650px">
      <template v-if="selectedProposal">
        <el-descriptions :column="1" border>
          <el-descriptions-item label="提案名称">{{ selectedProposal.title }}</el-descriptions-item>
          <el-descriptions-item label="类型">{{ getTypeText(selectedProposal.action_type) }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag v-if="selectedProposal.status === 'active'" type="success" size="small">已执行</el-tag>
            <el-tag v-else-if="selectedProposal.status === 'rejected'" type="info" size="small">已搁置</el-tag>
            <el-tag v-else-if="selectedProposal.status === 'simulated'" type="warning" size="small">已模拟</el-tag>
            <el-tag v-else type="info" size="small">待模拟</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="针对薄弱环节">{{ selectedProposal.target_weakness }}</el-descriptions-item>
          <el-descriptions-item label="预期GMV提升">
            <span v-if="selectedProposal.gmv_delta != null" :class="selectedProposal.gmv_delta >= 0 ? 'positive' : 'negative'">
              {{ selectedProposal.gmv_delta >= 0 ? '+' : '' }}{{ selectedProposal.gmv_delta?.toFixed(2) }}%
            </span>
            <span v-else class="pending">未模拟</span>
          </el-descriptions-item>
          <el-descriptions-item label="预期利润提升" v-if="selectedProposal.profit_delta != null">
            {{ selectedProposal.profit_delta >= 0 ? '+' : '' }}{{ selectedProposal.profit_delta?.toFixed(2) }}%
          </el-descriptions-item>
          <el-descriptions-item label="置信区间" v-if="selectedProposal.confidence_lower != null">
            [{{ selectedProposal.confidence_lower?.toFixed(2) }}, {{ selectedProposal.confidence_upper?.toFixed(2) }}]
          </el-descriptions-item>
          <el-descriptions-item label="策略参数">
            <pre class="params-json">{{ formatParams(selectedProposal.params) }}</pre>
          </el-descriptions-item>
          <el-descriptions-item label="AI理由" v-if="selectedProposal.ai_rationale">{{ selectedProposal.ai_rationale }}</el-descriptions-item>
          <el-descriptions-item label="描述">{{ selectedProposal.description }}</el-descriptions-item>
        </el-descriptions>

        <!-- 效果对比图 -->
        <div class="chart-section" v-show="selectedProposal.gmv_delta != null">
          <div class="chart-title">模拟效果对比</div>
          <div ref="chartRef" class="chart-container" />
        </div>
      </template>
    </el-dialog>

    <el-dialog v-model="reportVisible" title="推演报告" width="700px" class="report-dialog">
      <div v-if="reportLoading" class="report-loading">加载中...</div>
      <div v-else-if="reportContent" class="report-content">{{ reportContent }}</div>
      <div v-else class="report-empty">暂无报告，请先生成提案并完成模拟</div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { simulationApi, type SimulationProposal } from '@/api/modules/simulation'
import { ElMessage } from 'element-plus'
import * as echarts from 'echarts'

const router = useRouter()
const proposals = ref<SimulationProposal[]>([])
const running = ref(false)
const detailVisible = ref(false)
const selectedProposal = ref<SimulationProposal | null>(null)
const reportVisible = ref(false)
const reportLoading = ref(false)
const reportContent = ref('')
const chartRef = ref<HTMLElement>()

function getTypeColor(type: string): 'primary' | 'success' | 'warning' | 'info' | 'danger' {
  const map: Record<string, any> = { bundling: 'primary', upsell: 'success', discount: 'warning', promotion: 'info' }
  return map[type] || 'info'
}

function getTypeText(type: string): string {
  const map: Record<string, string> = { bundling: '捆绑销售', upsell: '加价购', discount: '折扣', promotion: '促销' }
  return map[type] || type
}

function formatParams(params: string): string {
  try { return JSON.stringify(JSON.parse(params), null, 2) } catch { return params }
}

function handleRowClick(row: SimulationProposal) {
  selectedProposal.value = row
  detailVisible.value = true
  setTimeout(() => renderChart(), 300)
}

function showChart(row: SimulationProposal) {
  selectedProposal.value = row
  detailVisible.value = true
  setTimeout(() => renderChart(), 300)
}

function renderChart() {
  if (!chartRef.value || !selectedProposal.value) return
  const p = selectedProposal.value
  if (p.gmv_delta == null) return

  // ECharts 实例可能已存在，先 dispose 再 init
  const existing = echarts.getInstanceByDom(chartRef.value)
  if (existing) existing.dispose()
  const chart = echarts.init(chartRef.value)

  // 从 gmv_delta 反算当前 GMV（用 100 做基准）
  const currentGmv = 100
  const afterGmv = currentGmv * (1 + (p.gmv_delta || 0) / 100)
  const lower = currentGmv * (1 + (p.confidence_lower || 0) / 100)
  const upper = currentGmv * (1 + (p.confidence_upper || 0) / 100)

  chart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: 60, right: 30, top: 20, bottom: 30 },
    xAxis: { type: 'category', data: ['当前GMV', '模拟后GMV'], axisLabel: { fontSize: 12 } },
    yAxis: {
      type: 'value',
      axisLabel: { formatter: '{value}' },
      splitLine: { lineStyle: { type: 'dashed', color: '#e8e8e8' } },
    },
    series: [
      {
        type: 'bar',
        data: [
          { value: Math.round(currentGmv * 100) / 100, itemStyle: { color: '#909399' } },
          { value: Math.round(afterGmv * 100) / 100, itemStyle: { color: p.gmv_delta! >= 0 ? '#67c23a' : '#f56c6c' } },
        ],
        barWidth: 50,
        label: {
          show: true,
          position: 'top',
          formatter: (params: any) => {
            const val = params.value
            const base = currentGmv
            const delta = ((val - base) / base * 100).toFixed(1)
            return `${val.toFixed(1)}\n(${delta}%)`
          },
          fontSize: 11,
        },
      },
    ],
  })
  chart.setOption({
    series: [{
      type: 'bar',
      markLine: {
        silent: true,
        lineStyle: { color: '#e6a23c', type: 'dashed' },
        label: { formatter: '', position: 'start' },
        data: [
          { yAxis: Math.round(lower * 100) / 100, name: '置信下限' },
          { yAxis: Math.round(upper * 100) / 100, name: '置信上限' },
        ],
      },
    }],
  })
}

async function handleSimulate(row: SimulationProposal) {
  try {
    await simulationApi.simulateProposal(row.id)
    ElMessage.success('模拟完成')
    await loadProposals()
  } catch (e) {
    ElMessage.error('模拟失败')
  }
}

async function handleRunProposals() {
  running.value = true
  try {
    await simulationApi.runProposals()
    ElMessage.success('提案生成完成')
    await loadProposals()
  } catch (e) {
    ElMessage.error('提案生成失败')
  } finally {
    running.value = false
  }
}

async function handleViewReport() {
  reportLoading.value = true
  reportVisible.value = true
  try {
    const text = await simulationApi.getReport() as any
    reportContent.value = text || '暂无报告内容'
  } catch (e) {
    reportContent.value = '报告生成失败，请先运行推演生成提案。'
  } finally {
    reportLoading.value = false
  }
}

async function handleSetStatus(row: SimulationProposal, status: string) {
  try {
    await simulationApi.setProposalStatus(row.id, status)
    ElMessage.success(status === 'active' ? '提案已标记为执行' : '提案已搁置')
    await loadProposals()
  } catch (e) {
    ElMessage.error('操作失败')
  }
}

async function loadProposals() {
  try {
    const data = await simulationApi.getProposals()
    proposals.value = data
  } catch (e) {
    ElMessage.warning('提案数据不存在')
  }
}

onMounted(() => {
  loadProposals()
})
</script>

<style scoped lang="scss">
.simulation-proposals {
  .page-header { margin-bottom: 20px; }
  .card-header { display: flex; justify-content: space-between; align-items: center; }
  .header-actions { display: flex; gap: 8px; }
  .card-title { font-size: 16px; font-weight: 600; }
  .positive { color: #67c23a; font-weight: 600; }
  .negative { color: #f56c6c; font-weight: 600; }
  .params-json { background: #f5f7fa; padding: 12px; border-radius: 4px; font-size: 12px; margin: 0; }
  .pending { color: #909399; }
}

.report-dialog {
  .report-content {
    white-space: pre-wrap;
    line-height: 1.8;
    font-size: 14px;
    color: #303133;
    max-height: 500px;
    overflow-y: auto;
    padding: 4px 0;
  }
  .report-loading, .report-empty {
    text-align: center;
    color: #909399;
    padding: 40px 0;
    font-size: 14px;
  }
}

.chart-section {
  margin-top: 20px;
  .chart-title {
    font-size: 15px;
    font-weight: 600;
    color: #303133;
    margin-bottom: 10px;
    padding-left: 2px;
  }
  .chart-container {
    height: 220px;
    width: 100%;
  }
}
</style>
