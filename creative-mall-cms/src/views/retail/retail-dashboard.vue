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
        <el-button type="primary" :loading="summaryLoading" @click="loadSummary">
          刷新数据
        </el-button>
        <el-button type="success" :loading="aiLoading" @click="runAIDiagnosis">
          <el-icon v-if="!aiLoading"><TrendCharts /></el-icon>
          AI 商业分析
        </el-button>
      </div>
    </div>

    <!-- 加载态 -->
    <template v-if="summaryLoading">
      <el-row :gutter="20" class="stat-row">
        <el-col v-for="i in 4" :key="i" :span="6">
          <el-skeleton animated class="stat-skeleton">
            <template #template>
              <el-skeleton-item variant="text" style="width: 60%; height: 16px; margin-bottom: 8px" />
              <el-skeleton-item variant="h3" style="width: 40%; height: 32px" />
            </template>
          </el-skeleton>
        </el-col>
      </el-row>
    </template>

    <!-- 大盘核心指标 -->
    <template v-else-if="summary">
      <el-row :gutter="20" class="stat-row">
        <el-col :span="6">
          <div class="stat-card">
            <div class="stat-label">GMV</div>
            <div class="stat-value primary">¥{{ formatMoney(summary.totalGmv) }}</div>
            <div class="stat-sub">含退货原值</div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-card">
            <div class="stat-label">实收金额</div>
            <div class="stat-value success">¥{{ formatMoney(summary.actualPaid) }}</div>
            <div class="stat-sub">剔除退货</div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-card">
            <div class="stat-label">毛利额</div>
            <div class="stat-value">¥{{ formatMoney(summary.totalProfit) }}</div>
            <div class="stat-sub">毛利率 {{ summary.avgMargin.toFixed(1) }}%</div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-card">
            <div class="stat-label">客单价</div>
            <div class="stat-value">¥{{ summary.avgOrderValue.toFixed(1) }}</div>
            <div class="stat-sub">{{ summary.totalLineItems }} 笔交易</div>
          </div>
        </el-col>
      </el-row>

      <el-row :gutter="20" class="stat-row">
        <el-col :span="6">
          <div class="stat-card">
            <div class="stat-label">退货率</div>
            <div class="stat-value" :class="summary.refundRate > 10 ? 'danger' : 'warning'">{{ summary.refundRate.toFixed(1) }}%</div>
            <div class="stat-sub">{{ summary.refundCount }} 笔退货</div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-card">
            <div class="stat-label">手工折扣率</div>
            <div class="stat-value warning">{{ summary.manualDiscountRate.toFixed(1) }}%</div>
            <div class="stat-sub">均折扣力度 {{ summary.manualDiscountAvgMagnitude ?? '无数据' }}</div>
          </div>
        </el-col>
        <el-col :span="12">
          <div class="stat-card wide">
            <div class="stat-label">支付分布</div>
            <div class="payment-bars">
              <div v-for="(amount, channel) in summary.paymentDistribution" :key="channel" class="pay-bar-item">
                <span class="pay-channel">{{ channel }}</span>
                <el-progress :percentage="getPayPercent(amount)" :stroke-width="10" :format="() => '¥' + formatMoney(amount)" />
              </div>
            </div>
          </div>
        </el-col>
      </el-row>
    </template>

    <!-- 品类 + 单品矩阵 -->
    <el-row :gutter="20" class="section-row">
      <el-col :span="12">
        <el-card shadow="hover">
          <template #header>
            <span class="card-title">品类矩阵</span>
            <el-tag type="info" size="small">{{ summary?.categoryBreakdown?.length ?? 0 }} 个品类</el-tag>
          </template>
          <el-table :data="summary?.categoryBreakdown" stripe size="small">
            <el-table-column prop="category" label="品类" width="120" />
            <el-table-column prop="revenue" label="营收" align="right">
              <template #default="{ row }">¥{{ formatMoney(row.revenue) }}</template>
            </el-table-column>
            <el-table-column prop="quantity" label="销量" align="right" />
            <el-table-column prop="profit" label="毛利" align="right">
              <template #default="{ row }">¥{{ formatMoney(row.profit) }}</template>
            </el-table-column>
            <el-table-column prop="margin" label="毛利率" align="right">
              <template #default="{ row }">{{ row.margin.toFixed(1) }}%</template>
            </el-table-column>
            <el-table-column prop="returnRate" label="退货率" align="right">
              <template #default="{ row }">
                <span :class="row.returnRate > 10 ? 'text-danger' : ''">{{ row.returnRate.toFixed(1) }}%</span>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>

      <el-col :span="12">
        <el-card shadow="hover">
          <template #header>
            <span class="card-title">明星单品 TOP5</span>
          </template>
          <el-table :data="summary?.starProducts" stripe size="small">
            <el-table-column prop="name" label="商品名称" />
            <el-table-column prop="category" label="品类" width="100" />
            <el-table-column prop="revenue" label="营收" align="right">
              <template #default="{ row }">¥{{ formatMoney(row.revenue) }}</template>
            </el-table-column>
            <el-table-column prop="profit" label="毛利" align="right">
              <template #default="{ row }">¥{{ formatMoney(row.profit) }}</template>
            </el-table-column>
            <el-table-column prop="quantity" label="销量" align="right" />
          </el-table>
        </el-card>

        <el-card shadow="hover" class="mt-20">
          <template #header>
            <span class="card-title">滞销预警</span>
            <el-tag type="danger" size="small">多维评分</el-tag>
          </template>
          <el-table :data="summary?.slowMovingProducts" stripe size="small">
            <el-table-column prop="name" label="商品名称" />
            <el-table-column prop="category" label="品类" width="100" />
            <el-table-column prop="quantity" label="净销量" align="right" />
            <el-table-column label="风险评分" align="right">
              <template #default="{ row }">
                <el-tag :type="row.score > 0.8 ? 'danger' : 'warning'" size="small">{{ row.score.toFixed(3) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="建议" width="100">
              <template #default="{ row }">
                <span v-if="row.score > 0.8" class="text-danger">暂停采购</span>
                <span v-else class="text-warning">积分上架</span>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>

    <!-- AI 诊断结果 -->
    <template v-if="diagnosis">
      <el-divider content-position="left">AI 商业分析结论</el-divider>

      <el-alert
        v-if="diagnosis.source === 'fallback_heuristic'"
        title="本地专家模式"
        type="warning"
        description="当前为本地规则引擎降级结果，建议在网络正常时点击「AI 商业分析」获取更精准的 DeepSeek 诊断。"
        :closable="false"
        show-icon
        class="mb-16"
      />

      <el-row :gutter="20">
        <!-- 财务健康 -->
        <el-col :span="12">
          <el-card shadow="hover">
            <template #header>
              <div class="ai-header">
                <span>财务健康度</span>
                <el-tag :type="getStatusType(diagnosis.financialHealth?.status)" effect="dark" size="large">
                  {{ { Optimal: '健康', Suboptimal: '亚健康', Critical: '危急' }[diagnosis.financialHealth?.status] ?? '未知' }}
                </el-tag>
              </div>
            </template>
            <p class="ai-text">{{ diagnosis.financialHealth?.criticalDiagnostic }}</p>
          </el-card>
        </el-col>

        <!-- 供应链控制 -->
        <el-col :span="12">
          <el-card shadow="hover">
            <template #header>
              <div class="ai-header">
                <span>供应链控制</span>
                <el-tag :type="diagnosis.supplyChainControl?.action === 'MAINTAIN' ? 'success' : 'danger'" effect="dark">
                  {{ { MAINTAIN: '正常', HALT_PROCUREMENT: '暂停采购', LIQUIDATE: '清仓' }[diagnosis.supplyChainControl?.action] }}
                </el-tag>
              </div>
            </template>
            <p v-if="diagnosis.supplyChainControl?.targetProduct" class="ai-text">
              <strong>{{ diagnosis.supplyChainControl.targetProduct }}</strong>
            </p>
            <p class="ai-text">{{ diagnosis.supplyChainControl?.operationInstruction }}</p>
          </el-card>
        </el-col>
      </el-row>

      <el-row :gutter="20" class="mt-20">
        <!-- 三决策: 捆绑方案 -->
        <el-col :span="8">
          <el-card shadow="hover" class="decision-card">
            <template #header>
              <span class="card-title">📦 非遗雅礼捆绑</span>
            </template>
            <template v-if="diagnosis.decisionFramework?.bundling">
              <h4 class="bundle-name">{{ diagnosis.decisionFramework.bundling.packageName }}</h4>
              <div class="bundle-items">
                <el-tag type="danger">{{ diagnosis.decisionFramework.bundling.anchorProduct }}</el-tag>
                <span class="plus">+</span>
                <el-tag type="success">{{ diagnosis.decisionFramework.bundling.fillerProduct }}</el-tag>
              </div>
              <div class="bundle-price">
                <span class="price-num">¥{{ diagnosis.decisionFramework.bundling.suggestedPrice }}</span>
                <span class="price-tag">建议捆绑价</span>
              </div>
              <div class="savings">比单买节省 {{ diagnosis.decisionFramework.bundling.savingsPercent }}%</div>
              <p class="ai-text small">{{ diagnosis.decisionFramework.bundling.rationale }}</p>
            </template>
            <template v-else>
              <el-empty description="暂无捆绑方案" :image-size="60" />
            </template>
          </el-card>
        </el-col>

        <!-- 三决策: 交叉销售 -->
        <el-col :span="8">
          <el-card shadow="hover" class="decision-card">
            <template #header>
              <span class="card-title">🎯 交叉裂变</span>
            </template>
            <template v-if="diagnosis.decisionFramework?.crossSelling">
              <div class="cross-trigger">
                触发商品：<strong>{{ diagnosis.decisionFramework.crossSelling.triggerProduct }}</strong>
              </div>
              <div class="cross-target">
                引导至：<el-tag type="warning">{{ diagnosis.decisionFramework.crossSelling.targetCategory }}</el-tag>
              </div>
              <div class="discount-tiers">
                <div v-for="tier in diagnosis.decisionFramework.crossSelling.discountTiers" :key="tier.threshold" class="tier-item">
                  满 {{ tier.threshold }} → {{ tier.discount }}
                </div>
              </div>
              <p class="ai-text small">{{ diagnosis.decisionFramework.crossSelling.rationale }}</p>
            </template>
            <template v-else>
              <el-empty description="暂无交叉销售方案" :image-size="60" />
            </template>
          </el-card>
        </el-col>

        <!-- 三决策: 滞销治理 -->
        <el-col :span="8">
          <el-card shadow="hover" class="decision-card">
            <template #header>
              <span class="card-title">⚠️ 滞销品治理</span>
            </template>
            <template v-if="diagnosis.decisionFramework?.slowMovingGovernance">
              <div class="slow-target">
                目标：<strong>{{ diagnosis.decisionFramework.slowMovingGovernance.targetProduct }}</strong>
              </div>
              <div class="slow-issue">
                <el-tag :type="diagnosis.decisionFramework.slowMovingGovernance.issue === 'high_refund' ? 'danger' : 'warning'" size="small">
                  {{ { low_turnover: '低周转', high_refund: '高退货', both: '双重问题' }[diagnosis.decisionFramework.slowMovingGovernance.issue] }}
                </el-tag>
              </div>
              <div class="slow-action">
                建议：<strong>{{ diagnosis.decisionFramework.slowMovingGovernance.suggestedAction }}</strong>
              </div>
              <p class="ai-text small">{{ diagnosis.decisionFramework.slowMovingGovernance.detail }}</p>
            </template>
            <template v-else>
              <el-empty description="暂无滞销品预警" :image-size="60" />
            </template>
          </el-card>
        </el-col>
      </el-row>

      <el-row :gutter="20" class="mt-20">
        <!-- 陈列优化 -->
        <el-col :span="12">
          <el-card shadow="hover">
            <template #header><span class="card-title">空间陈列调整建议</span></template>
            <div class="shift-display">
              <div class="shift-row">
                <el-tag type="danger" effect="dark" size="large">撤出</el-tag>
                <span class="shift-product">{{ diagnosis.displayAndSpaceOptimization?.shiftOutProduct }}</span>
              </div>
              <div class="shift-arrow">↓</div>
              <div class="shift-row">
                <el-tag type="success" effect="dark" size="large">调入</el-tag>
                <span class="shift-product">{{ diagnosis.displayAndSpaceOptimization?.shiftInProduct }}</span>
              </div>
            </div>
            <p class="ai-text">{{ diagnosis.displayAndSpaceOptimization?.retailReasoning }}</p>
          </el-card>
        </el-col>

        <!-- 捆绑策略 -->
        <el-col :span="12">
          <el-card shadow="hover">
            <template #header><span class="card-title">定价与捆绑策略</span></template>
            <h4 class="bundle-name">{{ diagnosis.pricingAndBundleStrategy?.packageName }}</h4>
            <div class="bundle-components">
              <el-tag v-for="c in diagnosis.pricingAndBundleStrategy?.components" :key="c" type="info">{{ c }}</el-tag>
            </div>
            <div class="bundle-price">
              <span class="price-num">¥{{ diagnosis.pricingAndBundleStrategy?.suggestedBundlePrice }}</span>
              <span class="price-tag">建议捆绑价</span>
            </div>
            <p class="ai-text">{{ diagnosis.pricingAndBundleStrategy?.pricingLogic }}</p>
          </el-card>
        </el-col>
      </el-row>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { TrendCharts } from '@element-plus/icons-vue'
import { getAggregatedSummary, getAIDiagnosis, type AggregatedSummary, type AIDiagnosis } from '@/api/modules/retail'

const dateRange = ref<[string, string]>([
  new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  new Date().toISOString().slice(0, 10),
])

const summary = ref<AggregatedSummary | null>(null)
const diagnosis = ref<AIDiagnosis | null>(null)
const summaryLoading = ref(false)
const aiLoading = ref(false)

function formatMoney(v: number): string {
  return (v || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function getPayPercent(amount: number): number {
  if (!summary.value) return 0
  const total = Object.values(summary.value.paymentDistribution).reduce((s, v) => s + (v as number), 0) as number
  return total > 0 ? Math.round((amount / total) * 100) : 0
}

function getStatusType(status: string): 'success' | 'warning' | 'danger' | 'info' {
  const map: Record<string, 'success' | 'warning' | 'danger' | 'info'> = {
    Optimal: 'success',
    Suboptimal: 'warning',
    Critical: 'danger',
  }
  return map[status] ?? 'info'
}

async function loadSummary() {
  const [startDate, endDate] = dateRange.value
  summaryLoading.value = true
  try {
    summary.value = await getAggregatedSummary({ startDate, endDate })
  } catch (e: any) {
    ElMessage.error('加载大盘数据失败：' + (e.message || ''))
  } finally {
    summaryLoading.value = false
  }
}

async function runAIDiagnosis() {
  const [startDate, endDate] = dateRange.value
  aiLoading.value = true
  try {
    diagnosis.value = await getAIDiagnosis({ startDate, endDate })
    if (diagnosis.value.source === 'fallback_heuristic') {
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
  loadSummary()
}

onMounted(() => {
  loadSummary()
})
</script>

<style scoped>
.retail-dashboard { padding: 20px; }
.toolbar { display: flex; align-items: center; gap: 16px; margin-bottom: 20px; justify-content: space-between; }
.date-range { display: flex; gap: 8px; }
.actions { display: flex; gap: 8px; }

.stat-row { margin-bottom: 16px; }
.stat-card { background: #fff; border-radius: 8px; padding: 16px; box-shadow: 0 2px 8px rgba(0,0,0,0.08); }
.stat-card.wide { min-height: 80px; }
.stat-label { font-size: 13px; color: #909399; margin-bottom: 4px; }
.stat-value { font-size: 28px; font-weight: 700; line-height: 1.2; }
.stat-value.primary { color: #409eff; }
.stat-value.success { color: #67c23a; }
.stat-value.warning { color: #e6a23c; }
.stat-value.danger { color: #f56c6c; }
.stat-sub { font-size: 12px; color: #c0c4cc; margin-top: 4px; }

.payment-bars { display: flex; flex-direction: column; gap: 8px; }
.pay-bar-item { display: flex; align-items: center; gap: 8px; }
.pay-channel { width: 70px; font-size: 12px; color: #606266; flex-shrink: 0; }

.section-row { margin-bottom: 16px; }
.mt-20 { margin-top: 20px; }
.mb-16 { margin-bottom: 16px; }
.mb-20 { margin-bottom: 20px; }

.card-title { font-weight: 600; }

.ai-header { display: flex; align-items: center; justify-content: space-between; }
.ai-text { font-size: 14px; color: #303133; line-height: 1.6; }
.ai-text.small { font-size: 12px; color: #909399; }

.decision-card { height: 100%; }
.bundle-name { font-size: 14px; color: #303133; margin: 0 0 8px; }
.bundle-items { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.plus { color: #909399; }
.bundle-price { margin: 8px 0; }
.price-num { font-size: 24px; font-weight: 700; color: #f56c6c; }
.price-tag { font-size: 12px; color: #909399; margin-left: 4px; }
.savings { font-size: 12px; color: #67c23a; margin-bottom: 8px; }

.cross-trigger, .cross-target, .slow-target, .slow-action { font-size: 13px; margin-bottom: 6px; }
.discount-tiers { margin: 8px 0; }
.tier-item { font-size: 13px; color: #409eff; padding: 2px 0; }

.shift-display { display: flex; flex-direction: column; align-items: center; gap: 8px; margin-bottom: 12px; }
.shift-row { display: flex; align-items: center; gap: 8px; }
.shift-product { font-size: 15px; font-weight: 600; }
.shift-arrow { font-size: 20px; color: #c0c4cc; }

.bundle-components { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }

.text-danger { color: #f56c6c; }
.text-warning { color: #e6a23c; }

.stat-skeleton { padding: 16px; background: #fff; border-radius: 8px; }
</style>