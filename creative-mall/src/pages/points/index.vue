<template>
  <view class="points-page">
    <!-- 积分余额 -->
    <view class="balance-section">
      <view class="balance-value">{{ balance }}</view>
      <view class="balance-label">当前积分</view>
      <view class="action-btns">
        <navigator url="/pages/points/records" class="action-btn" hover-class="btn-hover">
          积分明细
        </navigator>
        <navigator url="/pages/points-exchange/index" class="action-btn" hover-class="btn-hover">
          兑换优惠券
        </navigator>
      </view>
    </view>

    <!-- 积分流水 -->
    <view class="records-section">
      <view class="section-title">积分明细</view>

      <!-- 空状态 -->
      <view class="empty-state" v-if="records.length === 0 && !loading">
        <text class="empty-icon">📋</text>
        <text class="empty-text">暂无积分记录</text>
      </view>

      <!-- 流水列表 -->
      <view class="record-item" v-for="item in records" :key="item.id">
        <view class="record-left">
          <text class="record-remark">{{ item.remark || '积分变动' }}</text>
          <text class="record-date">{{ formatDate(item.createdAt) }}</text>
        </view>
        <view class="record-right">
          <text class="record-points" :class="item.type === 1 ? 'income' : 'expense'">
            {{ item.type === 1 ? '+' : '-' }}{{ item.points }}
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
import { getPointsBalance, getPointsRecords, type PointsRecord } from '@/api/points'

const balance = ref(0)
const records = ref<PointsRecord[]>([])
const loading = ref(false)
const hasMore = ref(true)
const currentPage = ref(1)
const pageSize = 20

// 加载积分余额
const loadBalance = async () => {
  try {
    const res = await getPointsBalance()
    balance.value = res.balance
  } catch (e: any) {
    // 静默失败
  }
}

// 加载积分流水
const loadRecords = async (isRefresh = false) => {
  if (loading.value) return

  loading.value = true
  if (isRefresh) {
    currentPage.value = 1
    records.value = []
    hasMore.value = true
  }

  try {
    const res = await getPointsRecords({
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
  return `${year}-${month}-${day}`
}

onMounted(() => {
  loadBalance()
  loadRecords(true)
})
</script>

<style lang="scss" scoped>
.points-page {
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

    &.disabled {
      opacity: 0.5;
    }

    &.btn-hover {
      background-color: rgba(255, 255, 255, 0.3);
    }
  }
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

    .record-remark {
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
    .record-points {
      font-size: $font-size-lg;
      font-weight: bold;

      &.income {
        color: $success-color;
      }

      &.expense {
        color: $error-color;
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
