<template>
  <div class="retail-dashboard">
    <!-- 顶部工具栏 -->
    <div class="toolbar">
      <div class="date-range">
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          format="YYYY-MM-DD"
          value-format="YYYY-MM-DD"
          :clearable="false"
          @change="onDateRangeChange"
        />
      </div>
      <div class="actions">
        <el-button type="primary" :loading="matrixLoading" @click="loadData">
          刷新数据
        </el-button>
        <el-button type="success" :loading="aiLoading" @click="runAIDiagnosis">
          <el-icon v-if="!aiLoading"><TrendCharts /></el-icon>
          AI 商业分析
        </el-button>
      </div>
    </div>

    <!-- 加载态 -->
    <template v-if="matrixLoading">
      <el-row :gutter="16" class="kpi-banner">
        <el-col v-for="i in 4" :key="i" :span="6">
          <el-skeleton animated class="kpi-skeleton">
            <template #template>
              <el-skeleton-item variant="text" style="width: 50%; height: 14px; margin-bottom: 8px" />
              <el-skeleton-item variant="h3" style="width: 70%; height: 32px" />
            </template>
          </el-skeleton>
        </el-col>
      </el-row>
    </template>

    <!-- ===== 全宽经营速报 + 差额拆解（第一屏） ===== -->
    <template v-else-if="matrix">
      <!-- 顶部 KPI 横条 -->
      <div class="kpi-banner">
        <div class="kpi-grid">
          <div class="kpi-item">
            <div class="kpi-label">实收金额
              <el-tooltip content="实际到账金额（剔除退货后）" placement="top"><el-icon class="kpi-tip"><QuestionFilled /></el-icon></el-tooltip>
            </div>
            <div class="kpi-value primary">¥{{ formatMoney(summary!.actualPaid) }}</div>
            <div class="kpi-sub">毛利率 {{ summary!.avgMargin.toFixed(1) }}%</div>
            <div class="kpi-comp" v-if="comparison && comparison.actualPaid > 0">
              <span :class="summary!.actualPaid - comparison.actualPaid >= 0 ? 'up' : 'down'">
                {{ summary!.actualPaid - comparison.actualPaid >= 0 ? '↑' : '↓' }}
              </span>
              <span class="comp-text">环比 {{ formatCompDiff(summary!.actualPaid - comparison.actualPaid) }}</span>
            </div>
          </div>
          <div class="kpi-divider" />
          <div class="kpi-item">
            <div class="kpi-label">成交笔数</div>
            <div class="kpi-value">{{ summary!.totalLineItems }}<span class="kpi-unit"> 笔</span></div>
            <div class="kpi-comp" v-if="comparison && comparison.totalLineItems > 0">
              <span :class="summary!.totalLineItems - comparison.totalLineItems >= 0 ? 'up' : 'down'">
                {{ summary!.totalLineItems - comparison.totalLineItems >= 0 ? '↑' : '↓' }}
              </span>
              <span class="comp-text">环比 {{ summary!.totalLineItems - comparison.totalLineItems >= 0 ? '+' : '' }}{{ summary!.totalLineItems - comparison.totalLineItems }} 笔</span>
            </div>
          </div>
          <div class="kpi-divider" />
          <div class="kpi-item">
            <div class="kpi-label">客单价</div>
            <div class="kpi-value">¥{{ summary!.avgOrderValue.toFixed(1) }}</div>
            <div class="kpi-comp" v-if="comparison && comparison.avgOrderValue > 0">
              <span :class="summary!.avgOrderValue - comparison.avgOrderValue >= 0 ? 'up' : 'down'">
                {{ summary!.avgOrderValue - comparison.avgOrderValue >= 0 ? '↑' : '↓' }}
              </span>
              <span class="comp-text">环比 ¥{{ (summary!.avgOrderValue - comparison.avgOrderValue).toFixed(1) }}</span>
            </div>
          </div>
          <div class="kpi-divider" />
          <div class="kpi-item">
            <div class="kpi-label">毛利额
              <el-tooltip content="营收减去成本后的利润" placement="top"><el-icon class="kpi-tip"><QuestionFilled /></el-icon></el-tooltip>
            </div>
            <div class="kpi-value">¥{{ formatMoney(summary!.totalProfit) }}</div>
            <div class="kpi-comp" v-if="comparison && comparison.totalProfit > 0">
              <span :class="summary!.totalProfit - comparison.totalProfit >= 0 ? 'up' : 'down'">
                {{ summary!.totalProfit - comparison.totalProfit >= 0 ? '↑' : '↓' }}
              </span>
              <span class="comp-text">环比 {{ formatCompDiff(summary!.totalProfit - comparison.totalProfit) }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 差额拆解 + 风险指标横条 -->
      <div class="second-row">
        <div class="discrepancy-strip">
          <div class="disc-label">差额拆解</div>
          <div class="disc-flow">
            <span>应收 <strong>¥{{ formatMoney(summary!.totalGmv) }}</strong></span>
            <span class="disc-arrow">→</span>
            <span class="text-danger">退货 -¥{{ formatMoney(summary!.discrepancy.refund) }}</span>
            <span class="disc-arrow">→</span>
            <span class="text-warning">折扣 -¥{{ formatMoney(summary!.discrepancy.manualDiscount) }}</span>
            <span class="disc-arrow">→</span>
            <span class="text-success">实收 <strong>¥{{ formatMoney(summary!.actualPaid) }}</strong></span>
          </div>
        </div>
        <div class="risk-strips">
          <el-tag :type="summary!.refundRate > 10 ? 'danger' : 'warning'" size="large" effect="plain">
            ⚠️ 退货率 {{ summary!.refundRate.toFixed(1) }}%
            <template v-if="comparison">
n                ({{ summary!.refundRate - comparison.refundRate >= 0 ? '+' : '' }}{{ (summary!.refundRate - comparison.refundRate).toFixed(1) }}%)
            </template>
          </el-tag>
          <el-tag type="warning" size="large" effect="plain">
            🎁 手工折扣 {{ summary!.manualDiscountRate.toFixed(1) }}%（均{{ summary!.manualDiscountAvgMagnitude ?? '—' }}折）
          </el-tag>
        </div>
      </div>

      <!-- ===== 左右分栏布局 ===== -->
      <el-row :gutter="16" class="main-row">
        <!-- 左侧：利润贡献 + 风险品 + 饭卡分群 -->
        <el-col :span="10">
          <!-- 利润贡献度 Top5 -->
          <el-card shadow="hover" class="left-card">
            <template #header>
              <span class="card-title">★ 利润贡献度 Top5</span>
              <el-tooltip content="各单品贡献的总利润百分比，命根子一眼看到" placement="top">
                <el-icon class="kpi-tip"><QuestionFilled /></el-icon>
              </el-tooltip>
            </template>
            <div class="profit-list">
              <div v-for="(p, idx) in summary!.starProducts" :key="p.name" class="profit-row">
                <span class="profit-rank">{{ idx + 1 }}</span>
                <span class="profit-name">{{ p.name }}</span>
                <el-progress
                  :percentage="p.profitShare"
                  :stroke-width="12"
                  :format="() => p.profitShare + '%'"
                  :color="'#6366f1'"
                  class="profit-bar"
                />
                <span class="profit-yuan">¥{{ formatMoney(p.profit) }}</span>
              </div>
            </div>
          </el-card>

          <!-- 风险品 -->
          <el-card shadow="hover" class="left-card mt-12">
            <template #header>
              <span class="card-title">⚠️ 风险品预警</span>
            </template>
            <div class="risk-list">
              <div v-for="p in summary!.slowMovingProducts.slice(0, 3)" :key="p.name" class="risk-row">
                <div class="risk-left">
                  <span class="risk-name">{{ p.name }}</span>
                  <el-tag
                    :type="p.riskLabel === '滞销+高退货' ? 'danger' : p.riskLabel === '高退货' ? 'warning' : 'info'"
                    size="small"
                  >{{ p.riskLabel }}</el-tag>
                </div>
                <div class="risk-right">
                  <span class="text-danger">{{ p.refundRate.toFixed(1) }}%</span>
                  <span class="risk-qty">销 {{ p.quantity }} 件</span>
                  <el-button size="small" text type="primary" @click="notifyManager(p)">
                    📢 通知店长
                  </el-button>
                </div>
              </div>
              <el-empty v-if="!summary!.slowMovingProducts.length" description="暂无风险品" :image-size="40" />
            </div>
          </el-card>

          <!-- 饭卡 vs 散客（数据不完整时隐藏） -->
          <el-card shadow="hover" class="left-card mt-12" v-if="summary!.staffVsVisitor.staffRevenue + summary!.staffVsVisitor.visitorRevenue > 0 && Math.abs(summary!.staffVsVisitor.staffRevenue + summary!.staffVsVisitor.visitorRevenue - summary!.actualPaid) / Math.max(summary!.actualPaid, 1) < 2">
            <template #header>
              <span class="card-title">👥 客群分群</span>
              <el-tooltip content="pos_sales.transactionType 暂无支付方式字段，数据仅供趋势参考" placement="top">
                <el-icon class="kpi-tip"><QuestionFilled /></el-icon>
              </el-tooltip>
            </template>
            <div class="seg-row">
              <div class="seg-block staff">
                <div class="seg-title">馆内职工（饭卡）</div>
                <div class="seg-revenue">¥{{ formatMoney(summary!.staffVsVisitor.staffRevenue) }}</div>
                <div class="seg-sub">{{ summary!.staffVsVisitor.staffOrders }} 笔</div>
              </div>
              <div class="seg-vs">vs</div>
              <div class="seg-block visitor">
                <div class="seg-title">散客（微信/支付宝）</div>
                <div class="seg-revenue">¥{{ formatMoney(summary!.staffVsVisitor.visitorRevenue) }}</div>
                <div class="seg-sub">{{ summary!.staffVsVisitor.visitorOrders }} 笔</div>
              </div>
            </div>
          </el-card>
          <!-- 数据不完整时的占位 -->
          <el-card shadow="hover" class="left-card mt-12" v-else>
            <template #header>
              <span class="card-title">👥 客群分群</span>
            </template>
            <el-empty description="饭卡/散客数据区分功能开发中，敬请期待" :image-size="40" />
          </el-card>

          <!-- 可折叠图表区 -->
          <el-collapse class="chart-collapse mt-12" v-model="chartCollapsed">
            <el-collapse-item title="📊 展开图表分析（点击）" name="charts">
              <!-- 时段流量热力图 -->
              <div class="chart-section">
                <div class="chart-title">时段流量分布</div>
                <div class="traffic-grid">
                  <div v-for="node in matrix.trafficPattern.slice(0, 12)" :key="node.hourNode" class="traffic-cell">
                    <div class="traffic-hour">{{ node.hourNode }}</div>
                    <div class="traffic-count">{{ node.count }}</div>
                  </div>
                </div>
              </div>
              <!-- ABC 分类 -->
              <div class="chart-section">
                <div class="chart-title">ABC 品类分布</div>
                <div class="abc-tags">
                  <el-tag v-for="item in matrix.abcMatrix.slice(0, 8)" :key="item.productName"
                    :type="item.abcClass === 'A' ? 'danger' : item.abcClass === 'B' ? 'warning' : 'info'"
                    size="small" class="abc-tag">
                    {{ item.abcClass }}: {{ item.productName }}
                  </el-tag>
                </div>
              </div>
            </el-collapse-item>
          </el-collapse>
        </el-col>

        <!-- 右侧：AI 诊断 -->
        <el-col :span="14">
          <template v-if="diagnosis">
            <el-alert
              v-if="diagnosisSource === 'fallback_heuristic'"
              title="本地规则引擎"
              type="warning"
              description="当前为本地规则引擎降级结果。建议在网络正常时点击刷新获取更精准的 AI 诊断。"
              :closable="false" show-icon class="mb-12"
            />

            <!-- 一句话总结 -->
            <el-card shadow="hover" class="ai-card mb-12">
              <div class="ai-summary">{{ diagnosis.oneLineSummary }}</div>
            </el-card>

            <!-- 好消息 + 坏消息 -->
            <el-row :gutter="12">
              <el-col :span="12" v-if="diagnosis.goodNews?.length">
                <el-card shadow="hover" class="ai-card">
                  <template #header><span class="ai-card-title">📈 好消息</span></template>
                  <div v-for="(item, i) in diagnosis.goodNews" :key="'g'+i" class="news-item good">{{ item }}</div>
                </el-card>
              </el-col>
              <el-col :span="12" v-if="diagnosis.badNews?.length">
                <el-card shadow="hover" class="ai-card">
                  <template #header><span class="ai-card-title">📉 需要注意</span></template>
                  <div v-for="(item, i) in diagnosis.badNews" :key="'b'+i" class="news-item bad">{{ item }}</div>
                </el-card>
              </el-col>
            </el-row>

            <!-- 建议 -->
            <el-card shadow="hover" class="ai-card mt-12" v-if="diagnosis.suggestions?.length">
              <template #header><span class="ai-card-title">📋 可以试试这样做</span></template>
              <div v-for="(s, i) in diagnosis.suggestions" :key="i" class="suggestion-row">
                <span class="sug-priority">{{ s.priority === 'today' ? '🔴 今天必须' : s.priority === 'thisWeek' ? '🟡 本周做' : '🟢 考虑' }}</span>
                <span class="sug-text">{{ s.text }}</span>
              </div>
            </el-card>

            <div class="source-tag mt-12">
              <el-tag size="small" :type="diagnosisSource === 'realtime_ai' ? 'success' : 'info'">
                {{ diagnosisSource === 'realtime_ai' ? '🤖 AI 实时分析' : diagnosisSource === 'fallback_heuristic' ? '📋 本地规则引擎' : '💾 缓存' }}
              </el-tag>
            </div>
          </template>

          <template v-else>
            <el-empty description="点击「AI 商业分析」获取诊断结果" :image-size="80" />
          </template>
        </el-col>
      </el-row>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { TrendCharts, QuestionFilled } from '@element-plus/icons-vue'
import { getRetailMatrix, getStoreDashboard, type AggregatedSummary, type StoreDashboardResponse } from '@/api/modules/retail'
import type { CompressedMatrix } from '@/api/modules/retail'

const dateRange = ref<[string, string]>([
  new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  new Date().toISOString().slice(0, 10),
])

const matrix = ref<CompressedMatrix | null>(null)
const comparison = ref<AggregatedSummary | null>(null)
const diagnosis = ref<StoreDashboardResponse['diagnosis'] | null>(null)
const diagnosisSource = ref<string>('')
const matrixLoading = ref(false)
const aiLoading = ref(false)
const chartCollapsed = ref<string[]>([])

const summary = computed(() => matrix.value?.summary ?? null)

function formatMoney(v: number): string {
  return (v || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function formatCompDiff(v: number): string {
  if (v === 0) return '—'
  return (v > 0 ? '+' : '') + (v / 10000).toFixed(2) + '万'
}

function getStatusType(status: string): 'success' | 'warning' | 'danger' | 'info' {
  return ({ Optimal: 'success', Suboptimal: 'warning', Critical: 'danger' } as const)[status] ?? 'info'
}

async function loadData() {
  const [startDate, endDate] = dateRange.value
  matrixLoading.value = true
  try {
    const [curr, prev] = await Promise.all([
      getRetailMatrix({ startDate, endDate }),
      getPreviousPeriodSummary(startDate, endDate),
    ])
    matrix.value = curr
    comparison.value = prev
  } catch (e: any) {
    ElMessage.error('加载数据失败：' + (e.message || ''))
  } finally {
    matrixLoading.value = false
  }
}

async function getPreviousPeriodSummary(startDate: string, endDate: string): Promise<AggregatedSummary | null> {
  try {
    const prevStart = getPreviousPeriodStart(startDate, endDate)
    const prevEnd = getPreviousPeriodEnd(startDate)
    const m = await getRetailMatrix({ startDate: prevStart, endDate: prevEnd })
    return m.summary ?? null
  } catch {
    return null
  }
}

function getPreviousPeriodStart(startDate: string, endDate: string): string {
  const start = new Date(startDate)
  const end = new Date(endDate)
  const duration = end.getTime() - start.getTime()
  const prevEnd = new Date(start.getTime() - 1)
  const prevStart = new Date(prevEnd.getTime() - duration)
  return prevStart.toISOString().slice(0, 10)
}

function getPreviousPeriodEnd(startDate: string): string {
  const start = new Date(startDate)
  const prevEnd = new Date(start.getTime() - 1)
  return prevEnd.toISOString().slice(0, 10)
}

async function runAIDiagnosis() {
  const [startDate, endDate] = dateRange.value
  aiLoading.value = true
  try {
    const result = await getStoreDashboard({ startDate, endDate })
    diagnosis.value = result.diagnosis
    diagnosisSource.value = result.diagnosisSource
    if (result.diagnosisSource === 'fallback_heuristic') {
      ElMessage.warning('DeepSeek 不可用，当前为本地规则引擎降级结果')
    } else {
      ElMessage.success('AI 分析完成')
    }
  } catch (e: any) {
    ElMessage.error('AI 分析失败：' + (e.message || ''))
  } finally {
    aiLoading.value = false
  }
}

function onDateRangeChange() {
  loadData()
}

// R1-4: 店员通知店长某个风险商品
function notifyManager(product: { name: string; refundRate: number; riskLabel: string }) {
  ElMessage.success(`已通知店长：${product.name}（${product.riskLabel}，退货率 ${product.refundRate.toFixed(1)}%），请留意后续处理。`)
  // TODO: Round 2 接入 feedbackService 发送真实通知
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.retail-dashboard { padding: 16px; background: #f5f7fa; min-height: 100vh; }
.toolbar { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; justify-content: space-between; background: #fff; padding: 12px 16px; border-radius: 8px; }
.date-range { display: flex; gap: 8px; }
.actions { display: flex; gap: 8px; }

/* KPI Banner */
.kpi-banner { background: #fff; border-radius: 8px; padding: 16px 20px; margin-bottom: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.06); }
.kpi-grid { display: flex; align-items: center; }
.kpi-item { flex: 1; text-align: center; }
.kpi-divider { width: 1px; height: 40px; background: #ebeef5; margin: 0 8px; }
.kpi-label { font-size: 12px; color: #909399; margin-bottom: 4px; display: flex; align-items: center; justify-content: center; gap: 4px; }
.kpi-tip { font-size: 11px; color: #c0c4cc; cursor: help; }
.kpi-value { font-size: 26px; font-weight: 700; color: #303133; line-height: 1.2; }
.kpi-value.primary { color: #409eff; }
.kpi-unit { font-size: 14px; font-weight: 400; color: #909399; }
.kpi-comp { font-size: 11px; color: #909399; margin-top: 2px; display: flex; align-items: center; justify-content: center; gap: 2px; }
.kpi-comp .up { color: #67c23a; font-weight: 700; }
.kpi-comp .down { color: #f56c6c; font-weight: 700; }
.kpi-sub { font-size: 11px; color: #909399; margin-top: 2px; text-align: center; }
.comp-text { color: #909399; }
.kpi-skeleton { padding: 16px; background: #fff; border-radius: 8px; }

/* Second row */
.second-row { display: flex; gap: 12px; margin-bottom: 16px; align-items: stretch; }
.discrepancy-strip { flex: 1; background: #fff; border-radius: 8px; padding: 12px 16px; box-shadow: 0 2px 8px rgba(0,0,0,0.06); display: flex; align-items: center; gap: 12px; }
.disc-label { font-size: 12px; color: #909399; font-weight: 600; flex-shrink: 0; }
.disc-flow { display: flex; align-items: center; gap: 8px; font-size: 13px; flex-wrap: wrap; }
.disc-arrow { color: #c0c4cc; }
.disc-flow .text-danger { color: #f56c6c; }
.disc-flow .text-warning { color: #e6a23c; }
.disc-flow .text-success { color: #67c23a; }
.risk-strips { display: flex; flex-direction: column; gap: 6px; justify-content: center; }

/* Main row */
.main-row { }
.left-card { margin-bottom: 12px; }
.mt-12 { margin-top: 12px; }
.card-title { font-weight: 600; font-size: 14px; }

/* Profit list */
.profit-list { display: flex; flex-direction: column; gap: 10px; }
.profit-row { display: flex; align-items: center; gap: 8px; }
.profit-rank { width: 16px; font-size: 12px; color: #909399; text-align: center; flex-shrink: 0; }
.profit-name { width: 80px; font-size: 12px; color: #303133; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex-shrink: 0; }
.profit-bar { flex: 1; }
.profit-yuan { width: 60px; font-size: 12px; color: #67c23a; text-align: right; flex-shrink: 0; }

/* Risk list */
.risk-list { display: flex; flex-direction: column; gap: 8px; }
.risk-row { display: flex; align-items: center; justify-content: space-between; }
.risk-left { display: flex; align-items: center; gap: 6px; }
.risk-name { font-size: 13px; color: #303133; }
.risk-right { display: flex; align-items: center; gap: 8px; font-size: 12px; }
.risk-qty { color: #909399; }
.text-danger { color: #f56c6c; }
.text-warning { color: #e6a23c; }
.text-success { color: #67c23a; }

/* Seg */
.seg-row { display: flex; align-items: center; gap: 12px; }
.seg-block { flex: 1; text-align: center; }
.seg-title { font-size: 12px; color: #909399; margin-bottom: 4px; }
.seg-revenue { font-size: 22px; font-weight: 700; color: #409eff; }
.seg-sub { font-size: 11px; color: #909399; }
.seg-vs { font-size: 12px; color: #c0c4cc; font-weight: 600; }

/* Chart collapse */
.chart-collapse { }
.chart-section { margin-bottom: 12px; }
.chart-title { font-size: 12px; color: #909399; margin-bottom: 8px; }
.traffic-grid { display: flex; flex-wrap: wrap; gap: 4px; }
.traffic-cell { width: 48px; text-align: center; background: #f5f7fa; border-radius: 4px; padding: 4px; }
.traffic-hour { font-size: 10px; color: #909399; }
.traffic-count { font-size: 14px; font-weight: 600; color: #409eff; }
.abc-tags { display: flex; flex-wrap: wrap; gap: 4px; }
.abc-tag { margin: 0; }

/* AI cards */
.ai-card { margin-bottom: 12px; }
.critical-card { border-left: 4px solid #f56c6c; }
.ai-header { display: flex; align-items: center; justify-content: space-between; }
.ai-card-title { font-weight: 600; font-size: 13px; }
.critical-text { font-size: 14px; color: #303133; line-height: 1.6; margin: 0; }
.decision-row { }
.mb-12 { margin-bottom: 12px; }
.mb-4 { margin-bottom: 4px; }
.df-name { font-size: 13px; font-weight: 600; color: #303133; margin-bottom: 6px; }
.df-items { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; margin-bottom: 4px; font-size: 12px; }
.df-price { font-size: 20px; font-weight: 700; color: #f56c6c; margin-bottom: 2px; }
.df-savings { font-size: 11px; color: #67c23a; }
.df-trigger { font-size: 12px; color: #606266; margin-bottom: 2px; }
.df-target { font-size: 12px; color: #606266; margin-bottom: 4px; display: flex; align-items: center; gap: 4px; }
.df-tier { font-size: 12px; color: #409eff; }
.df-action { font-size: 12px; color: #e6a23c; }
.shift-box { display: flex; flex-direction: column; align-items: center; gap: 4px; margin-bottom: 8px; }
.shift-row { display: flex; align-items: center; gap: 6px; font-size: 13px; }
.shift-arrow { font-size: 16px; color: #c0c4cc; }
.supply-target { font-size: 14px; font-weight: 600; color: #303133; margin-bottom: 6px; }
.ai-text-sm { font-size: 12px; color: #909399; line-height: 1.5; margin: 4px 0 0; }
</style>
