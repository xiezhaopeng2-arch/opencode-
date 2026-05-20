<template>
  <view class="user-page">
    <!-- 用户信息 -->
    <view class="user-header">
      <view class="user-info" v-if="isLoggedIn">
        <image class="avatar" :src="userInfo?.avatar || '/static/default-avatar.png'" mode="aspectFill" />
        <view class="info">
          <text class="nickname">{{ userInfo?.nickname || '用户' }}</text>
          <text class="phone" v-if="userInfo?.phone">{{ userInfo?.phone }}</text>
        </view>
      </view>
      <view class="login-btn" v-else @click="onLogin">
        <text>点击登录</text>
      </view>
    </view>
    
    <!-- 订单入口 -->
    <view class="order-section">
      <view class="section-header">
        <text class="title">我的订单</text>
        <text class="more" @click="onOrderList">全部订单 ></text>
      </view>
      <view class="order-nav">
        <view class="nav-item" @click="onOrderList(0)">
          <text class="iconfont icon-wallet"></text>
          <text>待付款</text>
          <text class="badge" v-if="orderCounts.pending">{{ orderCounts.pending }}</text>
        </view>
        <view class="nav-item" @click="onOrderList(1)">
          <text class="iconfont icon-box"></text>
          <text>待发货</text>
          <text class="badge" v-if="orderCounts.paid">{{ orderCounts.paid }}</text>
        </view>
        <view class="nav-item" @click="onOrderList(2)">
          <text class="iconfont icon-truck"></text>
          <text>待收货</text>
          <text class="badge" v-if="orderCounts.shipped">{{ orderCounts.shipped }}</text>
        </view>
        <view class="nav-item" @click="onOrderList(3)">
          <text class="iconfont icon-comment"></text>
          <text>已完成</text>
        </view>
      </view>
    </view>
    
    <!-- 资产展示 -->
    <view class="assets-section" v-if="isLoggedIn">
      <view class="asset-item" @click="onPoints">
        <text class="asset-value">{{ assets.points }}</text>
        <text class="asset-label">积分</text>
      </view>
      <view class="asset-item" @click="onCoupon">
        <text class="asset-value">{{ assets.coupons }}</text>
        <text class="asset-label">卡券</text>
      </view>
      <view class="asset-item">
        <text class="asset-value">¥{{ assets.balance }}</text>
        <text class="asset-label">余额</text>
      </view>
    </view>
    
    <!-- 功能菜单 -->
    <view class="menu-section">
      <view class="menu-item" @click="onAddress">
        <text class="iconfont icon-location"></text>
        <text class="label">收货地址</text>
        <text class="arrow">></text>
      </view>
      <view class="menu-item" @click="onFavorite">
        <text class="iconfont icon-heart"></text>
        <text class="label">我的收藏</text>
        <text class="arrow">></text>
      </view>
      <view class="menu-item" @click="onFootprint">
        <text class="iconfont icon-history"></text>
        <text class="label">浏览足迹</text>
        <text class="arrow">></text>
      </view>
      <view class="menu-item" @click="onMessage">
        <text class="iconfont icon-notice"></text>
        <text class="label">消息通知</text>
        <text class="arrow">></text>
      </view>
      <view class="menu-item" @click="onCoupon">
        <text class="iconfont icon-ticket"></text>
        <text class="label">优惠券</text>
        <text class="arrow">></text>
      </view>
      <view class="menu-item" @click="onCard">
        <text class="iconfont icon-card"></text>
        <text class="label">我的卡券</text>
        <text class="arrow">></text>
      </view>
      <view class="menu-item" @click="onPointsMall">
        <text class="iconfont icon-gift"></text>
        <text class="label">积分商城</text>
        <text class="arrow">></text>
      </view>
      <view class="menu-item" @click="onHelp">
        <text class="iconfont icon-question"></text>
        <text class="label">帮助中心</text>
        <text class="arrow">></text>
      </view>
      <view class="menu-item" @click="onAbout">
        <text class="iconfont icon-info"></text>
        <text class="label">关于我们</text>
        <text class="arrow">></text>
      </view>
    </view>
    
    <!-- 退出登录 -->
    <view class="logout-btn" v-if="isLoggedIn" @click="onLogout">
      退出登录
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useUserStore } from '@/stores/user'
import { storeToRefs } from 'pinia'
import { getOrders } from '@/api/order'
import { getPointsBalance } from '@/api/points'

const userStore = useUserStore()
const { isLoggedIn, userInfo } = storeToRefs(userStore)

// 订单数量
const orderCounts = ref({
  pending: 0,   // 待付款
  paid: 0,      // 待发货
  shipped: 0,   // 待收货
  completed: 0   // 已完成
})

// 资产数据
const assets = ref({
  points: 0,
  coupons: 2,
  balance: '0.00'
})

// 加载订单数量
const loadOrderCounts = async () => {
  if (!isLoggedIn.value) return
  try {
    const [pending, paid, shipped, completed] = await Promise.all([
      getOrders({ status: 1, pageSize: 1 }),
      getOrders({ status: 2, pageSize: 1 }),
      getOrders({ status: 3, pageSize: 1 }),
      getOrders({ status: 4, pageSize: 1 })
    ])
    orderCounts.value = {
      pending: pending.pagination.total,
      paid: paid.pagination.total,
      shipped: shipped.pagination.total,
      completed: completed.pagination.total
    }
  } catch (e: any) {
    // 忽略错误
  }
}

// 加载资产数据
const loadAssets = async () => {
  if (!isLoggedIn.value) return
  try {
    const pointsRes = await getPointsBalance()
    assets.value.points = pointsRes.balance
  } catch (e: any) {
    // 静默失败
  }
}

// 登录
const onLogin = () => {
  uni.navigateTo({ url: '/pages/user/login' })
}

// 退出登录
const onLogout = () => {
  uni.showModal({
    title: '提示',
    content: '确定要退出登录吗？',
    success: (res) => {
      if (res.confirm) {
        userStore.logout()
        assets.value = { points: 0, coupons: 2, balance: '0.00' }
        orderCounts.value = { pending: 0, paid: 0, shipped: 0, completed: 0 }
      }
    }
  })
}

// 订单列表
const onOrderList = (status?: number) => {
  if (!isLoggedIn.value) {
    onLogin()
    return
  }
  uni.navigateTo({ url: `/pages/order/list?status=${status ?? ''}` })
}

// 收货地址
const onAddress = () => {
  if (!isLoggedIn.value) {
    onLogin()
    return
  }
  uni.navigateTo({ url: '/pages/user/address' })
}

// 我的收藏
const onFavorite = () => {
  if (!isLoggedIn.value) {
    onLogin()
    return
  }
  uni.navigateTo({ url: '/pages/user/collect' })
}

// 浏览足迹
const onFootprint = () => {
  if (!isLoggedIn.value) {
    onLogin()
    return
  }
  uni.navigateTo({ url: '/pages/user/footprint' })
}

// 消息通知
const onMessage = () => {
  if (!isLoggedIn.value) {
    onLogin()
    return
  }
  uni.navigateTo({ url: '/pages/user/message' })
}

// 优惠券
const onCoupon = () => {
  if (!isLoggedIn.value) {
    onLogin()
    return
  }
  uni.showToast({ title: '功能开发中', icon: 'none' })
}

// 积分页面
const onPoints = () => {
  if (!isLoggedIn.value) {
    onLogin()
    return
  }
  uni.navigateTo({ url: '/pages/user/points' })
}

// 积分商城
const onPointsMall = () => {
  if (!isLoggedIn.value) {
    onLogin()
    return
  }
  uni.showToast({ title: '积分商城即将开放', icon: 'none' })
}

// 我的卡券
const onCard = () => {
  if (!isLoggedIn.value) {
    onLogin()
    return
  }
  uni.navigateTo({ url: '/pages/card/list' })
}

// 帮助中心
const onHelp = () => {
  uni.showToast({ title: '功能开发中', icon: 'none' })
}

// 关于我们
const onAbout = () => {
  uni.showToast({ title: '功能开发中', icon: 'none' })
}

onMounted(() => {
  userStore.init()
  loadOrderCounts()
  loadAssets()
})
</script>

<style lang="scss" scoped>
.user-page {
  min-height: 100vh;
  background-color: $bg-color;
  
  .user-header {
    background: linear-gradient(135deg, $primary-color 0%, darken($primary-color, 10%) 100%);
    padding: $spacing-xl $spacing-base;
    
    .user-info {
      display: flex;
      align-items: center;
      
      .avatar {
        width: 120rpx;
        height: 120rpx;
        border-radius: 50%;
        border: 4rpx solid rgba(255, 255, 255, 0.3);
      }
      
      .info {
        margin-left: $spacing-base;
        
        .nickname {
          font-size: $font-size-xl;
          color: $text-white;
          font-weight: bold;
        }
        
        .phone {
          display: block;
          font-size: $font-size-sm;
          color: rgba(255, 255, 255, 0.8);
          margin-top: $spacing-xs;
        }
      }
    }
    
    .login-btn {
      text-align: center;
      padding: $spacing-base;
      
      text {
        color: $text-white;
        font-size: $font-size-lg;
      }
    }
  }
  
  .order-section {
    background-color: $bg-white;
    margin: $spacing-sm;
    border-radius: $radius-md;
    padding: $spacing-base;
    
    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: $spacing-base;
      
      .title {
        font-size: $font-size-lg;
        font-weight: bold;
        color: $text-color;
      }
      
      .more {
        font-size: $font-size-sm;
        color: $text-light;
      }
    }
    
    .order-nav {
      display: flex;
      justify-content: space-around;
      
      .nav-item {
        display: flex;
        flex-direction: column;
        align-items: center;
        position: relative;
        
        .iconfont {
          font-size: 48rpx;
          color: $text-color;
          margin-bottom: $spacing-xs;
        }
        
        text {
          font-size: $font-size-sm;
          color: $text-color;
        }
        
        .badge {
          position: absolute;
          top: -8rpx;
          right: -16rpx;
          background-color: $primary-color;
          color: $text-white;
          font-size: 20rpx;
          padding: 0 8rpx;
          border-radius: $radius-round;
          min-width: 32rpx;
          text-align: center;
        }
      }
    }
  }
  
  .assets-section {
    background-color: $bg-white;
    margin: $spacing-sm;
    border-radius: $radius-md;
    padding: $spacing-base;
    display: flex;
    justify-content: space-around;
    
    .asset-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      
      .asset-value {
        font-size: $font-size-xl;
        font-weight: bold;
        color: $text-color;
        margin-bottom: $spacing-xs;
      }
      
      .asset-label {
        font-size: $font-size-sm;
        color: $text-light;
      }
    }
  }
  
  .menu-section {
    background-color: $bg-white;
    margin: $spacing-sm;
    border-radius: $radius-md;
    
    .menu-item {
      display: flex;
      align-items: center;
      padding: $spacing-base;
      border-bottom: 1rpx solid $border-color;
      
      &:last-child {
        border-bottom: none;
      }
      
      .iconfont {
        font-size: 40rpx;
        color: $primary-color;
        margin-right: $spacing-base;
      }
      
      .label {
        flex: 1;
        font-size: $font-size-base;
        color: $text-color;
      }
      
      .arrow {
        color: $text-light;
      }
    }
  }
  
  .logout-btn {
    margin: $spacing-xl $spacing-base;
    background-color: $bg-white;
    text-align: center;
    padding: $spacing-base;
    border-radius: $radius-md;
    color: $error-color;
    font-size: $font-size-base;
  }
}
</style>
