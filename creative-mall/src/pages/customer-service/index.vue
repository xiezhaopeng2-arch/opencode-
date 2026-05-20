<template>
  <view class="customer-service-page">
    <!-- 顶部提示 -->
    <view class="header-tip">
      <view class="tip-row">
        <text class="tip-icon">💬</text>
        <text class="tip-text">您好，有什么可以帮助您的？</text>
      </view>
      <text class="tip-desc">我们的客服将尽快回复您的消息</text>
    </view>

    <!-- 消息列表 -->
    <scroll-view class="message-list" scroll-y :scroll-top="scrollTop" @scrolltolower="loadMore">
      <!-- 加载中 -->
      <view v-if="loading && messages.length === 0" class="loading-state">
        <text>加载中...</text>
      </view>

      <!-- 空状态 -->
      <view v-else-if="!loading && messages.length === 0" class="empty-state">
        <text class="empty-icon">📭</text>
        <text class="empty-text">暂无消息记录</text>
        <text class="empty-desc">发送一条消息开始对话吧</text>
      </view>

      <!-- 消息项 -->
      <view v-else class="message-items">
        <view
          v-for="msg in messages"
          :key="msg.id"
          class="message-item"
        >
          <!-- 用户消息 -->
          <view class="msg-row user-msg">
            <view class="msg-bubble user-bubble">
              <image
                v-if="msg.type === 'image'"
                :src="msg.content"
                mode="widthFix"
                class="msg-image"
                @click="previewImage(msg.content)"
              />
              <text v-else class="msg-text">{{ msg.content }}</text>
            </view>
          </view>

          <!-- 商家回复 -->
          <view v-if="msg.replyContent" class="msg-row reply-msg">
            <view class="msg-bubble reply-bubble">
              <text class="msg-text">{{ msg.replyContent }}</text>
            </view>
            <text class="msg-time" v-if="msg.replyTime">{{ formatTime(msg.replyTime) }}</text>
          </view>

          <!-- 消息时间和状态 -->
          <view class="msg-meta">
            <text class="msg-time">{{ formatTime(msg.createdAt) }}</text>
            <text class="msg-status" :class="msg.status">
              {{ msg.status === 'pending' ? '待回复' : msg.status === 'replied' ? '已回复' : '已读' }}
            </text>
          </view>
        </view>
      </view>

      <!-- 加载更多 -->
      <view v-if="hasMore" class="load-more">
        <text>{{ loadingMore ? '加载中...' : '上拉加载更多' }}</text>
      </view>
    </scroll-view>

    <!-- 底部输入区 -->
    <view class="input-bar safe-area-bottom">
      <view class="input-actions">
        <view class="action-btn" @click="chooseImage">
          <text class="iconfont">🖼️</text>
        </view>
      </view>
      <view class="input-wrapper">
        <input
          v-model="inputText"
          class="msg-input"
          type="text"
          placeholder="请输入您的问题..."
          :disabled="sending"
          confirm-type="send"
          @confirm="sendTextMessage"
        />
      </view>
      <view class="send-btn" :class="{ disabled: !canSend }" @click="sendTextMessage">
        <text>发送</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import {
  getCustomerServiceMessages,
  sendCustomerServiceMessage,
  uploadCustomerServiceImage,
} from '@/api/customer-service'

interface Message {
  id: number
  content: string
  type: string
  status: string
  replyContent?: string | null
  replyTime?: string | null
  createdAt: string
}

const messages = ref<Message[]>([])
const inputText = ref('')
const sending = ref(false)
const loading = ref(false)
const loadingMore = ref(false)
const scrollTop = ref(0)
const page = ref(1)
const pageSize = 20
const total = ref(0)

const hasMore = computed(() => messages.value.length < total.value)
const canSend = computed(() => inputText.value.trim().length > 0 && !sending.value)

// 加载消息列表
const fetchMessages = async (isLoadMore = false) => {
  if (isLoadMore) {
    loadingMore.value = true
  } else {
    loading.value = true
    page.value = 1
  }

  try {
    const res = await getCustomerServiceMessages({
      page: page.value,
      pageSize,
    })

    if (isLoadMore) {
      messages.value = [...messages.value, ...res.list]
    } else {
      messages.value = res.list
    }
    total.value = res.pagination.total
  } catch (e) {
    uni.showToast({ title: '加载失败', icon: 'none' })
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

// 加载更多
const loadMore = () => {
  if (!hasMore.value || loadingMore.value) return
  page.value++
  fetchMessages(true)
}

// 发送文本消息
const sendTextMessage = async () => {
  if (!canSend.value) return

  const content = inputText.value.trim()
  inputText.value = ''
  sending.value = true

  try {
    await sendCustomerServiceMessage({
      content,
      type: 'text',
    })
    // 重新加载消息列表
    page.value = 1
    await fetchMessages()
    // 滚动到底部
    scrollToBottom()
  } catch (e: any) {
    uni.showToast({ title: e.message || '发送失败', icon: 'none' })
    inputText.value = content // 恢复输入
  } finally {
    sending.value = false
  }
}

// 选择图片
const chooseImage = () => {
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: async (res) => {
      const filePath = res.tempFilePaths[0]
      if (!filePath) return

      sending.value = true
      uni.showLoading({ title: '上传中...', mask: true })

      try {
        const uploadRes = await uploadCustomerServiceImage(filePath)
        uni.hideLoading()

        // 发送图片消息
        await sendCustomerServiceMessage({
          content: uploadRes.url,
          type: 'image',
        })

        page.value = 1
        await fetchMessages()
        scrollToBottom()
      } catch (e: any) {
        uni.hideLoading()
        uni.showToast({ title: e.message || '上传失败', icon: 'none' })
      } finally {
        sending.value = false
      }
    },
  })
}

// 预览图片
const previewImage = (url: string) => {
  uni.previewImage({
    urls: [url],
    current: url,
  })
}

// 滚动到底部
const scrollToBottom = () => {
  // 使用一个随机值触发scroll-top更新
  scrollTop.value = Math.random()
}

// 格式化时间
const formatTime = (timeStr: string) => {
  if (!timeStr) return ''
  const date = new Date(timeStr)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)

  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes}分钟前`
  if (hours < 24) return `${hours}小时前`

  const month = date.getMonth() + 1
  const day = date.getDate()
  const hour = date.getHours().toString().padStart(2, '0')
  const minute = date.getMinutes().toString().padStart(2, '0')

  if (date.getFullYear() === now.getFullYear()) {
    return `${month}月${day}日 ${hour}:${minute}`
  }
  return `${date.getFullYear()}-${month}-${day} ${hour}:${minute}`
}

onMounted(() => {
  // 检查登录状态
  const token = uni.getStorageSync('token')
  if (!token) {
    uni.showToast({ title: '请先登录', icon: 'none' })
    setTimeout(() => {
      uni.navigateBack()
    }, 1500)
    return
  }
  fetchMessages()
})
</script>

<style lang="scss" scoped>
.customer-service-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: #f5f5f5;
}

.header-tip {
  background: #fff;
  padding: 24rpx 32rpx;
  border-bottom: 1px solid #eee;

  .tip-row {
    display: flex;
    align-items: center;
    margin-bottom: 8rpx;

    .tip-icon {
      font-size: 32rpx;
      margin-right: 12rpx;
    }

    .tip-text {
      font-size: 28rpx;
      color: #333;
      font-weight: 500;
    }
  }

  .tip-desc {
    font-size: 24rpx;
    color: #999;
    padding-left: 44rpx;
  }
}

.message-list {
  flex: 1;
  padding: 24rpx;
  overflow-y: auto;
}

.loading-state,
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding-top: 200rpx;

  .empty-icon {
    font-size: 80rpx;
    margin-bottom: 24rpx;
  }

  .empty-text {
    font-size: 28rpx;
    color: #666;
    margin-bottom: 12rpx;
  }

  .empty-desc {
    font-size: 24rpx;
    color: #999;
  }
}

.message-items {
  display: flex;
  flex-direction: column;
  gap: 32rpx;
}

.message-item {
  display: flex;
  flex-direction: column;
}

.msg-row {
  display: flex;
  margin-bottom: 8rpx;
}

.user-msg {
  justify-content: flex-end;
}

.reply-msg {
  justify-content: flex-start;
}

.msg-bubble {
  max-width: 80%;
  padding: 20rpx 24rpx;
  border-radius: 16rpx;
  word-break: break-all;
}

.user-bubble {
  background: $primary-color;
  color: #fff;
  border-bottom-right-radius: 4rpx;

  .msg-text {
    font-size: 28rpx;
    line-height: 1.5;
  }
}

.reply-bubble {
  background: #fff;
  border: 1px solid #eee;
  border-bottom-left-radius: 4rpx;

  .msg-text {
    font-size: 28rpx;
    line-height: 1.5;
    color: #333;
  }
}

.msg-image {
  max-width: 400rpx;
  border-radius: 8rpx;
}

.msg-meta {
  display: flex;
  align-items: center;
  gap: 12rpx;
  padding: 0 8rpx;

  .msg-time {
    font-size: 22rpx;
    color: #ccc;
  }

  .msg-status {
    font-size: 22rpx;
    padding: 2rpx 12rpx;
    border-radius: 8rpx;

    &.pending {
      color: #ff9800;
      background: rgba(#ff9800, 0.1);
    }

    &.replied {
      color: #4caf50;
      background: rgba(#4caf50, 0.1);
    }

    &.read {
      color: #999;
      background: rgba(#999, 0.1);
    }
  }
}

.load-more {
  text-align: center;
  padding: 24rpx;
  font-size: 24rpx;
  color: #999;
}

// 底部输入区
.input-bar {
  display: flex;
  align-items: center;
  background: #fff;
  padding: 16rpx 24rpx;
  border-top: 1px solid #eee;
  gap: 16rpx;

  .input-actions {
    .action-btn {
      width: 60rpx;
      height: 60rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      background: #f5f5f5;

      .iconfont {
        font-size: 32rpx;
      }
    }
  }

  .input-wrapper {
    flex: 1;
    background: #f5f5f5;
    border-radius: 32rpx;
    padding: 0 24rpx;

    .msg-input {
      height: 64rpx;
      font-size: 28rpx;
    }
  }

  .send-btn {
    width: 100rpx;
    height: 64rpx;
    background: $primary-color;
    border-radius: 32rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #fff;
    font-size: 26rpx;

    &.disabled {
      opacity: 0.5;
    }
  }
}
</style>
