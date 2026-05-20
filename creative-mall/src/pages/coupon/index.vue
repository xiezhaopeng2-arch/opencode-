<template>
  <view class="coupon-center-page">
    <!-- 页面头部 -->
    <view class="page-header">
      <text class="page-title">优惠券中心</text>
      <text class="page-subtitle">领取优惠券，购物更划算</text>
    </view>

    <!-- Tab 切换 -->
    <view class="tabs-wrapper">
      <view
        class="tab-item"
        :class="{ active: activeTab === 0 }"
        @click="switchTab(0)"
      >
        <text class="tab-text">可领取</text>
        <view class="tab-line" v-if="activeTab === 0"></view>
      </view>
      <view
        class="tab-item"
        :class="{ active: activeTab === 1 }"
        @click="switchTab(1)"
      >
        <text class="tab-text">
          我的券
          <text class="tab-badge" v-if="myCouponCount > 0">{{ myCouponCount }}</text>
        </text>
        <view class="tab-line" v-if="activeTab === 1"></view>
      </view>
    </view>

    <!-- ==================== Tab1: 可领取 ==================== -->
    <view class="tab-content" v-show="activeTab === 0">
      <!-- 加载中 -->
      <view class="loading-state" v-if="claimableLoading">
        <text class="loading-text">加载中...</text>
      </view>

      <!-- 加载失败 -->
      <view class="error-state" v-else-if="claimableError">
        <text class="error-icon">😞</text>
        <text class="error-text">加载失败</text>
        <view class="retry-btn" @click="fetchClaimableCoupons">
          <text class="retry-text">点击重试</text>
        </view>
      </view>

      <!-- 空状态 -->
      <view class="empty-state" v-else-if="claimableCoupons.length === 0">
        <text class="empty-icon">🎫</text>
        <text class="empty-text">暂无可领取的优惠券</text>
        <text class="empty-desc">新优惠券上架后会在这里展示</text>
      </view>

      <!-- 可领取券列表 -->
      <view class="coupon-list" v-else>
        <view
          class="coupon-card claimable"
          v-for="coupon in claimableCoupons"
          :key="coupon.id"
        >
          <!-- 左侧：面值 -->
          <view class="card-left">
            <view class="denomination">
              <text class="denom-symbol" v-if="coupon.discountType === 'fixed'">¥</text>
              <text class="denom-value">{{ formatDenomValue(coupon) }}</text>
              <text class="denom-suffix" v-if="coupon.discountType === 'percentage'">折</text>
            </view>
            <text class="denom-label" v-if="coupon.discountType === 'fixed'">优惠券</text>
            <text class="denom-label" v-else>折扣券</text>
          </view>

          <!-- 右侧：券信息 -->
          <view class="card-right">
            <text class="coupon-name">{{ coupon.name }}</text>
            <text class="coupon-condition" v-if="coupon.minAmount > 0">
              满{{ coupon.minAmount }}元可用
            </text>
            <text class="coupon-condition" v-else>无门槛使用</text>
            <text class="coupon-validity">
              {{ formatDate(coupon.startTime) }} - {{ formatDate(coupon.endTime) }}
            </text>
          </view>

          <!-- 底部按钮 -->
          <view class="card-footer">
            <view
              class="receive-btn"
              :class="{ loading: receivingId === coupon.id }"
              @click="handleReceive(coupon)"
              hover-class="receive-btn-hover"
            >
              <text v-if="receivingId === coupon.id">领取中...</text>
              <text v-else>立即领取</text>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- ==================== Tab2: 我的券 ==================== -->
    <view class="tab-content" v-show="activeTab === 1">
      <!-- 加载中 -->
      <view class="loading-state" v-if="myCouponsLoading">
        <text class="loading-text">加载中...</text>
      </view>

      <!-- 加载失败 -->
      <view class="error-state" v-else-if="myCouponsError">
        <text class="error-icon">😞</text>
        <text class="error-text">加载失败</text>
        <view class="retry-btn" @click="fetchMyCoupons">
          <text class="retry-text">点击重试</text>
        </view>
      </view>

      <!-- 空状态 -->
      <view class="empty-state" v-else-if="myCoupons.length === 0">
        <text class="empty-icon">📭</text>
        <text class="empty-text">还没有优惠券</text>
        <text class="empty-desc">去「可领取」Tab 领一张吧</text>
      </view>

      <!-- 我的券列表（按状态分组） -->
      <view class="my-coupon-section" v-else>
        <!-- 未使用 -->
        <template v-if="unusedCoupons.length > 0">
          <view class="section-header">
            <text class="section-title">未使用</text>
            <text class="section-count">{{ unusedCoupons.length }}张</text>
          </view>
          <view class="coupon-list">
            <view
              class="coupon-card my-coupon"
              v-for="coupon in unusedCoupons"
              :key="coupon.id"
            >
              <view class="card-left">
                <view class="denomination">
                  <text class="denom-symbol" v-if="coupon.discountType === 'fixed'">¥</text>
                  <text class="denom-value">{{ formatDenomValue(coupon) }}</text>
                  <text class="denom-suffix" v-if="coupon.discountType === 'percentage'">折</text>
                </view>
              </view>
              <view class="card-right">
                <text class="coupon-name">{{ coupon.name }}</text>
                <text class="coupon-condition" v-if="coupon.minAmount > 0">
                  满{{ coupon.minAmount }}元可用
                </text>
                <text class="coupon-condition" v-else>无门槛使用</text>
                <text class="coupon-validity">
                  {{ formatDate(coupon.startTime) }} - {{ formatDate(coupon.endTime) }}
                </text>
              </view>
              <view class="card-footer">
                <view class="use-btn" @click="handleUse" hover-class="use-btn-hover">
                  去使用
                </view>
              </view>
            </view>
          </view>
        </template>

        <!-- 已使用 -->
        <template v-if="usedCoupons.length > 0">
          <view class="section-header">
            <text class="section-title">已使用</text>
            <text class="section-count">{{ usedCoupons.length }}张</text>
          </view>
          <view class="coupon-list">
            <view
              class="coupon-card my-coupon disabled"
              v-for="coupon in usedCoupons"
              :key="coupon.id"
            >
              <view class="card-left">
                <view class="denomination">
                  <text class="denom-symbol" v-if="coupon.discountType === 'fixed'">¥</text>
                  <text class="denom-value">{{ formatDenomValue(coupon) }}</text>
                  <text class="denom-suffix" v-if="coupon.discountType === 'percentage'">折</text>
                </view>
              </view>
              <view class="card-right">
                <text class="coupon-name">{{ coupon.name }}</text>
                <text class="coupon-condition" v-if="coupon.minAmount > 0">
                  满{{ coupon.minAmount }}元可用
                </text>
                <text class="coupon-validity">
                  {{ formatDate(coupon.startTime) }} - {{ formatDate(coupon.endTime) }}
                </text>
              </view>
              <view class="card-footer">
                <text class="status-tag used-tag">已使用</text>
              </view>
              <view class="disabled-overlay"></view>
            </view>
          </view>
        </template>

        <!-- 已过期 -->
        <template v-if="expiredCoupons.length > 0">
          <view class="section-header">
            <text class="section-title">已过期</text>
            <text class="section-count">{{ expiredCoupons.length }}张</text>
          </view>
          <view class="coupon-list">
            <view
              class="coupon-card my-coupon disabled"
              v-for="coupon in expiredCoupons"
              :key="coupon.id"
            >
              <view class="card-left">
                <view class="denomination">
                  <text class="denom-symbol" v-if="coupon.discountType === 'fixed'">¥</text>
                  <text class="denom-value">{{ formatDenomValue(coupon) }}</text>
                  <text class="denom-suffix" v-if="coupon.discountType === 'percentage'">折</text>
                </view>
              </view>
              <view class="card-right">
                <text class="coupon-name">{{ coupon.name }}</text>
                <text class="coupon-condition" v-if="coupon.minAmount > 0">
                  满{{ coupon.minAmount }}元可用
                </text>
                <text class="coupon-validity">
                  {{ formatDate(coupon.startTime) }} - {{ formatDate(coupon.endTime) }}
                </text>
              </view>
              <view class="card-footer">
                <text class="status-tag expired-tag">已过期</text>
              </view>
              <view class="disabled-overlay"></view>
            </view>
          </view>
        </template>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import request from '@/utils/request'
import { useUserStore } from '@/stores/user'
import dayjs from 'dayjs'

// ==================== 类型定义 ====================
interface ClaimableCoupon {
  id: number
  name: string
  discountType: 'fixed' | 'percentage'
  discountValue: number
  minAmount: number
  startTime: string
  endTime: string
  images?: string[] | null
  [key: string]: any
}

interface MyCoupon {
  id: number
  couponId: number
  code: string
  name: string
  discountType: 'fixed' | 'percentage'
  discountValue: number
  minAmount: number
  startTime: string
  endTime: string
  status: 'unused' | 'used' | 'expired'
  acquiredTime: string
  usedTime: string | null
  isNewUserCoupon?: boolean
  templateName?: string
  [key: string]: any
}

// ==================== 状态 ====================
const userStore = useUserStore()
const userId = computed(() => userStore.userInfo?.id)

const activeTab = ref(0)

// Tab1: 可领取
const claimableCoupons = ref<ClaimableCoupon[]>([])
const claimableLoading = ref(false)
const claimableError = ref(false)
const receivingId = ref<number | null>(null)

// Tab2: 我的券
const myCoupons = ref<MyCoupon[]>([])
const myCouponsLoading = ref(false)
const myCouponsError = ref(false)
const myCouponsFetched = ref(false)

// ==================== 计算属性 ====================
const myCouponCount = computed(() => myCoupons.value.length)

const unusedCoupons = computed(() =>
  myCoupons.value.filter(c => c.status === 'unused')
)

const usedCoupons = computed(() =>
  myCoupons.value.filter(c => c.status === 'used')
)

const expiredCoupons = computed(() =>
  myCoupons.value.filter(c => c.status === 'expired')
)

// ==================== Tab 切换 ====================
const switchTab = (index: number) => {
  activeTab.value = index
  if (index === 0 && claimableCoupons.value.length === 0 && !claimableLoading.value) {
    fetchClaimableCoupons()
  }
  if (index === 1 && !myCouponsFetched.value && !myCouponsLoading.value) {
    fetchMyCoupons()
  }
}

// ==================== API: 可领取券列表 ====================
const fetchClaimableCoupons = async () => {
  claimableLoading.value = true
  claimableError.value = false
  try {
    // 用户端可领取列表 API（后端路由: /api/coupons/list）
    const res: any = await request.get('/api/coupons/list')
    console.log('[优惠券中心] 可领取列表 API 返回:', JSON.stringify(res))

    // 兼容多种响应格式
    const data = extractData(res)
    if (Array.isArray(data)) {
      claimableCoupons.value = data
    } else {
      console.warn('[优惠券中心] 可领取列表返回非数组，原始数据:', res)
      claimableCoupons.value = []
    }
  } catch (error: any) {
    console.error('[优惠券中心] 获取可领取券失败:', error)
    claimableError.value = true
    uni.showToast({ title: error.message || '获取优惠券失败', icon: 'none' })
  } finally {
    claimableLoading.value = false
  }
}

// ==================== API: 领取优惠券 ====================
const handleReceive = async (coupon: ClaimableCoupon) => {
  if (receivingId.value) return
  if (!userId.value) {
    uni.showToast({ title: '请先登录', icon: 'none' })
    return
  }

  receivingId.value = coupon.id
  try {
    // 用户端领取 API（后端路由: POST /api/coupons/receive）
    const res: any = await request.post('/api/coupons/receive', {
      couponId: coupon.id,
      userId: userId.value,
    })
    console.log('[优惠券中心] 领取 API 返回:', JSON.stringify(res))

    // 领取成功：从可领取列表移除
    claimableCoupons.value = claimableCoupons.value.filter(c => c.id !== coupon.id)
    uni.showToast({ title: '领取成功', icon: 'success' })

    // 刷新我的券列表
    myCouponsFetched.value = false
    fetchMyCoupons()
  } catch (error: any) {
    console.error('[优惠券中心] 领取优惠券失败:', error)
    uni.showToast({ title: error.message || '领取失败', icon: 'none' })
  } finally {
    receivingId.value = null
  }
}

// ==================== API: 我的券列表 ====================
const fetchMyCoupons = async () => {
  if (!userId.value) {
    myCouponsError.value = true
    return
  }

  myCouponsLoading.value = true
  myCouponsError.value = false
  try {
    // 用户领取记录（后端路由: GET /api/coupons/acquire-records/:userId）
    const res: any = await request.get(`/api/coupons/acquire-records/${userId.value}`)
    console.log('[优惠券中心] 我的券 API 返回:', JSON.stringify(res))

    const data = extractData(res)
    if (Array.isArray(data)) {
      myCoupons.value = data
    } else {
      console.warn('[优惠券中心] 我的券返回非数组，原始数据:', res)
      myCoupons.value = []
    }
    myCouponsFetched.value = true
  } catch (error: any) {
    console.error('[优惠券中心] 获取我的券失败:', error)
    myCouponsError.value = true
    uni.showToast({ title: error.message || '获取优惠券失败', icon: 'none' })
  } finally {
    myCouponsLoading.value = false
  }
}

// ==================== 工具函数 ====================

/**
 * 从多种可能的 API 响应格式中提取数据
 * 格式1: { code: 0, message: "success", data: [...] }
 * 格式2: { code: 0, message: "success", data: { data: [...] } }
 * 格式3: [...] (直接数组)
 */
const extractData = (res: any): any => {
  if (Array.isArray(res)) return res
  if (res && typeof res === 'object') {
    // { data: [...] }
    if (Array.isArray(res.data)) return res.data
    // { data: { data: [...] } }
    if (res.data && Array.isArray(res.data.data)) return res.data.data
    // { list: [...] }
    if (Array.isArray(res.list)) return res.list
    // { data: { list: [...] } }
    if (res.data && Array.isArray(res.data.list)) return res.data.list
  }
  return res
}

/**
 * 格式化面值显示
 * fixed: ¥10, percentage: 8折
 */
const formatDenomValue = (coupon: ClaimableCoupon | MyCoupon) => {
  if (coupon.discountType === 'fixed') {
    return String(coupon.discountValue)
  }
  return String(coupon.discountValue)
}

/** 格式化日期：YYYY.MM.DD */
const formatDate = (dateStr: string) => {
  if (!dateStr) return ''
  try {
    const d = dayjs(dateStr)
    if (!d.isValid()) return dateStr
    return d.format('YYYY.MM.DD')
  } catch {
    return dateStr
  }
}

/** 去使用 — 跳转首页 */
const handleUse = () => {
  uni.switchTab({ url: '/pages/index/index' })
}

// ==================== 初始化 ====================
onMounted(() => {
  // 默认加载「可领取」Tab
  fetchClaimableCoupons()
})
</script>

<style lang="scss" scoped>
.coupon-center-page {
  min-height: 100vh;
  background-color: #f5f5f5;
  padding-bottom: 60rpx;
}

// ==================== 页面头部 ====================
.page-header {
  background: linear-gradient(135deg, #9B1C1C 0%, #7a1616 100%);
  padding: 50rpx 30rpx 40rpx;
  text-align: center;

  .page-title {
    font-size: 40rpx;
    font-weight: bold;
    color: #fff;
    display: block;
    margin-bottom: 12rpx;
  }

  .page-subtitle {
    font-size: 26rpx;
    color: rgba(255, 255, 255, 0.75);
  }
}

// ==================== Tab 切换 ====================
.tabs-wrapper {
  display: flex;
  background: #fff;
  border-bottom: 1rpx solid #eee;
  position: sticky;
  top: 0;
  z-index: 10;

  .tab-item {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 28rpx 0 0;
    position: relative;

    .tab-text {
      font-size: 30rpx;
      color: #666;
      transition: color 0.2s;
    }

    .tab-badge {
      font-size: 22rpx;
      color: #fff;
      background: #ff4d4f;
      border-radius: 20rpx;
      padding: 2rpx 12rpx;
      margin-left: 8rpx;
      vertical-align: middle;
    }

    .tab-line {
      width: 60rpx;
      height: 6rpx;
      background: #9B1C1C;
      border-radius: 3rpx;
      margin-top: 16rpx;
    }

    &.active .tab-text {
      color: #9B1C1C;
      font-weight: bold;
    }
  }
}

// ==================== 内容区 ====================
.tab-content {
  padding: 20rpx 24rpx;
}

// ==================== 券卡片（通用） ====================
.coupon-list {
  .coupon-card {
    background: #fff;
    border-radius: 16rpx;
    overflow: hidden;
    margin-bottom: 24rpx;
    box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.06);
    position: relative;
    display: flex;
    flex-wrap: wrap;
  }
}

.card-left {
  width: 200rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 30rpx 0;
  background: #9B1C1C;
  flex-shrink: 0;

  .denomination {
    display: flex;
    align-items: baseline;

    .denom-symbol {
      font-size: 28rpx;
      color: #fff;
      margin-right: 2rpx;
    }

    .denom-value {
      font-size: 56rpx;
      font-weight: bold;
      color: #fff;
      line-height: 1;
    }

    .denom-suffix {
      font-size: 28rpx;
      color: #fff;
      margin-left: 2rpx;
    }
  }

  .denom-label {
    font-size: 22rpx;
    color: rgba(255, 255, 255, 0.7);
    margin-top: 10rpx;
  }
}

.card-right {
  flex: 1;
  padding: 24rpx 24rpx 0;
  display: flex;
  flex-direction: column;
  min-width: 0;

  .coupon-name {
    font-size: 30rpx;
    font-weight: bold;
    color: #333;
    margin-bottom: 10rpx;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .coupon-condition {
    font-size: 24rpx;
    color: #999;
    margin-bottom: 6rpx;
  }

  .coupon-validity {
    font-size: 22rpx;
    color: #bbb;
  }
}

.card-footer {
  width: 100%;
  padding: 20rpx 24rpx;
  display: flex;
  justify-content: flex-end;
  border-top: 1rpx dashed #eee;
  margin-top: 16rpx;
}

// ==================== 可领取券 ====================
.claimable {
  .card-left {
    background: linear-gradient(135deg, #9B1C1C 0%, #c0392b 100%);
  }
}

.receive-btn {
  background: linear-gradient(135deg, #FF6B35, #FF8C00);
  color: #fff;
  font-size: 28rpx;
  padding: 14rpx 48rpx;
  border-radius: 40rpx;
  font-weight: 500;

  &.loading {
    opacity: 0.7;
  }
}

.receive-btn-hover {
  opacity: 0.8;
}

// ==================== 我的券 ====================
.my-coupon-section {
  .section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 20rpx 8rpx 16rpx;
    margin-top: 4rpx;

    .section-title {
      font-size: 30rpx;
      font-weight: bold;
      color: #333;
      position: relative;
      padding-left: 20rpx;

      &::before {
        content: '';
        position: absolute;
        left: 0;
        top: 50%;
        transform: translateY(-50%);
        width: 6rpx;
        height: 28rpx;
        background: #9B1C1C;
        border-radius: 3rpx;
      }
    }

    .section-count {
      font-size: 24rpx;
      color: #999;
    }
  }
}

.my-coupon {
  .card-left {
    background: #9B1C1C;
  }
}

.use-btn {
  background: #1890FF;
  color: #fff;
  font-size: 28rpx;
  padding: 14rpx 48rpx;
  border-radius: 40rpx;
  font-weight: 500;
}

.use-btn-hover {
  opacity: 0.8;
}

// ==================== 已使用/已过期（灰色调） ====================
.my-coupon.disabled {
  .card-left {
    background: #bdbdbd !important;
  }

  .card-right {
    .coupon-name { color: #999; }
    .coupon-condition { color: #bbb; }
    .coupon-validity { color: #ccc; }
  }
}

.disabled-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.35);
  pointer-events: none;
  z-index: 1;
}

.status-tag {
  font-size: 24rpx;
  padding: 8rpx 28rpx;
  border-radius: 6rpx;

  &.used-tag {
    background: #f0f0f0;
    color: #999;
  }

  &.expired-tag {
    background: #f0f0f0;
    color: #999;
  }
}

// ==================== 加载 / 错误 / 空状态 ====================
.loading-state {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 200rpx 0;

  .loading-text {
    font-size: 28rpx;
    color: #999;
  }
}

.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 200rpx 0;

  .error-icon {
    font-size: 96rpx;
    margin-bottom: 20rpx;
  }

  .error-text {
    font-size: 28rpx;
    color: #999;
    margin-bottom: 30rpx;
  }

  .retry-btn {
    background: #9B1C1C;
    padding: 18rpx 60rpx;
    border-radius: 40rpx;

    .retry-text {
      font-size: 28rpx;
      color: #fff;
    }
  }
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 160rpx 0;

  .empty-icon {
    font-size: 120rpx;
    margin-bottom: 24rpx;
  }

  .empty-text {
    font-size: 30rpx;
    color: #666;
    margin-bottom: 14rpx;
  }

  .empty-desc {
    font-size: 26rpx;
    color: #999;
  }
}
</style>
