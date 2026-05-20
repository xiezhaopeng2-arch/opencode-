<template>
  <view class="refund-status-page">
    <!-- 加载状态 -->
    <view class="loading-state" v-if="loading">
      <text>加载中...</text>
    </view>

    <!-- 退款记录不存在 -->
    <view class="empty-state" v-else-if="!refundInfo">
      <text class="empty-text">暂无退款记录</text>
      <text class="empty-sub">该订单暂无退款申请记录</text>
    </view>

    <!-- 退款信息 -->
    <view v-else>
      <!-- 状态头部 -->
      <view class="status-header" :class="'status-' + refundInfo.status">
        <view class="status-icon">
          <text v-if="refundInfo.status === 'pending'">⏳</text>
          <text v-else-if="refundInfo.status === 'approved'">✅</text>
          <text v-else>❌</text>
        </view>
        <text class="status-title">{{ refundInfo.statusText }}</text>
        <text class="status-desc" v-if="refundInfo.status === 'pending'">您的退款申请正在审核中</text>
        <text class="status-desc" v-else-if="refundInfo.status === 'approved'">退款已审核通过，等待退款到账</text>
        <text class="status-desc" v-else>退款申请未通过，详情见审核意见</text>
      </view>

      <!-- 退款单号 -->
      <view class="info-card">
        <view class="info-row">
          <text class="info-label">退款单号</text>
          <text class="info-value">{{ refundInfo.refundNo }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">订单编号</text>
          <text class="info-value">{{ refundInfo.orderNo }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">退款金额</text>
          <text class="info-value price">¥{{ refundInfo.refundAmount }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">退款原因</text>
          <text class="info-value">{{ reasonText }}</text>
        </view>
      </view>

      <!-- 时间线 -->
      <view class="timeline-card">
        <view class="timeline-title">处理进度</view>
        <view class="timeline">
          <!-- 申请时间 -->
          <view class="timeline-item active">
            <view class="timeline-dot"></view>
            <view class="timeline-content">
              <text class="timeline-label">提交申请</text>
              <text class="timeline-time">{{ formatTime(refundInfo.applyTime) }}</text>
              <text class="timeline-remark" v-if="refundInfo.refundDesc">说明：{{ refundInfo.refundDesc }}</text>
            </view>
          </view>

          <!-- 审核时间（待审核时不显示） -->
          <view
            class="timeline-item"
            :class="{ active: refundInfo.auditTime }"
            v-if="refundInfo.status !== 'pending'"
          >
            <view class="timeline-dot"></view>
            <view class="timeline-content">
              <text class="timeline-label">
                {{ refundInfo.status === 'approved' ? '审核通过' : '审核未通过' }}
              </text>
              <text class="timeline-time" v-if="refundInfo.auditTime">
                {{ formatTime(refundInfo.auditTime) }}
              </text>
              <text class="timeline-remark" v-if="refundInfo.auditRemark">
                审核意见：{{ refundInfo.auditRemark }}
              </text>
            </view>
          </view>

          <!-- 退款到账时间 -->
          <view
            class="timeline-item"
            :class="{ active: refundInfo.refundTime }"
            v-if="refundInfo.refundTime"
          >
            <view class="timeline-dot"></view>
            <view class="timeline-content">
              <text class="timeline-label">退款到账</text>
              <text class="timeline-time">{{ formatTime(refundInfo.refundTime) }}</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 审核意见（已拒绝时） -->
      <view class="audit-card" v-if="refundInfo.status === 'rejected' && refundInfo.auditRemark">
        <view class="audit-title">拒绝原因</view>
        <view class="audit-content">{{ refundInfo.auditRemark }}</view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { orderApi } from '@/api/order'

interface RefundInfo {
  orderId: number
  orderNo: string
  refundNo: string
  refundAmount: string
  payAmount: string
  refundReason: string
  refundDesc: string
  status: string
  statusText: string
  applyTime: string
  auditTime: string | null
  auditRemark: string | null
  refundTime: string | null
}

const reasonTextMap: Record<string, string> = {
  quality_issue: '商品质量问题',
  description_mismatch: '商品与描述不符',
  slow_shipping: '发货速度太慢',
  damaged_goods: '商品损坏',
  changed_mind: '不想要了/拍错',
  other: '其他原因',
}

const loading = ref(true)
const refundInfo = ref<RefundInfo | null>(null)

const reasonText = computed(() => {
  if (!refundInfo.value) return ''
  return reasonTextMap[refundInfo.value.refundReason] || refundInfo.value.refundReason
})

onLoad((options: any) => {
  const orderId = parseInt(options?.orderId)
  if (orderId) {
    loadRefundStatus(orderId)
  } else {
    loading.value = false
  }
})

const loadRefundStatus = async (orderId: number) => {
  try {
    loading.value = true
    const data = await orderApi.getRefundStatus(orderId)
    refundInfo.value = data
  } catch (e) {
    // 404 说明暂无退款记录
  } finally {
    loading.value = false
  }
}

const formatTime = (timeStr: string) => {
  if (!timeStr) return ''
  const d = new Date(timeStr)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hour = String(d.getHours()).padStart(2, '0')
  const min = String(d.getMinutes()).padStart(2, '0')
  return `${year}-${month}-${day} ${hour}:${min}`
}
</script>

<style scoped>
.refund-status-page {
  min-height: 100vh;
  background-color: #f5f5f5;
}

.loading-state,
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 200rpx 0;
}

.empty-text {
  font-size: 32rpx;
  color: #666;
}

.empty-sub {
  font-size: 26rpx;
  color: #999;
  margin-top: 12rpx;
}

.status-header {
  padding: 60rpx 30rpx 40rpx;
  text-align: center;
  color: #fff;
}

.status-pending {
  background: linear-gradient(135deg, #f0ad4e, #f5c26b);
}

.status-approved {
  background: linear-gradient(135deg, #67C23A, #85CE61);
}

.status-rejected {
  background: linear-gradient(135deg, #f56c6c, #f89898);
}

.status-icon {
  font-size: 64rpx;
  margin-bottom: 16rpx;
}

.status-title {
  display: block;
  font-size: 36rpx;
  font-weight: bold;
  margin-bottom: 8rpx;
}

.status-desc {
  font-size: 26rpx;
  opacity: 0.9;
}

.info-card {
  background: #fff;
  margin: 20rpx;
  border-radius: 12rpx;
  padding: 24rpx;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14rpx 0;
  border-bottom: 1rpx solid #f5f5f5;
}

.info-row:last-child {
  border-bottom: none;
}

.info-label {
  font-size: 28rpx;
  color: #666;
  flex-shrink: 0;
}

.info-value {
  font-size: 28rpx;
  color: #333;
  text-align: right;
  word-break: break-all;
}

.info-value.price {
  color: #f44;
  font-weight: bold;
}

.timeline-card {
  background: #fff;
  margin: 0 20rpx 20rpx;
  border-radius: 12rpx;
  padding: 24rpx;
}

.timeline-title {
  font-size: 28rpx;
  color: #333;
  font-weight: bold;
  margin-bottom: 24rpx;
}

.timeline {
  padding-left: 20rpx;
}

.timeline-item {
  position: relative;
  padding-left: 40rpx;
  padding-bottom: 32rpx;
  border-left: 2rpx solid #e4e7ed;
}

.timeline-item:last-child {
  border-left-color: transparent;
  padding-bottom: 0;
}

.timeline-item.active {
  border-left-color: #9B1C1C;
}

.timeline-dot {
  position: absolute;
  left: -10rpx;
  top: 4rpx;
  width: 18rpx;
  height: 18rpx;
  border-radius: 50%;
  background: #e4e7ed;
  border: 4rpx solid #fff;
}

.timeline-item.active .timeline-dot {
  background: #9B1C1C;
}

.timeline-label {
  display: block;
  font-size: 28rpx;
  color: #999;
}

.timeline-item.active .timeline-label {
  color: #333;
  font-weight: bold;
}

.timeline-time {
  display: block;
  font-size: 24rpx;
  color: #999;
  margin-top: 4rpx;
}

.timeline-remark {
  display: block;
  font-size: 24rpx;
  color: #666;
  margin-top: 6rpx;
  background: #f5f5f5;
  padding: 10rpx 16rpx;
  border-radius: 6rpx;
}

.audit-card {
  background: #FFF7F7;
  margin: 0 20rpx 20rpx;
  border-radius: 12rpx;
  padding: 24rpx;
  border: 1rpx solid #FDE2E2;
}

.audit-title {
  font-size: 28rpx;
  color: #f56c6c;
  font-weight: bold;
  margin-bottom: 12rpx;
}

.audit-content {
  font-size: 26rpx;
  color: #666;
  line-height: 1.6;
}
</style>
