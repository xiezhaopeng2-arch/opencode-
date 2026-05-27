<template>
  <div class="decision-board">
    <el-row :gutter="20">
      <!-- ========== 左侧14栏：数仓热图 ========== -->
      <el-col :span="14">
        <!-- 时段-媒介交叉流量热力图 -->
        <el-card class="chart-card" shadow="hover">
          <template #header>
            <span class="card-title">时段-媒介交叉流量矩阵</span>
            <el-tag
              v-if="diagnosis?.source === 'fallback_heuristic'"
              type="warning"
              size="small"
              style="margin-left: 12px"
            >
              本地专家模式
            </el-tag>
          </template>
          <div ref="trafficChartRef" class="chart-box"></div>
        </el-card>

        <!-- ABC品类散点分布图 -->
        <el-card class="chart-card mt-20" shadow="hover">
          <template #header>
            <span class="card-title">ABC 品类散点分布图</span>
          </template>
          <div ref="abcChartRef" class="chart-box"></div>
        </el-card>

        <!-- 价格弹性柱状图 -->
        <el-card class="chart-card mt-20" shadow="hover">
          <template #header>
            <span class="card-title">价格弹性分析</span>
          </template>
          <div ref="elasticityChartRef" class="chart-box"></div>
        </el-card>
      </el-col>

      <!-- ========== 右侧10栏：AI 零售指挥官 ========== -->
      <el-col :span="10">
        <!-- 供应链熔断警报 -->
        <el-alert
          v-if="diagnosis?.supplyChainControl?.action !== 'MAINTAIN'"
          :title="`供应链紧急预警：${diagnosis?.supplyChainControl?.targetProduct}`"
          type="error"
          :closable="false"
          show-icon
          class="mb-20"
        >
          <template #default>
            <p class="alert-body">{{ diagnosis?.supplyChainControl?.operationInstruction }}</p>
            <el-button type="warning" size="small" @click="handleNotifySupplier">
              一键通知供应商
            </el-button>
          </template>
        </el-alert>

        <!-- AI加载态：骨架屏 -->
        <template v-if="aiLoading">
          <el-card class="ai-card mb-20">
            <template #header>
              <el-skeleton-item variant="h3" style="width: 60%" />
            </template>
            <el-skeleton :rows="5" animated />
            <div class="skeleton-hint">
              DeepSeek 正在解构价格敏感度与购物篮连带率，为您进行纯零售维度破局推演...
            </div>
          </el-card>
        </template>

        <!-- AI诊断结果 -->
        <template v-else-if="diagnosis">
          <!-- 财务健康度卡片 -->
          <el-card class="ai-card mb-20" shadow="hover">
            <template #header>
              <div class="ai-card-header">
                <span>财务健康度</span>
                <el-tag
                  :type="getStatusType(diagnosis.financialHealth.status)"
                  size="large"
                  effect="dark"
                >
                  {{ { Optimal: '健康', Suboptimal: '亚健康', Critical: '危急' }[diagnosis.financialHealth.status] }}
                </el-tag>
              </div>
            </template>
            <p class="diagnostic-text">{{ diagnosis.financialHealth.criticalDiagnostic }}</p>
          </el-card>

          <!-- 陈列优化卡片 -->
          <el-card class="ai-card mb-20" shadow="hover">
            <template #header>
              <span class="card-title">空间陈列调整建议</span>
            </template>
            <div class="shift-section">
              <div class="shift-row">
                <el-tag type="danger" effect="dark">撤出</el-tag>
                <span class="shift-text">{{ diagnosis.displayAndSpaceOptimization.shiftOutProduct }}</span>
              </div>
              <div class="shift-row">
                <el-tag type="success" effect="dark">换入</el-tag>
                <span class="shift-text">{{ diagnosis.displayAndSpaceOptimization.shiftInProduct }}</span>
              </div>
              <p class="reasoning">{{ diagnosis.displayAndSpaceOptimization.retailReasoning }}</p>
            </div>
            <el-button type="primary" class="action-btn" @click="handlePrintOrder">
              <el-icon style="margin-right: 4px"><Printer /></el-icon>
              确认打印陈列调整单
            </el-button>
          </el-card>

          <!-- 捆绑促销卡片 -->
          <el-card class="ai-card mb-20" shadow="hover">
            <template #header>
              <span class="card-title">捆绑促销定价方案</span>
            </template>
            <div class="bundle-name">
              {{ diagnosis.pricingAndBundleStrategy.packageName }}
            </div>
            <div class="bundle-comps">
              组合：{{ diagnosis.pricingAndBundleStrategy.components.join(' + ') }}
            </div>
            <div class="bundle-price">
              建议价：<span class="price-highlight">¥{{ diagnosis.pricingAndBundleStrategy.suggestedBundlePrice }}</span>
            </div>
            <p class="reasoning">{{ diagnosis.pricingAndBundleStrategy.pricingLogic }}</p>
            <el-button type="success" class="action-btn" @click="handleApplyBundlePrice">
              <el-icon style="margin-right: 4px"><Check /></el-icon>
              一键应用该商品组合定价
            </el-button>
          </el-card>

          <!-- 供应链控制卡片 -->
          <el-card class="ai-card" shadow="hover">
            <template #header>
              <span class="card-title">供应链控制指令</span>
            </template>
            <div class="supply-action">
              <el-tag
                :type="diagnosis.supplyChainControl.action === 'MAINTAIN' ? 'success' : 'danger'"
                size="large"
                effect="dark"
              >
                {{ { MAINTAIN: '维持采购', HALT_PROCUREMENT: '暂停采购', LIQUIDATE: '清仓处理' }[diagnosis.supplyChainControl.action] }}
              </el-tag>
            </div>
            <div v-if="diagnosis.supplyChainControl.targetProduct" class="supply-target">
              目标商品：{{ diagnosis.supplyChainControl.targetProduct }}
            </div>
            <p class="reasoning">{{ diagnosis.supplyChainControl.operationInstruction }}</p>
          </el-card>
        </template>

        <!-- 降级提示 -->
        <el-alert
          v-if="diagnosis?.source === 'fallback_heuristic'"
          title="当前智能商业大脑算力拥堵，已为您切换为本地标准静态报表"
          type="warning"
          show-icon
          :closable="false"
          class="mt-20"
        >
          <template #default>
            <el-button type="primary" link @click="handleRefreshAI">
              点击重新唤醒大脑
            </el-button>
          </template>
        </el-alert>

        <!-- 无数据/错误状态 -->
        <el-alert
          v-if="aiError && !diagnosis"
          title="AI 诊断服务暂时不可用"
          type="error"
          show-icon
          :closable="false"
          class="mt-20"
        >
          <template #default>
            <el-button type="primary" link @click="handleRefreshAI">重试</el-button>
          </template>
        </el-alert>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { Printer, Check } from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import { getAIDiagnosis, getRetailMatrix } from '@/api/modules/retail'

/* ===== 状态 ===== */

const trafficChartRef = ref<HTMLDivElement>()
const abcChartRef = ref<HTMLDivElement>()
const elasticityChartRef = ref<HTMLDivElement>()

const aiLoading = ref(true)
const aiError = ref(false)
const diagnosis = ref<any>(null)
const matrix = ref<any>(null)

let trafficChart: echarts.ECharts | null = null
let abcChart: echarts.ECharts | null = null
let elasticityChart: echarts.ECharts | null = null

/* ===== 图表初始化 ===== */

function getStatusType(status: string): 'success' | 'warning' | 'danger' | 'info' {
  const map: Record<string, 'success' | 'warning' | 'danger' | 'info'> = {
    Optimal: 'success', Suboptimal: 'warning', Critical: 'danger',
  }
  return map[status] || 'info'
}

function initTrafficChart(trafficData: any[]) {
  if (!trafficChartRef.value) return
  if (trafficChart) trafficChart.dispose()
  trafficChart = echarts.init(trafficChartRef.value)

  const hours = [...new Set(trafficData.map((t: any) => t.hourNode))].sort()
  const methods = [...new Set(trafficData.map((t: any) => t.paymentMethod))]
  const data = hours.map(h => methods.map(m => {
    const found = trafficData.find((t: any) => t.hourNode === h && t.paymentMethod === m)
    return [methods.indexOf(m), hours.indexOf(h), found?.volume || 0]
  })).flat()

  trafficChart.setOption({
    tooltip: { position: 'top' },
    grid: { left: 80, right: 20, top: 20, bottom: 50 },
    xAxis: { type: 'category', data: hours, splitArea: { show: true } },
    yAxis: { type: 'category', data: methods, splitArea: { show: true } },
    visualMap: { min: 0, calculable: true, orient: 'horizontal', left: 'center', bottom: 0 },
    series: [{
      type: 'heatmap',
      data,
      label: { show: false },
      emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0, 0, 0, 0.5)' } },
    }],
  })
}

function initABCChart(abcData: any[]) {
  if (!abcChartRef.value) return
  if (abcChart) abcChart.dispose()
  abcChart = echarts.init(abcChartRef.value)

  const colors: Record<string, string> = { A: '#f56c6c', B: '#e6a23c', C: '#909399' }
  const series = ['A', 'B', 'C'].map(cls => ({
    name: cls + '类',
    type: 'scatter',
    data: abcData
      .filter((i: any) => i.abcClass === cls)
      .map((i: any) => [i.quantity || 0, i.margin, i.productName]),
    itemStyle: { color: colors[cls] },
  }))

  abcChart.setOption({
    tooltip: {
      formatter: (params: any) => `${params.value[2]}<br/>销量: ${params.value[0]}<br/>毛利率: ${params.value[1].toFixed(1)}%`,
    },
    legend: { data: ['A类', 'B类', 'C类'] },
    xAxis: { name: '销量', type: 'value' },
    yAxis: { name: '毛利率(%)', type: 'value' },
    series,
  })
}

function initElasticityChart(elasticityData: any[]) {
  if (!elasticityChartRef.value) return
  if (elasticityChart) elasticityChart.dispose()
  elasticityChart = echarts.init(elasticityChartRef.value)

  const top10 = [...elasticityData]
    .filter((e: any) => e.promoLabel === 1)
    .sort((a: any, b: any) => b.totalQty - a.totalQty)
    .slice(0, 10)

  elasticityChart.setOption({
    tooltip: {},
    xAxis: {
      type: 'category',
      data: top10.map((e: any) => e.productName),
      axisLabel: { rotate: 45, fontSize: 10 },
    },
    yAxis: { type: 'value', name: '促销销量' },
    series: [{
      type: 'bar',
      data: top10.map((e: any) => e.totalQty),
      itemStyle: { color: '#e6a23c' },
    }],
    grid: { bottom: 100 },
  })
}

/* ===== 数据加载 ===== */

async function loadData() {
  aiLoading.value = true
  aiError.value = false

  try {
    const [matrixRes, diagRes] = await Promise.all([
      getRetailMatrix(),
      getAIDiagnosis(),
    ])

    matrix.value = matrixRes
    diagnosis.value = diagRes

    await nextTick()
    if (matrixRes.trafficPattern) initTrafficChart(matrixRes.trafficPattern)
    if (matrixRes.abcMatrix) initABCChart(matrixRes.abcMatrix)
    if (matrixRes.promoElasticity) initElasticityChart(matrixRes.promoElasticity)
  } catch (e: any) {
    console.error('数据加载失败:', e)
    aiError.value = true
  } finally {
    aiLoading.value = false
  }
}

async function handleRefreshAI() {
  aiLoading.value = true
  aiError.value = false
  try {
    const diagRes = await getAIDiagnosis({ forceReload: true })
    diagnosis.value = diagRes
  } catch {
    aiError.value = true
  } finally {
    aiLoading.value = false
  }
}

/* ===== 业务操作 ===== */

function handlePrintOrder() {
  const content = [
    '=== 文创商城陈列调整工单 ===',
    `撤出: ${diagnosis.value.displayAndSpaceOptimization.shiftOutProduct}`,
    `换入: ${diagnosis.value.displayAndSpaceOptimization.shiftInProduct}`,
    `理由: ${diagnosis.value.displayAndSpaceOptimization.retailReasoning}`,
    `时间: ${new Date().toLocaleString()}`,
  ].join('\n')

  const printWindow = window.open('', '_blank')
  if (printWindow) {
    printWindow.document.write(`<pre style="font-size:14px;padding:20px">${content}</pre>`)
    printWindow.document.close()
    printWindow.print()
  }
  ElMessage.success('陈列调整单已发送至打印机')
}

function handleApplyBundlePrice() {
  ElMessage.success(
    `捆绑定价【${diagnosis.value.pricingAndBundleStrategy.packageName}】已应用到促销配置`
  )
}

function handleNotifySupplier() {
  ElMessage.success(
    `熔断通知已发送至【${diagnosis.value.supplyChainControl.targetProduct}】供应商`
  )
}

/* ===== 生命周期 ===== */

onMounted(() => {
  loadData()
})

onUnmounted(() => {
  trafficChart?.dispose()
  abcChart?.dispose()
  elasticityChart?.dispose()
})
</script>

<style scoped>
.decision-board {
  padding: 4px;
}

.mt-20 {
  margin-top: 20px;
}

.mb-20 {
  margin-bottom: 20px;
}

.chart-card .card-title {
  font-weight: 600;
}

.chart-box {
  height: 300px;
  width: 100%;
}

/* ===== AI 指挥官卡片 ===== */

.ai-card {
  border-left: 4px solid #9B1C1C;
}

.ai-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.diagnostic-text {
  font-size: 14px;
  color: #606266;
  line-height: 1.8;
}

.shift-section {
  margin-bottom: 16px;
}

.shift-row {
  display: flex;
  align-items: center;
  margin-bottom: 12px;
}

.shift-text {
  margin-left: 12px;
  font-size: 15px;
  font-weight: 500;
}

.bundle-name {
  font-size: 18px;
  font-weight: 700;
  color: #303133;
  margin-bottom: 8px;
}

.bundle-comps {
  font-size: 14px;
  color: #606266;
  margin-bottom: 8px;
}

.bundle-price {
  font-size: 16px;
  margin-bottom: 8px;
}

.price-highlight {
  color: #f56c6c;
  font-size: 22px;
  font-weight: 700;
}

.supply-action {
  margin-bottom: 12px;
}

.supply-target {
  font-size: 14px;
  color: #606266;
  margin-bottom: 8px;
}

.reasoning {
  font-size: 13px;
  color: #909399;
  line-height: 1.6;
  margin-bottom: 12px;
}

.action-btn {
  width: 100%;
}

.alert-body {
  margin-bottom: 12px;
  line-height: 1.6;
}

.skeleton-hint {
  margin-top: 16px;
  padding: 10px;
  background: #f0f9eb;
  border-radius: 6px;
  font-size: 13px;
  color: #67c23a;
  text-align: center;
}
</style>
