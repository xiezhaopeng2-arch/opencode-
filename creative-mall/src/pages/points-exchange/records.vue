<template>
  <view class="exchange-records-page">
    <!-- 兑换记录列表 -->
    <view class="records-section">
      <view class="section-title">兑换记录</view>

      <!-- 空状态 -->
      <view class="empty-state" v-if="records.length === 0 && !loading">
        <text class="empty-icon">📋</text>
        <text class="empty-text">暂无兑换记录</text>
      </view>

      <!-- 记录列表 -->
      <view class="record-item" v-for="item in records" :key="item.id">
        <view class="record-left">
          <text class="record-name">{{ item.couponName }}</text>
          <text class="record-date">{{ formatDate(item.createdAt) }}</text>
        </view>
        <view class="record-right">
          <text class="record-points">-{{ item.points }}</text>
          <text class="record-status" :class="item.status">
            {{ formatStatus(item.status) }}
          </text>
        </view>
      </view>

      <!-- 加载更多 -->
      <view class="load-more" v-if="hasMore">
        <text class="load-more-text" @click="loadMore">{{ loading ? '加载中...' : '加载更多' }}</text>
      </view>
      <view class="no-more" v-if="!hasMore && records.length > 0">
        <text class="no-more-text">没有更多了</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getExchangeRecords, type ExchangeRecord } from '@/api/pointsExchange'

const records = ref<ExchangeRecord[]>([])
const loading = ref(false)
const hasMore = ref(true)
const currentPage = ref(1)
const pageSize = 20

// 加载兑换记录
const loadRecords = async (isRefresh = false) => {
  if (loading.value) return

  loading.value = true
  if (isRefresh) {
    currentPage.value = 1
    records.value = []
    hasMore.value = true
  }

  try {
    const res = await getExchangeRecords({
      page: currentPage.value,
      pageSize,
    })

    if (isRefresh) {
      records.value = res.list
    } else {
      records.value = [...records.value, ...res.list]
    }

    hasMore.value = currentPage.value < res.pagination.totalPages
    if (hasMore.value) {
      currentPage.value++
    }
  } catch (e: any) {
    uni.showToast({ title: '加载失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

// 加载更多
const loadMore = () => {
  if (hasMore.value && !loading.value) {
    loadRecords()
  }
}

// 格式化日期
const formatDate = (dateStr: string) => {
  const date = new Date(dateStr)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  return `${year}-${month}-${day} ${hour}:${minute}`
}

// 格式化状态
const formatStatus = (status: string) => {
  const statusMap: Record<string, string> = {
    success: '成功',
    failed: '失败',
    pending: '处理中',
  }
  return statusMap[status] || status
}

onMounted(() => {
  loadRecords(true)
})
</script>

<style lang="scss" scoped>
.exchange-records-page {
  min-height: 100vh;
  background-color: $bg-color;
}

.records-section {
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

.record-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: $spacing-base 0;
  border-bottom: 1rpx solid $border-color;

  &:last-child {
    border-bottom: none;
  }

  .record-left {
    display: flex;
    flex-direction: column;

    .record-name {
      font-size: $font-size-base;
      color: $text-color;
      margin-bottom: $spacing-xs;
    }

    .record-date {
      font-size: $font-size-sm;
      color: $text-light;
    }
  }

  .record-right {
    display: flex;
    flex-direction: column;
    align-items: flex-end;

    .record-points {
      font-size: $font-size-lg;
      font-weight: bold;
      color: $error-color;
      margin-bottom: $spacing-xs;
    }

    .record-status {
      font-size: $font-size-xs;
      padding: $spacing-xs $spacing-sm;
      border-radius: $radius-round;

      &.success {
        background-color: rgba($success-color, 0.1);
        color: $success-color;
      }

      &.failed {
        background-color: rgba($error-color, 0.1);
        color: $error-color;
      }

      &.pending {
        background-color: rgba($warning-color, 0.1);
        color: $warning-color;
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