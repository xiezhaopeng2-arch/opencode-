<template>
  <view class="decision-assistant">
    <!-- 加载骨架屏 -->
    <view v-if="loading" class="skeleton-area">
      <view class="skeleton-card" v-for="i in 3" :key="i">
        <view class="skeleton-title"></view>
        <view class="skeleton-line"></view>
        <view class="skeleton-line short"></view>
      </view>
    </view>

    <!-- 降级/错误提示 -->
    <view v-else-if="fallback" class="fallback-card">
      <view class="fallback-icon">⚠️</view>
      <text class="fallback-title">AI服务暂时不可用</text>
      <text class="fallback-desc">请检查网络后重试，或联系管理员</text>
      <button class="retry-btn" @click="refreshData">重新加载</button>
    </view>

    <!-- 正常数据展示 -->
    <template v-else-if="diagnosis">
      <!-- 卡片1：财务健康度 -->
      <view class="card health-card">
        <view class="card-header">
          <text class="card-title">财务健康度</text>
          <text
            class="health-status"
            :class="'status-' + (diagnosis?.financialHealth?.status || 'Suboptimal').toLowerCase()"
          >
            {{
              {
                Optimal: '健康',
                Suboptimal: '亚健康',
                Critical: '危急',
              }[diagnosis?.financialHealth?.status] || '分析中'
            }}
          </text>
        </view>
        <text class="diagnostic-text">
          {{ diagnosis?.financialHealth?.criticalDiagnostic || '正在从数据库提取经营指标...' }}
        </text>
        <text v-if="diagnosis?.source === 'fallback_heuristic'" class="source-tag">本地专家模式</text>
      </view>

      <!-- 卡片2：采购控制手风琴 -->
      <view class="card">
        <view class="card-header">
          <text class="card-title">采购控制</text>
        </view>

        <!-- 手风琴项1：进销存熔断指令 -->
        <view class="accordion-item" @click="toggleAccordion(0)">
          <view class="item-header">
            <text class="item-icon">🚨</text>
            <text class="item-label">进销存熔断指令</text>
            <text class="item-arrow">{{ accordionOpen[0] ? '∧' : '∨' }}</text>
          </view>
          <view v-if="accordionOpen[0]" class="item-body">
            <template v-if="diagnosis?.supplyChainControl?.action !== 'MAINTAIN'">
              <view class="alert-box">
                <text class="alert-label">目标商品</text>
                <text class="alert-value">{{ diagnosis?.supplyChainControl?.targetProduct }}</text>
              </view>
              <view class="instruction-box">
                <text class="instruct-text">{{ diagnosis?.supplyChainControl?.operationInstruction }}</text>
              </view>
              <button class="action-btn warning-btn" @click.stop="handleNotifySupplier">
                一键通知供应商
              </button>
            </template>
            <text v-else class="empty-text">当前无熔断指令，供应链状态正常</text>
          </view>
        </view>

        <!-- 手风琴项2：店内陈列变动指令 -->
        <view class="accordion-item" @click="toggleAccordion(1)">
          <view class="item-header">
            <text class="item-icon">📦</text>
            <text class="item-label">店内陈列变动指令</text>
            <text class="item-arrow">{{ accordionOpen[1] ? '∧' : '∨' }}</text>
          </view>
          <view v-if="accordionOpen[1]" class="item-body">
            <view class="shift-list">
              <view class="shift-item">
                <text class="shift-dot danger">●</text>
                <view class="shift-info">
                  <text class="shift-label">撤出黄金位</text>
                  <text class="shift-value danger">
                    {{ diagnosis?.displayAndSpaceOptimization?.shiftOutProduct || '—' }}
                  </text>
                </view>
              </view>
              <view class="shift-item">
                <text class="shift-dot success">●</text>
                <view class="shift-info">
                  <text class="shift-label">换入黄金位</text>
                  <text class="shift-value success">
                    {{ diagnosis?.displayAndSpaceOptimization?.shiftInProduct || '—' }}
                  </text>
                </view>
              </view>
            </view>
            <view class="reasoning-box">
              <text class="reasoning-title">调整理由</text>
              <text class="reasoning-text">
                {{ diagnosis?.displayAndSpaceOptimization?.retailReasoning || '—' }}
              </text>
            </view>
          </view>
        </view>

        <!-- 手风琴项3：捆绑定价方案 -->
        <view class="accordion-item" @click="toggleAccordion(2)">
          <view class="item-header">
            <text class="item-icon">💰</text>
            <text class="item-label">捆绑定价方案</text>
            <text class="item-arrow">{{ accordionOpen[2] ? '∧' : '∨' }}</text>
          </view>
          <view v-if="accordionOpen[2]" class="item-body">
            <view class="bundle-name">
              {{ diagnosis?.pricingAndBundleStrategy?.packageName || '—' }}
            </view>
            <view class="bundle-comps">
              组合商品：{{ (diagnosis?.pricingAndBundleStrategy?.components || []).join(' + ') }}
            </view>
            <view class="bundle-price">
              建议组合价：
              <text class="price-hl">
                ¥{{ diagnosis?.pricingAndBundleStrategy?.suggestedBundlePrice || 0 }}
              </text>
            </view>
            <text class="reasoning-text">
              {{ diagnosis?.pricingAndBundleStrategy?.pricingLogic || '—' }}
            </text>
          </view>
        </view>
      </view>

      <!-- 卡片3：数据来源 -->
      <view class="card meta-card">
        <text class="meta-text">
          数据来源：{{ { realtime_ai: 'DeepSeek 实时诊断', cache: '本地缓存', fallback_heuristic: '专家规则引擎' }[diagnosis?.source] || '—' }}
        </text>
        <text class="meta-refresh" @click="refreshData">强制刷新</text>
      </view>
    </template>

    <!-- 未登录提示 -->
    <view v-else class="login-card">
      <text class="login-text">请先登录后查看经营决策</text>
      <button class="login-btn" @click="goLogin">去登录</button>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getAIDiagnosis } from '@/api/retail'

/* ===== 状态 ===== */
const loading = ref(true)
const fallback = ref(false)
const diagnosis = ref(null)
const accordionOpen = ref([false, false, false])

/* ===== 方法 ===== */

function toggleAccordion(index) {
  accordionOpen.value[index] = !accordionOpen.value[index]
}

function handleNotifySupplier() {
  uni.showToast({ title: '供应商通知已发送', icon: 'success' })
}

async function refreshData() {
  loading.value = true
  fallback.value = false
  await loadData()
}

async function loadData() {
  const token = uni.getStorageSync('token')
  if (!token) {
    loading.value = false
    return
  }

  try {
    const res = await getAIDiagnosis()
    diagnosis.value = res
    fallback.value = false
  } catch (e) {
    console.error('AI诊断加载失败:', e)
    fallback.value = true
  } finally {
    loading.value = false
  }
}

function goLogin() {
  uni.navigateTo({ url: '/pages/user/login' })
}

onMounted(() => {
  loadData()
})
</script>

<style lang="scss" scoped>
.decision-assistant {
  min-height: 100vh;
  background-color: #f5f7fa;
  padding: 24rpx;
}

/* ===== 通用卡片 ===== */
.card {
  background: #fff;
  border-radius: 16rpx;
  padding: 32rpx;
  margin-bottom: 24rpx;
}
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24rpx;
}
.card-title {
  font-size: 32rpx;
  font-weight: 700;
  color: #303133;
}

/* ===== 健康度卡片 ===== */
.health-card .health-status {
  font-size: 44rpx;
  font-weight: 800;
}
.status-optimal { color: #67c23a; }
.status-suboptimal { color: #e6a23c; }
.status-critical { color: #f56c6c; }

.diagnostic-text {
  font-size: 28rpx;
  color: #606266;
  line-height: 1.7;
}
.source-tag {
  display: inline-block;
  margin-top: 16rpx;
  padding: 6rpx 16rpx;
  background: #fdf6ec;
  color: #e6a23c;
  font-size: 22rpx;
  border-radius: 6rpx;
}

/* ===== 手风琴 ===== */
.accordion-item {
  border-bottom: 1rpx solid #f0f0f0;
  &:last-child { border-bottom: none; }
}
.item-header {
  display: flex;
  align-items: center;
  padding: 24rpx 0;
}
.item-icon { font-size: 36rpx; margin-right: 16rpx; }
.item-label { flex: 1; font-size: 28rpx; color: #303133; }
.item-arrow { font-size: 28rpx; color: #c0c4cc; }
.item-body { padding: 8rpx 0 28rpx 52rpx; }

.alert-box {
  background: #fef0f0;
  padding: 20rpx;
  border-radius: 12rpx;
  margin-bottom: 20rpx;
}
.alert-label { font-size: 24rpx; color: #f56c6c; display: block; margin-bottom: 8rpx; }
.alert-value { font-size: 28rpx; color: #303133; font-weight: 600; }
.instruction-box {
  background: #fafafa;
  padding: 20rpx;
  border-radius: 12rpx;
  margin-bottom: 20rpx;
}
.instruct-text { font-size: 26rpx; color: #606266; line-height: 1.6; }

.empty-text { font-size: 26rpx; color: #909399; }

/* ===== 陈列清单 ===== */
.shift-list { margin-bottom: 20rpx; }
.shift-item {
  display: flex;
  margin-bottom: 16rpx;
}
.shift-dot { font-size: 20rpx; margin-right: 12rpx; margin-top: 4rpx; }
.shift-dot.danger { color: #f56c6c; }
.shift-dot.success { color: #67c23a; }
.shift-info { flex: 1; }
.shift-label { font-size: 22rpx; color: #909399; display: block; }
.shift-value { font-size: 28rpx; font-weight: 600; display: block; margin-top: 4rpx; }
.shift-value.danger { color: #f56c6c; }
.shift-value.success { color: #67c23a; }

/* ===== 捆绑定价 ===== */
.bundle-name { font-size: 32rpx; font-weight: 700; color: #303133; margin-bottom: 12rpx; }
.bundle-comps { font-size: 26rpx; color: #606266; margin-bottom: 12rpx; }
.bundle-price { font-size: 28rpx; color: #303133; margin-bottom: 16rpx; }
.price-hl { color: #f56c6c; font-size: 40rpx; font-weight: 800; }

.reasoning-box {
  background: #fafafa;
  padding: 20rpx;
  border-radius: 12rpx;
}
.reasoning-title { font-size: 24rpx; color: #909399; display: block; margin-bottom: 8rpx; }
.reasoning-text { font-size: 26rpx; color: #606266; line-height: 1.6; }

/* ===== 按钮 ===== */
.action-btn {
  margin-top: 16rpx;
  padding: 16rpx 0;
  border-radius: 10rpx;
  font-size: 28rpx;
}
.warning-btn {
  background: #e6a23c;
  color: #fff;
}

/* ===== 元数据卡片 ===== */
.meta-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.meta-text { font-size: 24rpx; color: #909399; }
.meta-refresh { font-size: 24rpx; color: #9B1C1C; font-weight: 600; }

/* ===== 骨架屏 ===== */
.skeleton-area { padding: 0; }
.skeleton-card {
  background: #fff;
  border-radius: 16rpx;
  padding: 32rpx;
  margin-bottom: 24rpx;
}
.skeleton-title {
  height: 36rpx;
  width: 50%;
  background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
  border-radius: 8rpx;
  margin-bottom: 20rpx;
}
.skeleton-line {
  height: 24rpx;
  width: 100%;
  background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
  border-radius: 8rpx;
  margin-bottom: 16rpx;
}
.skeleton-line.short { width: 70%; }

@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

/* ===== 降级/错误 ===== */
.fallback-card {
  background: #fff;
  border-radius: 16rpx;
  padding: 80rpx 40rpx;
  text-align: center;
}
.fallback-icon { font-size: 80rpx; display: block; margin-bottom: 24rpx; }
.fallback-title { font-size: 32rpx; font-weight: 700; color: #303133; display: block; margin-bottom: 12rpx; }
.fallback-desc { font-size: 26rpx; color: #909399; display: block; margin-bottom: 40rpx; }
.retry-btn {
  padding: 16rpx 48rpx;
  background: #9B1C1C;
  color: #fff;
  border-radius: 10rpx;
  font-size: 28rpx;
  display: inline-block;
}

/* ===== 未登录 ===== */
.login-card {
  background: #fff;
  border-radius: 16rpx;
  padding: 80rpx 40rpx;
  text-align: center;
}
.login-text { font-size: 28rpx; color: #909399; display: block; margin-bottom: 32rpx; }
.login-btn {
  padding: 16rpx 48rpx;
  background: #9B1C1C;
  color: #fff;
  border-radius: 10rpx;
  font-size: 28rpx;
  display: inline-block;
}
</style>
