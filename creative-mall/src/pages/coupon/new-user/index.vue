<template>
  <view class="new-user-coupon-page">
    <!-- 页面标题 -->
    <view class="page-header">
      <text class="page-title">新人专享优惠券</text>
      <text class="page-desc">注册即送，全场通用</text>
    </view>

    <!-- 新人券列表 -->
    <view class="coupon-section">
      <!-- 空状态 -->
      <view class="empty-state" v-if="coupons.length === 0 && !loading">
        <text class="empty-icon">🎉</text>
        <text class="empty-text">暂无新人优惠券</text>
        <text class="empty-desc">新用户注册后自动发放</text>
      </view>

      <!-- 优惠券列表 -->
      <view class="coupon-list">
        <view class="coupon-item" v-for="coupon in coupons" :key="coupon.id">
          <view class="coupon-left">
            <view class="coupon-info">
              <view class="coupon-header">
                <text class="coupon-name">{{ coupon.name }}</text>
                <view class="new-user-badge">新人专享</view>
              </view>
              <text class="coupon-desc">
                {{ formatDiscount(coupon) }} · 满{{ coupon.minAmount }}元可用
              </text>
              <text class="coupon-time">
                有效期至 {{ formatDate(coupon.endTime) }}
              </text>
            </view>
          </view>
          <view class="coupon-right">
            <view class="coupon-status" :class="getStatusClass(coupon)">
              {{ getStatusText(coupon) }}
            </view>
            <view class="use-btn" @click="handleUse(coupon)" hover-class="btn-hover" v-if="canUse(coupon)">
              立即使用
            </view>
          </view>
        </view>
      </view>

      <!-- 加载状态 -->
      <view class="loading-state" v-if="loading">
        <text class="loading-text">加载中...</text>
      </view>
    </view>

    <!-- 使用说明 -->
    <view class="rules-section">
      <view class="section-title">使用说明</view>
      <view class="rules-list">
        <view class="rule-item">
          <text class="rule-number">1</text>
          <text class="rule-text">新人券仅限新用户注册后领取</text>
        </view>
        <view class="rule-item">
          <text class="rule-number">2</text>
          <text class="rule-text">每张新人券只能使用一次</text>
        </view>
        <view class="rule-item">
          <text class="rule-number">3</text>
          <text class="rule-text">新人券不可与其他优惠叠加使用</text>
        </view>
        <view class="rule-item">
          <text class="rule-number">4</text>
          <text class="rule-text">新人券有效期以券面显示为准</text>
        </view>
      </view>
    </view>

    <!-- 底部按钮 -->
    <view class="bottom-section" v-if="!userId">
      <button class="login-btn" @click="handleLogin">登录/注册领取新人券</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getUserNewUserCoupons } from '@/api/coupon'
import { useUserStore } from '@/stores/user'

interface NewUserCoupon {
  id: number
  couponId: number
  code: string
  name: string
  discountType: string
  discountValue: number
  minAmount: number
  startTime: string
  endTime: string
  acquiredTime: string
  isNewUserCoupon: boolean
}

const userStore = useUserStore()
const userId = ref<number | null>(null)
const coupons = ref<NewUserCoupon[]>([])
const loading = ref(false)

// 获取用户ID
onMounted(() => {
  if (userStore.userInfo?.id) {
    userId.value = userStore.userInfo.id
    fetchNewUserCoupons()
  }
})

// 获取新人券列表
const fetchNewUserCoupons = async () => {
  if (!userId.value) return
  
  loading.value = true
  try {
    const res = await getUserNewUserCoupons(userId.value)
    if (res.success) {
      coupons.value = res.data
    }
  } catch (error) {
    console.error('获取新人券失败:', error)
    uni.showToast({
      title: '获取新人券失败',
      icon: 'none'
    })
  } finally {
    loading.value = false
  }
}

// 格式化折扣显示
const formatDiscount = (coupon: NewUserCoupon) => {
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
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

// 获取状态样式
const getStatusClass = (coupon: NewUserCoupon) => {
  const now = new Date()
  const endTime = new Date(coupon.endTime)
  
  if (endTime < now) {
    return 'expired'
  }
  return 'active'
}

// 获取状态文本
const getStatusText = (coupon: NewUserCoupon) => {
  const now = new Date()
  const endTime = new Date(coupon.endTime)
  
  if (endTime < now) {
    return '已过期'
  }
  return '可使用'
}

// 是否可以使用
const canUse = (coupon: NewUserCoupon) => {
  const now = new Date()
  const startTime = new Date(coupon.startTime)
  const endTime = new Date(coupon.endTime)
  
  return startTime <= now && endTime >= now
}

// 使用优惠券
const handleUse = (coupon: NewUserCoupon) => {
  // 跳转到商品列表页，带上优惠券ID
  uni.navigateTo({
    url: `/pages/product/list?couponId=${coupon.couponId}`
  })
}

// 登录/注册
const handleLogin = () => {
  uni.navigateTo({
    url: '/pages/user/login'
  })
}
</script>

<style lang="scss" scoped>
.new-user-coupon-page {
  min-height: 100vh;
  background-color: #f5f5f5;
  padding-bottom: 120rpx;
}

.page-header {
  background: linear-gradient(135deg, #9B1C1C 0%, #7a1616 100%);
  padding: 60rpx 30rpx;
  text-align: center;
  
  .page-title {
    font-size: 40rpx;
    font-weight: bold;
    color: #fff;
    display: block;
    margin-bottom: 20rpx;
  }
  
  .page-desc {
    font-size: 28rpx;
    color: rgba(255, 255, 255, 0.8);
  }
}

.coupon-section {
  padding: 30rpx;
}

.coupon-list {
  .coupon-item {
    background: #fff;
    border-radius: 16rpx;
    padding: 30rpx;
    margin-bottom: 20rpx;
    display: flex;
    justify-content: space-between;
    align-items: center;
    box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.05);
    
    .coupon-left {
      flex: 1;
      
      .coupon-info {
        .coupon-header {
          display: flex;
          align-items: center;
          margin-bottom: 10rpx;
          
          .coupon-name {
            font-size: 32rpx;
            font-weight: bold;
            color: #333;
            margin-right: 20rpx;
          }
          
          .new-user-badge {
            background: linear-gradient(135deg, #ff6b6b 0%, #ff4757 100%);
            color: #fff;
            font-size: 20rpx;
            padding: 4rpx 12rpx;
            border-radius: 20rpx;
          }
        }
        
        .coupon-desc {
          font-size: 26rpx;
          color: #666;
          display: block;
          margin-bottom: 10rpx;
        }
        
        .coupon-time {
          font-size: 24rpx;
          color: #999;
        }
      }
    }
    
    .coupon-right {
      text-align: right;
      
      .coupon-status {
        font-size: 24rpx;
        margin-bottom: 20rpx;
        
        &.active {
          color: #52c41a;
        }
        
        &.expired {
          color: #999;
        }
      }
      
      .use-btn {
        background: #9B1C1C;
        color: #fff;
        font-size: 28rpx;
        padding: 16rpx 40rpx;
        border-radius: 40rpx;
        display: inline-block;
        
        &.btn-hover {
          opacity: 0.8;
        }
      }
    }
  }
}

.rules-section {
  padding: 30rpx;
  
  .section-title {
    font-size: 32rpx;
    font-weight: bold;
    color: #333;
    margin-bottom: 30rpx;
  }
  
  .rules-list {
    .rule-item {
      display: flex;
      align-items: flex-start;
      margin-bottom: 20rpx;
      
      .rule-number {
        width: 40rpx;
        height: 40rpx;
        background: #9B1C1C;
        color: #fff;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 24rpx;
        margin-right: 20rpx;
        flex-shrink: 0;
      }
      
      .rule-text {
        font-size: 28rpx;
        color: #666;
        line-height: 40rpx;
      }
    }
  }
}

.bottom-section {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: #fff;
  padding: 30rpx;
  box-shadow: 0 -2rpx 10rpx rgba(0, 0, 0, 0.05);
  
  .login-btn {
    background: #9B1C1C;
    color: #fff;
    font-size: 32rpx;
    border-radius: 45rpx;
    height: 90rpx;
    line-height: 90rpx;
  }
}

.empty-state {
  text-align: center;
  padding: 100rpx 0;
  
  .empty-icon {
    font-size: 120rpx;
    display: block;
    margin-bottom: 30rpx;
  }
  
  .empty-text {
    font-size: 32rpx;
    color: #666;
    display: block;
    margin-bottom: 20rpx;
  }
  
  .empty-desc {
    font-size: 28rpx;
    color: #999;
  }
}

.loading-state {
  text-align: center;
  padding: 50rpx 0;
  
  .loading-text {
    font-size: 28rpx;
    color: #999;
  }
}
</style>