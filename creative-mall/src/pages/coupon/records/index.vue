<template>
  <view class="coupon-records-page">
    <!-- 页面标题 -->
    <view class="page-header">
      <text class="page-title">优惠券领取记录</text>
    </view>

    <!-- 筛选条件 -->
    <view class="filter-section">
      <view class="filter-item" :class="{ active: activeFilter === 'all' }" @click="setFilter('all')">
        全部
      </view>
      <view class="filter-item" :class="{ active: activeFilter === 'unused' }" @click="setFilter('unused')">
        未使用
      </view>
      <view class="filter-item" :class="{ active: activeFilter === 'used' }" @click="setFilter('used')">
        已使用
      </view>
      <view class="filter-item" :class="{ active: activeFilter === 'expired' }" @click="setFilter('expired')">
        已过期
      </view>
    </view>

    <!-- 记录列表 -->
    <view class="records-section">
      <!-- 空状态 -->
      <view class="empty-state" v-if="filteredRecords.length === 0 && !loading">
        <text class="empty-icon">📋</text>
        <text class="empty-text">暂无领取记录</text>
      </view>

      <!-- 记录列表 -->
      <view class="records-list">
        <view class="record-item" v-for="record in filteredRecords" :key="record.id">
          <view class="record-left">
            <view class="record-info">
              <view class="record-header">
                <text class="record-name">{{ record.name }}</text>
                <view class="new-user-badge" v-if="record.isNewUserCoupon">新人券</view>
              </view>
              <text class="record-desc">
                {{ formatDiscount(record) }} · 满{{ record.minAmount }}元可用
              </text>
              <text class="record-time">
                领取时间：{{ formatDateTime(record.acquiredTime) }}
              </text>
            </view>
          </view>
          <view class="record-right">
            <view class="record-status" :class="getStatusClass(record.status)">
              {{ getStatusText(record.status) }}
            </view>
            <view class="record-code" v-if="record.code">
              券码：{{ record.code }}
            </view>
          </view>
        </view>
      </view>

      <!-- 加载状态 -->
      <view class="loading-state" v-if="loading">
        <text class="loading-text">加载中...</text>
      </view>

      <!-- 没有更多 -->
      <view class="no-more" v-if="!hasMore && filteredRecords.length > 0">
        <text class="no-more-text">没有更多记录了</text>
      </view>
    </view>

    <!-- 统计信息 -->
    <view class="stats-section" v-if="stats">
      <view class="stats-title">领取统计</view>
      <view class="stats-grid">
        <view class="stats-item">
          <text class="stats-value">{{ stats.totalAcquired }}</text>
          <text class="stats-label">累计领取</text>
        </view>
        <view class="stats-item">
          <text class="stats-value">{{ stats.weeklyAcquired }}</text>
          <text class="stats-label">本周领取</text>
        </view>
        <view class="stats-item">
          <text class="stats-value">{{ stats.dailyAcquired }}</text>
          <text class="stats-label">今日领取</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { getUserAcquireRecords, getUserAcquireStats } from '@/api/coupon'
import { useUserStore } from '@/stores/user'

interface CouponRecord {
  id: number
  couponId: number
  code: string
  name: string
  discountType: string
  discountValue: number
  minAmount: number
  startTime: string
  endTime: string
  status: string
  acquiredTime: string
  usedTime: string | null
  isNewUserCoupon: boolean
  templateName: string
}

interface AcquireStats {
  totalAcquired: number
  weeklyAcquired: number
  dailyAcquired: number
  currentWeek: number
  today: string
}

const userStore = useUserStore()
const userId = ref<number | null>(null)
const records = ref<CouponRecord[]>([])
const stats = ref<AcquireStats | null>(null)
const loading = ref(false)
const hasMore = ref(true)
const activeFilter = ref('all')

// 获取用户ID
onMounted(() => {
  if (userStore.userInfo?.id) {
    userId.value = userStore.userInfo.id
    fetchRecords()
    fetchStats()
  }
})

// 获取记录列表
const fetchRecords = async () => {
  if (!userId.value) return
  
  loading.value = true
  try {
    const res = await getUserAcquireRecords(userId.value)
    if (res.success) {
      records.value = res.data
      hasMore.value = false // 暂时没有分页
    }
  } catch (error) {
    console.error('获取领取记录失败:', error)
    uni.showToast({
      title: '获取记录失败',
      icon: 'none'
    })
  } finally {
    loading.value = false
  }
}

// 获取统计信息
const fetchStats = async () => {
  if (!userId.value) return
  
  try {
    const res = await getUserAcquireStats(userId.value)
    if (res.success) {
      stats.value = res.data
    }
  } catch (error) {
    console.error('获取统计信息失败:', error)
  }
}

// 筛选后的记录
const filteredRecords = computed(() => {
  if (activeFilter.value === 'all') {
    return records.value
  }
  return records.value.filter(record => record.status === activeFilter.value)
})

// 设置筛选条件
const setFilter = (filter: string) => {
  activeFilter.value = filter
}

// 格式化折扣显示
const formatDiscount = (record: CouponRecord) => {
  if (record.discountType === 'fixed') {
    return `减${record.discountValue}元`
  } else if (record.discountType === 'percentage') {
    return `${record.discountValue}折`
  }
  return ''
}

// 格式化日期时间
const formatDateTime = (dateStr: string) => {
  const date = new Date(dateStr)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

// 获取状态样式
const getStatusClass = (status: string) => {
  switch (status) {
    case 'unused':
      return 'active'
    case 'used':
      return 'used'
    case 'expired':
      return 'expired'
    default:
      return ''
  }
}

// 获取状态文本
const getStatusText = (status: string) => {
  switch (status) {
    case 'unused':
      return '未使用'
    case 'used':
      return '已使用'
    case 'expired':
      return '已过期'
    default:
      return status
  }
}
</script>

<style lang="scss" scoped>
.coupon-records-page {
  min-height: 100vh;
  background-color: #f5f5f5;
  padding-bottom: 30rpx;
}

.page-header {
  background: linear-gradient(135deg, #9B1C1C 0%, #7a1616 100%);
  padding: 40rpx 30rpx;
  text-align: center;
  
  .page-title {
    font-size: 36rpx;
    font-weight: bold;
    color: #fff;
  }
}

.filter-section {
  background: #fff;
  padding: 30rpx;
  display: flex;
  justify-content: space-around;
  border-bottom: 1rpx solid #eee;
  
  .filter-item {
    font-size: 28rpx;
    color: #666;
    padding: 16rpx 30rpx;
    border-radius: 30rpx;
    background: #f5f5f5;
    
    &.active {
      background: #9B1C1C;
      color: #fff;
    }
  }
}

.records-section {
  padding: 30rpx;
}

.records-list {
  .record-item {
    background: #fff;
    border-radius: 16rpx;
    padding: 30rpx;
    margin-bottom: 20rpx;
    display: flex;
    justify-content: space-between;
    align-items: center;
    box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.05);
    
    .record-left {
      flex: 1;
      
      .record-info {
        .record-header {
          display: flex;
          align-items: center;
          margin-bottom: 10rpx;
          
          .record-name {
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
        
        .record-desc {
          font-size: 26rpx;
          color: #666;
          display: block;
          margin-bottom: 10rpx;
        }
        
        .record-time {
          font-size: 24rpx;
          color: #999;
        }
      }
    }
    
    .record-right {
      text-align: right;
      
      .record-status {
        font-size: 24rpx;
        margin-bottom: 10rpx;
        padding: 8rpx 20rpx;
        border-radius: 20rpx;
        display: inline-block;
        
        &.active {
          background: #f6ffed;
          color: #52c41a;
        }
        
        &.used {
          background: #f0f0f0;
          color: #999;
        }
        
        &.expired {
          background: #fff2f0;
          color: #ff4d4f;
        }
      }
      
      .record-code {
        font-size: 22rpx;
        color: #999;
        margin-top: 10rpx;
      }
    }
  }
}

.stats-section {
  padding: 30rpx;
  
  .stats-title {
    font-size: 32rpx;
    font-weight: bold;
    color: #333;
    margin-bottom: 30rpx;
  }
  
  .stats-grid {
    display: flex;
    justify-content: space-around;
    background: #fff;
    border-radius: 16rpx;
    padding: 40rpx 0;
    box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.05);
    
    .stats-item {
      text-align: center;
      
      .stats-value {
        font-size: 48rpx;
        font-weight: bold;
        color: #9B1C1C;
        display: block;
        margin-bottom: 10rpx;
      }
      
      .stats-label {
        font-size: 24rpx;
        color: #666;
      }
    }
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

.no-more {
  text-align: center;
  padding: 30rpx 0;
  
  .no-more-text {
    font-size: 28rpx;
    color: #999;
  }
}
</style>