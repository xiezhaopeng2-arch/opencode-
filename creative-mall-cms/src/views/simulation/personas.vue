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
          <template #header><span class="card-title">画像参数对比</span></template>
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
            <el-table-column prop="aiInsight" label="AI解读" min-width="180" show-overflow-tooltip />
          </el-table>
        </el-card>
      </el-col>
    </el-row>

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
import { simulationApi, type SimulationPersona } from '@/api/modules/simulation'
import { ElMessage } from 'element-plus'
import * as echarts from 'echarts'

const router = useRouter()
const personas = ref<SimulationPersona[]>([])
const pieChartRef = ref<HTMLElement>()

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
}
</style>
