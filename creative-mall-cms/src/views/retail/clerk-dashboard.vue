<template>
  <div class="dashboard">
    <!-- ===== 顶栏 ===== -->
    <div class="toolbar">
      <div class="toolbar-left">
        <h2 class="page-title">📊 经营分析</h2>
        <span class="date-badge">{{ todayLabel }}</span>
        <el-tag v-if="data" :type="healthTagType" size="small" effect="dark">
          {{ data.diagnosis.healthLabel || '加载中' }}
        </el-tag>
      </div>
      <div class="toolbar-right">
        <el-date-picker v-model="dateRange" type="daterange" range-separator="至"
          start-placeholder="开始" end-placeholder="结束" format="MM-DD" value-format="YYYY-MM-DD"
          :clearable="false" size="small" @change="loadData" />
        <el-button size="small" type="primary" :loading="loading" @click="loadData">刷新</el-button>
        <el-button size="small" type="success" :disabled="!data" @click="exportHTML">📄 导出报告</el-button>
      </div>
    </div>

    <!-- 加载态 -->
    <template v-if="loading && !data">
      <el-skeleton :rows="3" animated />
      <el-row :gutter="10" class="kpi-row"><el-col v-for="i in 5" :key="i" :span="4"><el-skeleton animated class="kpi-skel" /></el-col></el-row>
    </template>

    <!-- 数据面板 -->
    <template v-else-if="data">
      <!-- ===== 一句话总结 + 对比 ===== -->
      <div class="summary-banner" :class="trendClass">
        <span class="summary-icon">{{ trendIcon }}</span>
        <div class="summary-body">
          <div class="summary-headline">{{ data.diagnosis.oneLineSummary || contrastText }}</div>
          <div v-if="data.comparison?.vsYesterday" class="summary-compare">
            {{ data.comparison.vsYesterday }}
            <span v-if="data.comparison?.vsLastWeek && data.comparison.vsLastWeek !== data.comparison.vsYesterday">
              · 上周同日：{{ data.comparison.vsLastWeek }}
            </span>
          </div>
        </div>
      </div>

      <!-- ===== KPI 卡片 ===== -->
      <div class="kpi-row">
        <div class="kpi-card" v-for="kpi in kpis" :key="kpi.label">
          <div class="kpi-label">{{ kpi.label }}</div>
          <div class="kpi-value" :style="{ color: kpi.color }">{{ kpi.value }}</div>
          <div class="kpi-sub">{{ kpi.sub }}</div>
        </div>
      </div>

      <!-- ===== 主内容：图表 + AI分析 ===== -->
      <el-row :gutter="12">
        <!-- 左列 -->
        <el-col :span="14">
          <el-card shadow="hover" class="chart-card">
            <template #header><span class="chart-title">🕐 一天中什么时候最忙</span></template>
            <div ref="trafficChartRef" class="chart-box"></div>
          </el-card>
          <el-card shadow="hover" class="chart-card mt-12">
            <template #header><span class="chart-title">💰 利润贡献排行</span></template>
            <div ref="profitChartRef" class="chart-box chart-box-sm"></div>
          </el-card>
        </el-col>

        <!-- 右列：AI 分析 -->
        <el-col :span="10">
          <!-- 好消息 -->
          <el-card shadow="hover" class="section-card" v-if="data.diagnosis.goodNews?.length">
            <template #header><span class="section-title">📈 好消息</span></template>
            <div v-for="(item, i) in data.diagnosis.goodNews" :key="'g'+i" class="news-item good">
              {{ item }}
            </div>
          </el-card>

          <!-- 坏消息 -->
          <el-card shadow="hover" class="section-card mt-12" v-if="data.diagnosis.badNews?.length">
            <template #header><span class="section-title">📉 需要注意</span></template>
            <div v-for="(item, i) in data.diagnosis.badNews" :key="'b'+i" class="news-item bad">
              {{ item }}
            </div>
          </el-card>

          <!-- 建议 -->
          <el-card shadow="hover" class="section-card mt-12" v-if="todayActions.length || weekActions.length">
            <template #header><span class="section-title">📋 可以试试这样做</span></template>
            <div v-if="!todayActions.length && !weekActions.length" class="empty-hint">暂无建议 👍</div>
            <div v-for="(s, i) in todayActions" :key="'t'+i" class="action-item">
              <span class="action-icon">🔴 今天必须</span>
              <span class="action-text">{{ s.text }}</span>
            </div>
            <div v-for="(s, i) in weekActions" :key="'w'+i" class="action-item">
              <span class="action-icon">🟡 本周做</span>
              <span class="action-text">{{ s.text }}</span>
            </div>
            <div v-for="(s, i) in considerActions" :key="'c'+i" class="action-item">
              <span class="action-icon">🟢 考虑</span>
              <span class="action-text">{{ s.text }}</span>
            </div>
          </el-card>

          <!-- AI 来源标签 -->
          <div class="source-tag mt-12" v-if="data.diagnosisSource">
            <el-tag size="small" :type="data.diagnosisSource === 'realtime_ai' ? 'success' : 'info'">
              {{ data.diagnosisSource === 'realtime_ai' ? '🤖 AI 实时分析' : data.diagnosisSource === 'fallback_heuristic' ? '📋 本地规则引擎' : '💾 缓存' }}
            </el-tag>
          </div>
        </el-col>
      </el-row>
    </template>

    <!-- 错误态 -->
    <template v-else-if="error">
      <el-empty description="加载失败"><el-button @click="loadData">重试</el-button></el-empty>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick, watch } from 'vue'
import { ElMessage } from 'element-plus'
import * as echarts from 'echarts'
import { getStoreDashboard, exportReportHTML, type StoreDashboardResponse } from '@/api/modules/retail'

// Date
const dateRange = ref<[string, string]>([
  new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  new Date().toISOString().slice(0, 10),
])
const todayLabel = computed(() => {
  const d = new Date()
  const wk = ['日', '一', '二', '三', '四', '五', '六']
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 星期${wk[d.getDay()]}`
})

// State
const data = ref<StoreDashboardResponse | null>(null)
const loading = ref(false)
const error = ref(false)

// Charts
const trafficChartRef = ref<HTMLElement | null>(null)
const profitChartRef = ref<HTMLElement | null>(null)
let trafficChart: echarts.ECharts | null = null
let profitChart: echarts.ECharts | null = null

// Computed — 建议分组
const todayActions = computed(() => data.value?.diagnosis.suggestions.filter(s => s.priority === 'today') || [])
const weekActions = computed(() => data.value?.diagnosis.suggestions.filter(s => s.priority === 'thisWeek') || [])
const considerActions = computed(() => data.value?.diagnosis.suggestions.filter(s => s.priority === 'consider') || [])

// 健康标签类型
const healthTagType = computed(() => {
  const s = data.value?.diagnosis.healthStatus
  return s === 'good' ? 'success' : s === 'caution' ? 'warning' : 'danger'
})

// 趋势判断
const trendClass = computed(() => {
  const c = data.value?.comparison
  if (!c?.yesterday) return 'flat'
  const diff = (data.value?.summary.actualPaid || 0) - (c.yesterday.actualPaid || 0)
  return diff > 100 ? 'up' : diff < -100 ? 'down' : 'flat'
})
const trendIcon = computed(() => {
  const t = trendClass.value
  return t === 'up' ? '📈' : t === 'down' ? '📉' : '➡️'
})

const contrastText = computed(() => {
  const c = data.value?.comparison
  const text = c?.vsYesterday || c?.vsLastWeek
  if (text) return text
  const s = data.value?.summary
  if (!s) return '暂无对比数据'
  return `实收 ¥${fmtNum(s.actualPaid)} · ${s.totalLineItems} 笔`
})

// KPI 卡片
const kpis = computed(() => {
  const s = data.value?.summary
  const c = data.value?.comparison?.yesterday
  if (!s) return []

  const diffTag = (cur: number, prev: number | undefined) => {
    if (prev == null || prev === 0) return ''
    const d = cur - prev
    if (Math.abs(d) < 0.01) return '→ 持平'
    const sign = d > 0 ? '+' : ''
    const v = Math.abs(d)
    return `${sign}${v >= 1000 ? (v / 10000).toFixed(1) + '万' : v.toFixed(0)}`
  }

  return [
    { label: '实收金额', value: `¥${fmtNum(s.actualPaid)}`, sub: c ? `${diffTag(s.actualPaid, c.actualPaid)} vs 昨天` : `利润率 ${s.avgMargin.toFixed(1)}%`, color: '#409eff' },
    { label: '成交数量', value: `${s.totalLineItems} 件`, sub: c ? `${diffTag(s.totalLineItems, c.totalLineItems)} vs 昨天` : `退货 ${s.refundCount} 笔`, color: '#303133' },
    { label: '退货', value: `${s.refundCount} 笔`, sub: `退货率 ${s.refundRate.toFixed(1)}%`, color: s.refundRate > 10 ? '#f56c6c' : '#e6a23c' },
    { label: '利润', value: `¥${fmtNum(s.totalProfit)}`, sub: c ? `${diffTag(s.totalProfit, c.totalProfit)} vs 昨天` : `利润率 ${s.avgMargin.toFixed(1)}%`, color: '#67c23a' },
    { label: '平均每单', value: `¥${s.avgOrderValue.toFixed(1)}`, sub: c ? `${diffTag(s.avgOrderValue, c.avgOrderValue)} vs 昨天` : `${s.totalLineItems} 件`, color: '#909399' },
  ]
})

function fmtNum(v: number): string {
  return (v || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

// Charts
function renderTrafficChart() {
  if (!trafficChartRef.value || !data.value?.trafficPattern?.length) return
  if (!trafficChart) trafficChart = echarts.init(trafficChartRef.value)
  const nodes = [...data.value.trafficPattern]
    .reduce((acc, n) => {
      const exist = acc.find(x => x.hourNode === n.hourNode)
      if (exist) { exist.count += n.count; return acc }
      acc.push({ hourNode: n.hourNode, count: n.count })
      return acc
    }, [] as { hourNode: string; count: number }[])
    .slice(0, 18)
  trafficChart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: 36, right: 12, top: 8, bottom: 24 },
    xAxis: { type: 'category', data: nodes.map(n => n.hourNode), axisLabel: { fontSize: 10 } },
    yAxis: { type: 'value', minInterval: 1, axisLabel: { fontSize: 10 } },
    series: [{
      type: 'bar', data: nodes.map(n => n.count),
      itemStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
        { offset: 0, color: '#409eff' }, { offset: 1, color: '#a0cfff' },
      ]), borderRadius: [4, 4, 0, 0] },
      barWidth: '60%',
    }],
  }, true)
}

function renderProfitChart() {
  if (!profitChartRef.value || !data.value?.summary?.starProducts?.length) return
  if (!profitChart) profitChart = echarts.init(profitChartRef.value)
  const products = [...(data.value?.summary?.starProducts || [])].reverse()
  profitChart.setOption({
    tooltip: { trigger: 'axis', formatter: (p: any) => `${p[0].name} 利润 ¥${p[0].value.toLocaleString()}` },
    grid: { left: 80, right: 40, top: 4, bottom: 4 },
    xAxis: { type: 'value', axisLabel: { fontSize: 10, formatter: (v: number) => v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v } },
    yAxis: { type: 'category', data: products.map(p => p.name.length > 6 ? p.name.slice(0, 6) + '…' : p.name), axisLabel: { fontSize: 11 } },
    series: [{
      type: 'bar', data: products.map(p => p.profit),
      itemStyle: { color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
        { offset: 0, color: '#6366f1' }, { offset: 1, color: '#a78bfa' },
      ]), borderRadius: [0, 4, 4, 0] },
      barWidth: '50%', label: { show: true, position: 'right', fontSize: 10, formatter: (p: any) => `¥${(p.value as number).toLocaleString()}` },
    }],
  }, true)
}

watch(() => data.value, () => {
  nextTick(() => { renderTrafficChart(); renderProfitChart() })
})

// Load
async function loadData() {
  const [startDate, endDate] = dateRange.value
  loading.value = true; error.value = false
  try {
    data.value = await getStoreDashboard({ startDate, endDate })
  } catch (e: any) {
    error.value = true
    ElMessage.error('加载失败：' + (e.message || ''))
  } finally {
    loading.value = false
  }
}

async function exportHTML() {
  const [startDate, endDate] = dateRange.value
  try {
    const html = await exportReportHTML({ startDate, endDate }) as string
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `文创店经营分析报告_${startDate}_${endDate}.html`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  } catch (e: any) {
    ElMessage.error(e.message || '导出失败')
  }
}

onMounted(() => loadData())
</script>

<style scoped>
.dashboard { padding: 12px; background: #f5f7fa; min-height: 100vh; }

.toolbar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
.toolbar-left { display: flex; align-items: center; gap: 10px; }
.page-title { font-size: 18px; font-weight: 700; margin: 0; color: #303133; }
.date-badge { font-size: 12px; color: #909399; }
.toolbar-right { display: flex; align-items: center; gap: 8px; }

/* Summary banner */
.summary-banner { padding: 14px 16px; border-radius: 8px; margin-bottom: 12px; display: flex; align-items: center; gap: 12px; }
.summary-banner.up { background: #f0f9eb; border-left: 4px solid #67c23a; }
.summary-banner.down { background: #fef0f0; border-left: 4px solid #f56c6c; }
.summary-banner.flat { background: #f5f7fa; border-left: 4px solid #c0c4cc; }
.summary-icon { font-size: 24px; flex-shrink: 0; }
.summary-headline { font-size: 15px; font-weight: 700; color: #303133; line-height: 1.4; }
.summary-compare { font-size: 12px; color: #909399; margin-top: 4px; }

/* KPI */
.kpi-row { display: flex; gap: 10px; margin-bottom: 12px; }
.kpi-card { flex: 1; background: #fff; border-radius: 8px; padding: 14px; text-align: center; box-shadow: 0 1px 4px rgba(0,0,0,0.06); }
.kpi-label { font-size: 11px; color: #909399; margin-bottom: 4px; }
.kpi-value { font-size: 24px; font-weight: 700; }
.kpi-sub { font-size: 11px; color: #909399; margin-top: 2px; }
.kpi-skel { height: 80px; background: #fff; border-radius: 8px; }

/* Charts */
.chart-card { }
.chart-title { font-size: 13px; font-weight: 600; }
.chart-box { width: 100%; height: 260px; }
.chart-box-sm { height: 200px; }
.mt-12 { margin-top: 12px; }

/* Section cards */
.section-card { }
.section-title { font-size: 13px; font-weight: 600; }
.empty-hint { font-size: 12px; color: #909399; text-align: center; padding: 16px 0; }

/* News items */
.news-item { font-size: 13px; padding: 8px 0; border-bottom: 1px solid #f0f0f0; line-height: 1.5; color: #303133; }
.news-item:last-child { border-bottom: none; }
.news-item.good::before { content: '✅ '; }
.news-item.bad::before { content: '⚠️ '; }

/* Actions */
.action-item { display: flex; gap: 6px; padding: 7px 0; border-bottom: 1px solid #f0f0f0; align-items: baseline; }
.action-item:last-child { border-bottom: none; }
.action-icon { font-size: 11px; color: #606266; flex-shrink: 0; white-space: nowrap; }
.action-text { font-size: 13px; color: #303133; line-height: 1.4; }

/* Source tag */
.source-tag { text-align: right; }
</style>
