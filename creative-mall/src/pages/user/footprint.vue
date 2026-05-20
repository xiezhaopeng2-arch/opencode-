<template>
  <view class="footprint-page">
    <!-- 加载状态 -->
    <view class="loading-state" v-if="loading">
      <text class="loading-text">加载中...</text>
    </view>

    <!-- 错误状态 -->
    <view class="error-state" v-else-if="error">
      <text class="error-icon">😞</text>
      <text class="error-text">加载失败</text>
      <view class="retry-btn" @click="loadData">
        <text class="retry-text">点击重试</text>
      </view>
    </view>

    <!-- 空状态 -->
    <view class="empty-state" v-else-if="groupedList.length === 0">
      <text class="empty-icon">👣</text>
      <text class="empty-text">暂无浏览历史</text>
      <text class="empty-desc">浏览过的商品会出现在这里</text>
    </view>

    <!-- 浏览历史列表（按日期分组） -->
    <view class="footprint-list" v-else>
      <!-- 清除按钮 -->
      <view class="clear-bar" v-if="groupedList.length > 0">
        <text class="clear-btn" @click="onClear">清除历史</text>
      </view>

      <view class="date-group" v-for="group in groupedList" :key="group.date">
        <view class="date-header">
          <text class="date-text">{{ group.date }}</text>
        </view>
        <view
          class="footprint-item"
          v-for="item in group.items"
          :key="item.id"
          @click="onProduct(item.productId)"
        >
          <image
            class="item-image"
            :src="item.image || '/static/placeholder.png'"
            mode="aspectFill"
          />
          <view class="item-info">
            <text class="item-name">{{ item.name }}</text>
            <view class="item-price-row">
              <text class="item-price">¥{{ item.salePrice || item.price }}</text>
            </view>
            <text class="item-status" v-if="item.status !== 1 || item.stock <= 0">
              {{ item.stock <= 0 ? '已售罄' : '已下架' }}
            </text>
          </view>
          <text class="item-arrow">></text>
        </view>
      </view>

      <!-- 加载更多 -->
      <view class="load-more" v-if="hasMore && !loadingMore">
        <text class="load-more-text" @click="loadMore">加载更多</text>
      </view>
      <view class="loading-more" v-if="loadingMore">
        <text class="loading-text">加载中...</text>
      </view>
      <view class="no-more" v-if="!hasMore && groupedList.length > 0">
        <text class="no-more-text">没有更多了</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { getFootprints, clearFootprints } from '@/api/footprint'
import type { FootprintItem } from '@/api/footprint'
import dayjs from 'dayjs'

const list = ref<FootprintItem[]>([])
const loading = ref(true)
const loadingMore = ref(false)
const error = ref(false)
const hasMore = ref(true)
const page = ref(1)
const pageSize = 20

// 按日期分组
interface DateGroup {
  date: string
  items: FootprintItem[]
}

const groupedList = computed(() => {
  const groups: DateGroup[] = []
  const dateMap = new Map<string, FootprintItem[]>()

  list.value.forEach((item) => {
    const key = item.date || formatDate(item.createdAt)
    if (!dateMap.has(key)) dateMap.set(key, [])
    dateMap.get(key)!.push(item)
  })

  dateMap.forEach((items, date) => {
    groups.push({ date, items })
  })

  return groups
})

// 格式化日期
const formatDate = (dateStr: string) => {
  if (!dateStr) return ''
  const d = dayjs(dateStr)
  if (!d.isValid()) return dateStr
  const now = dayjs()
  if (d.isSame(now, 'day')) return '今天'
  if (d.isSame(now.subtract(1, 'day'), 'day')) return '昨天'
  return d.format('YYYY年MM月DD日')
}

// 加载数据
const loadData = async (isRefresh = true) => {
  if (isRefresh) {
    loading.value = true
    error.value = false
    page.value = 1
  }

  try {
    const res = await getFootprints({ page: page.value, pageSize })
    if (isRefresh) {
      list.value = res.list
    } else {
      list.value = [...list.value, ...res.list]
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
  loadData(false)
}

// 清除历史
const onClear = () => {
  uni.showModal({
    title: '提示',
    content: '确定清除所有浏览历史吗？',
    success: async (res) => {
      if (res.confirm) {
        try {
          await clearFootprints()
          list.value = []
          uni.showToast({ title: '已清除', icon: 'success' })
        } catch (e: any) {
          uni.showToast({ title: '操作失败', icon: 'none' })
        }
      }
    },
  })
}

// 商品跳转
const onProduct = (productId: number) => {
  uni.navigateTo({ url: `/pages/product/detail?id=${productId}` })
}

// 下拉刷新
const onPullDownRefresh = async () => {
  await loadData(true)
  uni.stopPullDownRefresh()
}

// 页面显示时刷新
onShow(() => {
  loadData(true)
})
</script>

<style lang="scss" scoped>
.footprint-page {
  min-height: 100vh;
  background-color: $bg-color;
  padding-bottom: 30rpx;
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

// 清除按钮
.clear-bar {
  display: flex;
  justify-content: flex-end;
  padding: 16rpx 24rpx;

  .clear-btn {
    font-size: 26rpx;
    color: #999;
    padding: 8rpx 20rpx;
  }
}

// 日期分组
.date-group {
  margin-bottom: 16rpx;

  .date-header {
    padding: 16rpx 24rpx;
    .date-text {
      font-size: 26rpx;
      color: #999;
    }
  }
}

// 足迹条目
.footprint-item {
  display: flex;
  align-items: center;
  background: #fff;
  padding: 20rpx 24rpx;
  border-bottom: 1rpx solid #f5f5f5;

  &:first-of-type {
    border-top: 1rpx solid #f5f5f5;
  }

  .item-image {
    width: 140rpx;
    height: 140rpx;
    border-radius: 12rpx;
    flex-shrink: 0;
    background: #f5f5f5;
  }

  .item-info {
    flex: 1;
    margin-left: 20rpx;
    min-width: 0;

    .item-name {
      font-size: 28rpx;
      color: #333;
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      overflow: hidden;
      margin-bottom: 12rpx;
    }

    .item-price-row {
      margin-bottom: 8rpx;
      .item-price {
        font-size: 32rpx;
        font-weight: bold;
        color: #9B1C1C;
      }
    }

    .item-status {
      font-size: 22rpx;
      color: #ff4d4f;
    }
  }

  .item-arrow {
    font-size: 28rpx;
    color: #ccc;
    margin-left: 16rpx;
  }
}

// 加载更多
.load-more, .loading-more, .no-more {
  text-align: center;
  padding: 30rpx 0;

  .load-more-text { font-size: 26rpx; color: #9B1C1C; }
  .loading-text { font-size: 26rpx; color: #999; }
  .no-more-text { font-size: 26rpx; color: #ccc; }
}
</style>
