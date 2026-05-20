<template>
  <view class="points-page">
    <!-- 积分余额卡片 -->
    <view class="balance-card">
      <view class="balance-header">
        <text class="balance-label">当前积分</text>
      </view>
      <view class="balance-value">{{ balance }}</view>
      <text class="balance-unit">积分</text>
    </view>

    <!-- 筛选 & 搜索栏 -->
    <view class="filter-bar">
      <view class="filter-tabs">
        <text
          class="filter-tab"
          :class="{ active: currentType === '' }"
          @click="onFilterType('')"
        >全部</text>
        <text
          class="filter-tab"
          :class="{ active: currentType === 'order' }"
          @click="onFilterType('order')"
        >订单</text>
        <text
          class="filter-tab"
          :class="{ active: currentType === 'exchange' }"
          @click="onFilterType('exchange')"
        >兑换</text>
        <text
          class="filter-tab"
          :class="{ active: currentType === 'signin' }"
          @click="onFilterType('signin')"
        >签到</text>
        <text
          class="filter-tab"
          :class="{ active: currentType === 'refund' }"
          @click="onFilterType('refund')"
        >退款</text>
      </view>
      <view class="search-row">
        <input
          class="search-input"
          v-model="searchKeyword"
          placeholder="搜索积分记录..."
          confirm-type="search"
          @confirm="onSearch"
        />
        <text class="search-btn" @click="onSearch">搜索</text>
      </view>
    </view>

    <!-- 加载状态 -->
    <view class="loading-state" v-if="loading">
      <text class="loading-text">加载中...</text>
    </view>

    <!-- 错误状态 -->
    <view class="error-state" v-else-if="error">
      <text class="error-icon">😞</text>
      <text class="error-text">加载失败</text>
      <view class="retry-btn" @click="loadRecords(true)">
        <text class="retry-text">点击重试</text>
      </view>
    </view>

    <!-- 空状态 -->
    <view class="empty-state" v-else-if="records.length === 0">
      <text class="empty-icon">📋</text>
      <text class="empty-text">暂无积分记录</text>
      <text class="empty-desc">购物完成后可获得积分</text>
    </view>

    <!-- 积分流水列表 -->
    <view class="records-list" v-else>
      <view
        class="record-item"
        v-for="item in records"
        :key="item.id"
      >
        <view class="record-left">
          <text class="record-remark">{{ item.remark || '积分变动' }}</text>
          <view class="record-meta">
            <text class="record-type">{{ changeTypeLabel(item.changeType) }}</text>
            <text class="record-date">{{ formatTime(item.createdAt) }}</text>
          </view>
        </view>
        <view class="record-right">
          <text
            class="record-points"
            :class="item.type === 1 ? 'income' : 'expense'"
          >
            {{ item.type === 1 ? '+' : '-' }}{{ item.points }}
          </text>
        </view>
      </view>

      <!-- 加载更多 -->
      <view class="load-more" v-if="hasMore && !loadingMore">
        <text class="load-more-text" @click="loadMore">加载更多</text>
      </view>
      <view class="loading-more" v-if="loadingMore">
        <text class="loading-more-text">加载中...</text>
      </view>
      <view class="no-more" v-if="!hasMore && records.length > 0">
        <text class="no-more-text">没有更多了</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { getPointsBalance, getPointsRecords, type PointsRecord } from '@/api/points'
import dayjs from 'dayjs'

const balance = ref(0)
const records = ref<PointsRecord[]>([])
const loading = ref(true)
const loadingMore = ref(false)
const error = ref(false)
const hasMore = ref(true)
const page = ref(1)
const pageSize = 20

// 筛选 & 搜索
const currentType = ref('')
const searchKeyword = ref('')

// 变动类型标签
const changeTypeLabel = (type: string) => {
  const labels: Record<string, string> = {
    order: '订单奖励',
    signin: '签到',
    exchange: '兑换消耗',
    refund: '退款退回',
  }
  return labels[type] || '积分变动'
}

// 格式化时间
const formatTime = (dateStr: string) => {
  if (!dateStr) return ''
  const d = dayjs(dateStr)
  if (!d.isValid()) return dateStr
  return d.format('YYYY-MM-DD HH:mm')
}

// 加载积分余额
const loadBalance = async () => {
  try {
    const res = await getPointsBalance()
    balance.value = res.balance
  } catch (e: any) {
    // 静默失败
  }
}

// 加载积分记录
const loadRecords = async (isRefresh = true) => {
  if (isRefresh) {
    loading.value = true
    error.value = false
    page.value = 1
  }

  try {
    const params: { page: number; pageSize: number; changeType?: string; keyword?: string } = {
      page: page.value,
      pageSize,
    }
    if (currentType.value) {
      params.changeType = currentType.value
    }
    if (searchKeyword.value.trim()) {
      params.keyword = searchKeyword.value.trim()
    }

    const res = await getPointsRecords(params)
    if (isRefresh) {
      records.value = res.list
    } else {
      records.value = [...records.value, ...res.list]
    }
    hasMore.value = page.value < res.pagination.totalPages
    if (hasMore.value) page.value++
    error.value = false
  } catch (e: any) {
    if (isRefresh) error.value = true
    uni.showToast({ title: '加载失败', icon: 'none' })
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

// 加载更多
const loadMore = () => {
  if (!hasMore.value || loadingMore.value) return
  loadingMore.value = true
  loadRecords(false)
}

// 筛选类型
const onFilterType = (type: string) => {
  if (currentType.value === type) return
  currentType.value = type
  loadRecords(true)
}

// 搜索
const onSearch = () => {
  loadRecords(true)
}

// 下拉刷新
const onPullDownRefresh = async () => {
  await loadRecords(true)
  uni.stopPullDownRefresh()
}

// 页面显示时加载
onShow(() => {
  loadBalance()
  if (records.value.length === 0) {
    loadRecords(true)
  }
})
</script>

<style lang="scss" scoped>
.points-page {
  min-height: 100vh;
  background-color: $bg-color;
  padding-bottom: 30rpx;
}

// 积分余额卡片
.balance-card {
  background: linear-gradient(135deg, #9B1C1C 0%, #c0392b 100%);
  padding: 40rpx 30rpx;
  text-align: center;

  .balance-header {
    margin-bottom: 8rpx;
    .balance-label {
      font-size: 26rpx;
      color: rgba(255, 255, 255, 0.8);
    }
  }

  .balance-value {
    font-size: 80rpx;
    font-weight: bold;
    color: #fff;
    line-height: 1.1;
  }

  .balance-unit {
    display: block;
    font-size: 24rpx;
    color: rgba(255, 255, 255, 0.7);
    margin-top: 6rpx;
  }
}

// 筛选 & 搜索栏
.filter-bar {
  background: #fff;
  padding: 0 24rpx;
  position: sticky;
  top: 0;
  z-index: 10;
}

.filter-tabs {
  display: flex;
  padding: 20rpx 0;
  gap: 8rpx;

  .filter-tab {
    font-size: 24rpx;
    color: #666;
    padding: 10rpx 24rpx;
    border-radius: 30rpx;
    background: #f5f5f5;

    &.active {
      color: #fff;
      background: #9B1C1C;
    }
  }
}

.search-row {
  display: flex;
  align-items: center;
  padding-bottom: 20rpx;
  gap: 16rpx;

  .search-input {
    flex: 1;
    height: 64rpx;
    background: #f5f5f5;
    border-radius: 32rpx;
    padding: 0 24rpx;
    font-size: 26rpx;
    color: #333;
  }

  .search-btn {
    font-size: 26rpx;
    color: #9B1C1C;
    padding: 0 16rpx;
    flex-shrink: 0;
  }
}

// 加载/错误/空状态
.loading-state {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 200rpx 0;
  .loading-text { font-size: 28rpx; color: #999; }
}

.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 200rpx 0;
  .error-icon { font-size: 96rpx; margin-bottom: 20rpx; }
  .error-text { font-size: 28rpx; color: #999; margin-bottom: 30rpx; }
  .retry-btn {
    background: #9B1C1C;
    padding: 18rpx 60rpx;
    border-radius: 40rpx;
    .retry-text { font-size: 28rpx; color: #fff; }
  }
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 160rpx 0;
  .empty-icon { font-size: 120rpx; margin-bottom: 24rpx; }
  .empty-text { font-size: 30rpx; color: #666; margin-bottom: 14rpx; }
  .empty-desc { font-size: 26rpx; color: #999; }
}

// 积分流水列表
.records-list {
  background: #fff;
  margin: 0 24rpx;
  border-radius: 16rpx;
  overflow: hidden;
  margin-top: 20rpx;
}

.record-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24rpx;
  border-bottom: 1rpx solid #f5f5f5;

  &:last-child {
    border-bottom: none;
  }

  .record-left {
    flex: 1;
    min-width: 0;
    margin-right: 20rpx;

    .record-remark {
      font-size: 28rpx;
      color: #333;
      margin-bottom: 8rpx;
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 1;
      overflow: hidden;
    }

    .record-meta {
      display: flex;
      align-items: center;
      gap: 16rpx;

      .record-type {
        font-size: 22rpx;
        color: #9B1C1C;
        background: #fdf0f0;
        padding: 2rpx 12rpx;
        border-radius: 4rpx;
      }

      .record-date {
        font-size: 22rpx;
        color: #bbb;
      }
    }
  }

  .record-right {
    flex-shrink: 0;

    .record-points {
      font-size: 32rpx;
      font-weight: bold;

      &.income {
        color: #52c41a;
      }

      &.expense {
        color: #ff4d4f;
      }
    }
  }
}

// 加载更多
.load-more, .loading-more, .no-more {
  text-align: center;
  padding: 30rpx 0;

  .load-more-text {
    font-size: 26rpx;
    color: #9B1C1C;
  }

  .loading-more-text {
    font-size: 26rpx;
    color: #999;
  }

  .no-more-text {
    font-size: 26rpx;
    color: #ccc;
  }
}
</style>
