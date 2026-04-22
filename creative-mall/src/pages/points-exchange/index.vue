<template>
  <view class="points-exchange-page">
    <!-- 积分余额 -->
    <view class="balance-section">
      <view class="balance-value">{{ balance }}</view>
      <view class="balance-label">当前积分</view>
      <view class="action-btns">
        <navigator url="/pages/points/index" class="action-btn" hover-class="btn-hover">
          积分明细
        </navigator>
        <navigator url="/pages/points-exchange/records" class="action-btn" hover-class="btn-hover">
          兑换记录
        </navigator>
      </view>
    </view>

    <!-- 可兑换优惠券列表 -->
    <view class="exchange-section">
      <view class="section-title">可兑换优惠券</view>

      <!-- 空状态 -->
      <view class="empty-state" v-if="coupons.length === 0 && !loading">
        <text class="empty-icon">🎫</text>
        <text class="empty-text">暂无可兑换优惠券</text>
      </view>

      <!-- 优惠券列表 -->
      <view class="coupon-list">
        <view class="coupon-item" v-for="coupon in coupons" :key="coupon.id">
          <view class="coupon-left">
            <view class="coupon-info">
              <text class="coupon-name">{{ coupon.name }}</text>
              <text class="coupon-desc">
                {{ formatDiscount(coupon) }} · 满{{ coupon.minAmount }}元可用
              </text>
              <text class="coupon-time">
                有效期至 {{ formatDate(coupon.endTime) }}
              </text>
            </view>
            <view class="coupon-points">
              <text class="points-value">{{ coupon.pointsRequired }}</text>
              <text class="points-label">积分</text>
            </view>
          </view>
          <view class="coupon-right">
            <view class="exchange-btn" @click="handleExchange(coupon)" hover-class="btn-hover">
              立即兑换
            </view>
            <view class="exchange-count" v-if="coupon.exchangeLimit > 0">
              已兑换 {{ coupon.exchangedCount }}/{{ coupon.exchangeLimit }}
            </view>
            <view class="exchange-count" v-else>
              已兑换 {{ coupon.exchangedCount }}
            </view>
          </view>
        </view>
      </view>

      <!-- 加载更多 -->
      <view class="load-more" v-if="hasMore">
        <text class="load-more-text" @click="loadMore">{{ loading ? '加载中...' : '加载更多' }}</text>
      </view>
      <view class="no-more" v-if="!hasMore && coupons.length > 0">
        <text class="no-more-text">没有更多了</text>
      </view>
    </view>

    <!-- 兑换确认弹窗 -->
    <uni-popup ref="confirmPopup" type="dialog">
      <uni-popup-dialog
        type="info"
        title="确认兑换"
        :content="`确定使用 ${selectedCoupon?.pointsRequired} 积分兑换「${selectedCoupon?.name}」吗？`"
        @confirm="confirmExchange"
        @close="closePopup"
      />
    </uni-popup>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getExchangeableCoupons, exchangeCoupon, type ExchangeableCoupon } from '@/api/pointsExchange'
import { getPointsBalance } from '@/api/points'

const balance = ref(0)
const coupons = ref<ExchangeableCoupon[]>([])
const loading = ref(false)
const hasMore = ref(true)
const currentPage = ref(1)
const pageSize = 20
const selectedCoupon = ref<ExchangeableCoupon | null>(null)
const confirmPopup = ref()

// 加载积分余额
const loadBalance = async () => {
  try {
    const res = await getPointsBalance()
    balance.value = res.balance
  } catch (e: any) {
    // 静默失败
  }
}

// 加载可兑换优惠券列表
const loadCoupons = async (isRefresh = false) => {
  if (loading.value) return

  loading.value = true
  if (isRefresh) {
    currentPage.value = 1
    coupons.value = []
    hasMore.value = true
  }

  try {
    const res = await getExchangeableCoupons()
    
    // 由于API没有分页，这里先显示所有数据
    coupons.value = res.list
    hasMore.value = false // 暂时设置为false，因为API没有分页
  } catch (e: any) {
    uni.showToast({ title: '加载失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

// 加载更多
const loadMore = () => {
  if (hasMore.value && !loading.value) {
    loadCoupons()
  }
}

// 格式化优惠信息
const formatDiscount = (coupon: ExchangeableCoupon) => {
  if (coupon.discountType === 'fixed') {
    return `减${coupon.discountValue}元`
  } else if (coupon.discountType === 'percentage') {
    return `${coupon.discountValue}折`
  }
  return ''
}

// 格式化日期
const formatDate = (dateStr: string) => {
  const date = new Date(dateStr)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// 处理兑换
const handleExchange = (coupon: ExchangeableCoupon) => {
  // 检查积分是否足够
  if (balance.value < coupon.pointsRequired) {
    uni.showToast({ title: '积分不足', icon: 'none' })
    return
  }

  // 检查兑换限制
  if (coupon.exchangeLimit > 0 && coupon.exchangedCount >= coupon.exchangeLimit) {
    uni.showToast({ title: '兑换数量已达到上限', icon: 'none' })
    return
  }

  selectedCoupon.value = coupon
  confirmPopup.value?.open()
}

// 确认兑换
const confirmExchange = async () => {
  if (!selectedCoupon.value) return

  try {
    const res = await exchangeCoupon(selectedCoupon.value.id)
    
    if (res.success) {
      uni.showToast({ title: '兑换成功', icon: 'success' })
      
      // 刷新数据
      loadBalance()
      loadCoupons(true)
    } else {
      uni.showToast({ title: res.message || '兑换失败', icon: 'none' })
    }
  } catch (e: any) {
    uni.showToast({ title: '兑换失败', icon: 'none' })
  } finally {
    closePopup()
  }
}

// 关闭弹窗
const closePopup = () => {
  confirmPopup.value?.close()
  selectedCoupon.value = null
}

onMounted(() => {
  loadBalance()
  loadCoupons(true)
})
</script>

<style lang="scss" scoped>
.points-exchange-page {
  min-height: 100vh;
  background-color: $bg-color;
}

.balance-section {
  background: linear-gradient(135deg, $primary-color 0%, darken($primary-color, 15%) 100%);
  padding: $spacing-xl $spacing-base $spacing-lg;
  text-align: center;
  color: $text-white;

  .balance-value {
    font-size: 96rpx;
    font-weight: bold;
    line-height: 1.2;
  }

  .balance-label {
    font-size: $font-size-base;
    opacity: 0.8;
    margin-top: $spacing-xs;
  }

  .action-btns {
    display: flex;
    justify-content: center;
    gap: $spacing-md;
    margin-top: $spacing-lg;
  }

  .action-btn {
    background-color: rgba(255, 255, 255, 0.2);
    color: $text-white;
    padding: $spacing-sm $spacing-md;
    border-radius: $radius-round;
    font-size: $font-size-sm;

    &.btn-hover {
      background-color: rgba(255, 255, 255, 0.3);
    }
  }
}

.exchange-section {
  background-color: $bg-white;
  margin: $spacing-sm;
  border-radius: $radius-md;
  padding: $spacing-base;

  .section-title {
    font-size: $font-size-lg;
    font-weight: bold;
    color: $text-color;
    margin-bottom: $spacing-base;
    padding-bottom: $spacing-sm;
    border-bottom: 1rpx solid $border-color;
  }
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: $spacing-xl 0;

  .empty-icon {
    font-size: 96rpx;
    margin-bottom: $spacing-sm;
  }

  .empty-text {
    font-size: $font-size-base;
    color: $text-light;
  }
}

.coupon-list {
  .coupon-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: $spacing-base;
    border: 1rpx solid $border-color;
    border-radius: $radius-md;
    margin-bottom: $spacing-sm;

    &:last-child {
      margin-bottom: 0;
    }

    .coupon-left {
      flex: 1;
      display: flex;
      justify-content: space-between;
      align-items: center;

      .coupon-info {
        flex: 1;
        display: flex;
        flex-direction: column;

        .coupon-name {
          font-size: $font-size-base;
          font-weight: bold;
          color: $text-color;
          margin-bottom: $spacing-xs;
        }

        .coupon-desc {
          font-size: $font-size-sm;
          color: $text-light;
          margin-bottom: $spacing-xs;
        }

        .coupon-time {
          font-size: $font-size-xs;
          color: $text-lighter;
        }
      }

      .coupon-points {
        display: flex;
        flex-direction: column;
        align-items: center;
        margin-left: $spacing-md;

        .points-value {
          font-size: $font-size-xl;
          font-weight: bold;
          color: $primary-color;
        }

        .points-label {
          font-size: $font-size-xs;
          color: $text-light;
        }
      }
    }

    .coupon-right {
      display: flex;
      flex-direction: column;
      align-items: center;
      margin-left: $spacing-md;

      .exchange-btn {
        background-color: $primary-color;
        color: $text-white;
        padding: $spacing-sm $spacing-md;
        border-radius: $radius-round;
        font-size: $font-size-sm;
        margin-bottom: $spacing-xs;

        &.btn-hover {
          background-color: darken($primary-color, 10%);
        }
      }

      .exchange-count {
        font-size: $font-size-xs;
        color: $text-light;
      }
    }
  }
}

.load-more,
.no-more {
  text-align: center;
  padding: $spacing-base 0;

  .load-more-text {
    font-size: $font-size-sm;
    color: $primary-color;
  }

  .no-more-text {
    font-size: $font-size-sm;
    color: $text-light;
  }
}
</style>