<template>
  <div class="simulation-personas">
    <el-page-header @back="router.push('/simulation/dashboard')" content="推演系统 - 画像详情" class="page-header" />

    <el-row :gutter="20" class="chart-row">
      <el-col :xs="24" :lg="10">
        <el-card shadow="never">
          <template #header><span class="card-title">画像占比</span></template>
          <div ref="pieChartRef" class="chart-container" />
        </el-card>
      </el-col>
      <el-col :xs="24" :lg="14">
        <el-card shadow="never">
          <template #header><span class="card-title">画像参数</span></template>
          <el-table :data="personas" size="small" border>
            <el-table-column prop="name" label="画像名称" min-width="120" />
            <el-table-column prop="populationShare" label="占比" width="80">
              <template #default="{ row }">{{ row.populationShare }}%</template>
            </el-table-column>
            <el-table-column prop="avgOrderValue" label="AOV" width="90">
              <template #default="{ row }">¥{{ row.avgOrderValue?.toFixed(0) }}</template>
            </el-table-column>
            <el-table-column prop="returnRate" label="退货率" width="90">
              <template #default="{ row }">{{ row.returnRate?.toFixed(2) }}%</template>
            </el-table-column>
            <el-table-column prop="priceElasticity" label="价格弹性" width="100" />
            <el-table-column label="活跃时段" width="120">
              <template #default="{ row }">{{ row.peakHourStart }}:00-{{ row.peakHourEnd }}:00</template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>

    <el-card v-if="insightCards.length > 0" shadow="never" class="insight-card">
      <template #header><span class="card-title">AI洞察分析</span></template>
      <el-row :gutter="16">
        <el-col v-for="card in insightCards" :key="card.name" :xs="24" :sm="12" :lg="6">
          <div class="insight-item">
            <div class="insight-header">
              <span class="persona-name">{{ card.name }}</span>
              <span class="value-score" :class="scoreClass(card.score)">{{ card.score }}分</span>
            </div>
            <div class="swot-section">
              <div class="swot-row">
                <span class="swot-label strength">优</span>
                <span class="swot-text">{{ card.strength }}</span>
              </div>
              <div class="swot-row">
                <span class="swot-label weakness">劣</span>
                <span class="swot-text">{{ card.weakness }}</span>
              </div>
              <div class="swot-row">
                <span class="swot-label opportunity">机</span>
                <span class="swot-text">{{ card.opportunity }}</span>
              </div>
              <div class="swot-row">
                <span class="swot-label threat">危</span>
                <span class="swot-text">{{ card.threat }}</span>
              </div>
            </div>
            <div class="pricing-hint">💰 {{ card.pricing }}</div>
            <div class="strategy-hint">📈 {{ card.strategy }}</div>
          </div>
        </el-col>
      </el-row>
    </el-card>

    <el-card shadow="never" class="category-prefs">
      <template #header><span class="card-title">品类偏好（各画像 Top 5）</span></template>
      <el-table :data="categoryPrefData" size="small" border>
        <el-table-column prop="persona" label="画像" width="120" fixed />
        <el-table-column prop="rank1" label="TOP 1" min-width="140" />
        <el-table-column prop="rank2" label="TOP 2" min-width="140" />
        <el-table-column prop="rank3" label="TOP 3" min-width="140" />
        <el-table-column prop="rank4" label="TOP 4" min-width="140" />
        <el-table-column prop="rank5" label="TOP 5" min-width="140" />
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { simulationApi, type SimulationPersona, type AiInsightJson } from '@/api/modules/simulation'
import { ElMessage } from 'element-plus'
import * as echarts from 'echarts'

const router = useRouter()
const personas = ref<SimulationPersona[]>([])
const pieChartRef = ref<HTMLElement>()

interface InsightCard {
  name: string
  score: number
  strength: string
  weakness: string
  opportunity: string
  threat: string
  pricing: string
  strategy: string
}

const insightCards = computed<InsightCard[]>(() => {
  return personas.value
    .map(p => {
      const insight = p.aiInsight
      if (!insight) return null
      if (typeof insight === 'string') {
        if (insight.length < 10) return null
        return { name: p.name, score: 50, strength: '-', weakness: '-', opportunity: '-', threat: '-', pricing: '暂无', strategy: insight } as InsightCard
      }
      const i = insight as AiInsightJson
      return {
        name: p.name,
        score: i.userValueScore,
        strength: i.swot.strengths[0] || '-',
        weakness: i.swot.weaknesses[0] || '-',
        opportunity: i.swot.opportunities[0] || '-',
        threat: i.swot.threats[0] || '-',
        pricing: i.recommendedPricing,
        strategy: i.growthStrategy,
      } as InsightCard
    })
    .filter((c): c is InsightCard => c !== null)
})

function scoreClass(score: number): string {
  if (score >= 80) return 'score-high'
  if (score >= 60) return 'score-mid'
  return 'score-low'
}

const categoryPrefData = computed(() => {
  return personas.value.map(p => {
    const sorted = Object.entries(p.categoryPrefs || {}).sort((a, b) => b[1] - a[1]).slice(0, 5)
    const row: Record<string, string> = { persona: p.name }
    sorted.forEach(([name, val], i) => {
      row[`rank${i + 1}`] = `${name} (${(val * 100).toFixed(0)}%)`
    })
    for (let i = sorted.length + 1; i <= 5; i++) row[`rank${i}`] = '-'
    return row
  })
})

function renderPieChart() {
  if (!pieChartRef.value || personas.value.length === 0) return
  const chart = echarts.init(pieChartRef.value)
  chart.setOption({
    tooltip: { trigger: 'item', formatter: '{b}: {c}%' },
    series: [{
      type: 'pie',
      radius: ['40%', '70%'],
      avoidLabelOverlap: false,
      itemStyle: { borderRadius: 10, borderColor: '#fff', borderWidth: 2 },
      label: { show: true, formatter: '{b}: {d}%' },
      data: personas.value.map(p => ({ value: p.populationShare, name: p.name })),
    }],
  })
  window.addEventListener('resize', () => chart.resize())
}

async function loadPersonas() {
  try {
    const data = await simulationApi.getPersonas()
    personas.value = data
    await nextTick()
    renderPieChart()
  } catch (e) {
    ElMessage.warning('画像数据不存在')
  }
}

onMounted(() => {
  loadPersonas()
})
</script>

<style scoped lang="scss">
.simulation-personas {
  .page-header { margin-bottom: 20px; }
  .chart-row { margin-bottom: 20px; }
  .card-title { font-size: 16px; font-weight: 600; }
  .chart-container { height: 350px; }
  .category-prefs { margin-bottom: 20px; }

  .insight-card { margin-bottom: 20px; }
  .insight-item {
    border: 1px solid #ebeef5;
    border-radius: 8px;
    padding: 12px;
    margin-bottom: 12px;
    background: #fafafa;
    min-height: 200px;
  }
  .insight-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;
    .persona-name { font-weight: 600; font-size: 14px; }
    .value-score {
      font-size: 18px;
      font-weight: bold;
      &.score-high { color: #67c23a; }
      &.score-mid { color: #e6a23c; }
      &.score-low { color: #f56c6c; }
    }
  }
  .swot-section { margin-bottom: 8px; }
  .swot-row {
    display: flex;
    align-items: flex-start;
    margin-bottom: 4px;
    font-size: 12px;
  }
  .swot-label {
    display: inline-block;
    width: 20px;
    height: 20px;
    line-height: 20px;
    text-align: center;
    border-radius: 4px;
    margin-right: 6px;
    font-size: 11px;
    font-weight: bold;
    &.strength { background: #f0f9eb; color: #67c23a; }
    &.weakness { background: #fef0f0; color: #f56c6c; }
    &.opportunity { background: #ecf5ff; color: #409eff; }
    &.threat { background: #fdf6ec; color: #e6a23c; }
  }
  .swot-text { color: #606266; line-height: 1.4; }
  .pricing-hint { font-size: 12px; color: #909399; margin-bottom: 4px; }
  .strategy-hint { font-size: 12px; color: #409eff; }
}
</style>
