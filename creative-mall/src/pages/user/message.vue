<template>
  <view class="message-page">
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
    <view class="empty-state" v-else-if="list.length === 0">
      <text class="empty-icon">📬</text>
      <text class="empty-text">暂无消息通知</text>
      <text class="empty-desc">系统消息会在这里展示</text>
    </view>

    <!-- 消息列表 -->
    <view class="message-list" v-else>
      <!-- 全部已读按钮 -->
      <view class="action-bar" v-if="unreadCount > 0">
        <text class="action-btn" @click="onMarkAllRead">全部已读</text>
        <text class="unread-hint">{{ unreadCount }}条未读</text>
      </view>

      <view
        class="message-item"
        :class="{ unread: !item.isRead }"
        v-for="item in list"
        :key="item.id"
        @click="onDetail(item)"
      >
        <view class="item-left">
          <view class="msg-icon" :class="item.type">
            <text>{{ getIcon(item.type) }}</text>
          </view>
          <view class="item-info">
            <view class="item-header">
              <text class="item-title">{{ item.title }}</text>
              <text class="item-time">{{ formatTime(item.createdAt) }}</text>
            </view>
            <text class="item-preview">{{ truncate(item.content, 50) }}</text>
          </view>
        </view>
        <view class="item-right" @click.stop="onDelete(item)">
          <text class="delete-btn">删除</text>
        </view>
      </view>

      <!-- 加载更多 -->
      <view class="load-more" v-if="hasMore && !loadingMore">
        <text class="load-more-text" @click="loadMore">加载更多</text>
      </view>
      <view class="loading-more" v-if="loadingMore">
        <text class="loading-text">加载中...</text>
      </view>
      <view class="no-more" v-if="!hasMore && list.length > 0">
        <text class="no-more-text">没有更多了</text>
      </view>
    </view>

    <!-- 消息详情弹窗 -->
    <view class="detail-modal" v-if="showDetail" @click="showDetail = false">
      <view class="detail-card" @click.stop>
        <view class="detail-header">
          <text class="detail-title">{{ currentMessage?.title }}</text>
          <text class="detail-close" @click="showDetail = false">✕</text>
        </view>
        <view class="detail-meta">
          <text class="detail-type">{{ typeLabel(currentMessage?.type) }}</text>
          <text class="detail-time">{{ formatTime(currentMessage?.createdAt) }}</text>
        </view>
        <view class="detail-content">{{ currentMessage?.content }}</view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import {
  getMessages,
  getMessageDetail,
  markAllMessagesRead,
  deleteMessage,
} from '@/api/message'
import type { MessageItem } from '@/api/message'
import dayjs from 'dayjs'

const list = ref<MessageItem[]>([])
const unreadCount = ref(0)
const loading = ref(true)
const loadingMore = ref(false)
const error = ref(false)
const hasMore = ref(true)
const page = ref(1)
const pageSize = 20

// 详情弹窗
const showDetail = ref(false)
const currentMessage = ref<MessageItem | null>(null)

// 获取图标
const getIcon = (type: string) => {
  const icons: Record<string, string> = {
    system: '📢',
    order: '📦',
    promotion: '🎉',
  }
  return icons[type] || '💬'
}

// 类型标签
const typeLabel = (type?: string) => {
  const labels: Record<string, string> = {
    system: '系统通知',
    order: '订单消息',
    promotion: '促销活动',
  }
  return labels[type || ''] || '消息'
}

// 截断文本
const truncate = (text: string, len: number) => {
  if (!text) return ''
  return text.length > len ? text.slice(0, len) + '...' : text
}

// 格式化时间
const formatTime = (dateStr: string) => {
  if (!dateStr) return ''
  const d = dayjs(dateStr)
  if (!d.isValid()) return dateStr
  const now = dayjs()
  if (d.isSame(now, 'day')) return d.format('HH:mm')
  if (d.isSame(now.subtract(1, 'day'), 'day')) return '昨天 ' + d.format('HH:mm')
  return d.format('MM-DD HH:mm')
}

// 加载数据
const loadData = async (isRefresh = true) => {
  if (isRefresh) {
    loading.value = true
    error.value = false
    page.value = 1
  }

  try {
    const res = await getMessages({ page: page.value, pageSize })
    if (isRefresh) {
      list.value = res.list
    } else {
      list.value = [...list.value, ...res.list]
    }
    unreadCount.value = res.unreadCount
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

// 查看消息详情
const onDetail = async (item: MessageItem) => {
  try {
    const detail = await getMessageDetail(item.id)
    currentMessage.value = detail
    showDetail.value = true

    // 标记为已读
    if (!item.isRead) {
      item.isRead = true
      unreadCount.value = Math.max(0, unreadCount.value - 1)
    }
  } catch (e: any) {
    // 离线模式：直接展示已有数据
    currentMessage.value = item
    showDetail.value = true
    if (!item.isRead) {
      item.isRead = true
      unreadCount.value = Math.max(0, unreadCount.value - 1)
    }
  }
}

// 全部已读
const onMarkAllRead = async () => {
  try {
    await markAllMessagesRead()
    list.value.forEach((item) => (item.isRead = true))
    unreadCount.value = 0
    uni.showToast({ title: '全部已读', icon: 'success' })
  } catch (e: any) {
    uni.showToast({ title: '操作失败', icon: 'none' })
  }
}

// 删除消息
const onDelete = (item: MessageItem) => {
  uni.showModal({
    title: '提示',
    content: '确定删除该消息吗？',
    success: async (res) => {
      if (res.confirm) {
        try {
          await deleteMessage(item.id)
          list.value = list.value.filter((i) => i.id !== item.id)
          uni.showToast({ title: '已删除', icon: 'success' })
        } catch (e: any) {
          uni.showToast({ title: '删除失败', icon: 'none' })
        }
      }
    },
  })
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
.message-page {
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

// 操作栏
.action-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20rpx 24rpx;
  background: #fff;
  border-bottom: 1rpx solid #f0f0f0;

  .action-btn {
    font-size: 26rpx;
    color: #9B1C1C;
  }

  .unread-hint {
    font-size: 24rpx;
    color: #999;
  }
}

// 消息列表
.message-list {
  .message-item {
    display: flex;
    align-items: center;
    padding: 24rpx;
    background: #fff;
    border-bottom: 1rpx solid #f5f5f5;
    position: relative;

    &.unread {
      background: #fdf7f7;
      &::before {
        content: '';
        position: absolute;
        top: 36rpx;
        left: 18rpx;
        width: 12rpx;
        height: 12rpx;
        background: #ff4d4f;
        border-radius: 50%;
      }
    }

    .item-left {
      flex: 1;
      display: flex;
      align-items: flex-start;
      min-width: 0;
    }

    .msg-icon {
      width: 72rpx;
      height: 72rpx;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      margin-right: 20rpx;
      font-size: 32rpx;

      &.system { background: #e6f7ff; }
      &.order { background: #fff7e6; }
      &.promotion { background: #fff1f0; }
    }

    .item-info {
      flex: 1;
      min-width: 0;

      .item-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 8rpx;
      }

      .item-title {
        font-size: 28rpx;
        color: #333;
        font-weight: 500;
      }

      .item-time {
        font-size: 22rpx;
        color: #bbb;
        flex-shrink: 0;
        margin-left: 16rpx;
      }

      .item-preview {
        font-size: 24rpx;
        color: #999;
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 1;
        overflow: hidden;
      }
    }

    .item-right {
      margin-left: 16rpx;
      flex-shrink: 0;

      .delete-btn {
        font-size: 22rpx;
        color: #ccc;
        padding: 8rpx;
      }
    }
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

// 详情弹窗
.detail-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;

  .detail-card {
    width: 640rpx;
    max-height: 80vh;
    background: #fff;
    border-radius: 20rpx;
    overflow: hidden;
    margin: 0 40rpx;

    .detail-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 30rpx 30rpx 20rpx;
      border-bottom: 1rpx solid #f0f0f0;

      .detail-title {
        font-size: 32rpx;
        font-weight: bold;
        color: #333;
        flex: 1;
        margin-right: 20rpx;
      }

      .detail-close {
        font-size: 36rpx;
        color: #999;
        padding: 8rpx;
      }
    }

    .detail-meta {
      display: flex;
      justify-content: space-between;
      padding: 16rpx 30rpx;
      .detail-type { font-size: 24rpx; color: #9B1C1C; }
      .detail-time { font-size: 24rpx; color: #bbb; }
    }

    .detail-content {
      padding: 20rpx 30rpx 40rpx;
      font-size: 28rpx;
      color: #333;
      line-height: 1.8;
      max-height: 50vh;
      overflow-y: auto;
    }
  }
}
</style>
