<template>
  <view class="refund-apply-page">
    <!-- 加载状态 -->
    <view class="loading-state" v-if="loading">
      <text>加载中...</text>
    </view>

    <!-- 订单信息 -->
    <view class="order-section" v-if="order">
      <view class="section-title">订单信息</view>
      <view class="order-card">
        <view class="order-row">
          <text class="label">订单编号</text>
          <text class="value">{{ order.orderNo }}</text>
        </view>
        <view class="order-row">
          <text class="label">订单状态</text>
          <text class="value status-text">{{ order.statusText }}</text>
        </view>
        <view class="order-row">
          <text class="label">实付金额</text>
          <text class="value price">¥{{ order.payAmount }}</text>
        </view>
      </view>
    </view>

    <!-- 商品信息 -->
    <view class="goods-section" v-if="order">
      <view class="section-title">商品信息</view>
      <view class="goods-list">
        <view class="goods-item" v-for="item in order.items" :key="item.id">
          <image class="goods-image" :src="item.image" mode="aspectFill" />
          <view class="goods-info">
            <text class="goods-name">{{ item.productName }}</text>
            <text class="goods-sku" v-if="item.skuName">{{ item.skuName }}</text>
            <view class="goods-price-row">
              <text class="goods-price">¥{{ item.price }}</text>
              <text class="goods-quantity">x{{ item.quantity }}</text>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 退款表单 -->
    <view class="refund-form-section" v-if="order">
      <view class="section-title">退款信息</view>

      <!-- 退款原因 -->
      <view class="form-group">
        <view class="form-label">
          <text class="required">*</text>
          <text>退款原因</text>
        </view>
        <view class="reason-list">
          <view
            class="reason-item"
            :class="{ active: selectedReason === reason.value }"
            v-for="reason in refundReasons"
            :key="reason.value"
            @tap="selectReason(reason.value)"
          >
            <text>{{ reason.label }}</text>
            <text class="reason-check" v-if="selectedReason === reason.value">✓</text>
          </view>
        </view>
      </view>

      <!-- 退款说明 -->
      <view class="form-group">
        <view class="form-label">
          <text>退款说明</text>
          <text class="optional">（选填）</text>
        </view>
        <textarea
          class="refund-textarea"
          v-model="refundDesc"
          placeholder="请描述您遇到的问题（选填）"
          placeholder-style="color: #C0C4CC;"
          :maxlength="200"
          auto-height
        />
        <text class="char-count">{{ refundDesc.length }}/200</text>
      </view>

      <!-- 退款金额提示 -->
      <view class="amount-tip">
        <text>退款金额：</text>
        <text class="amount-value">¥{{ order.payAmount }}</text>
      </view>
    </view>

    <!-- 底部提交按钮 -->
    <view class="submit-section">
      <button class="submit-btn" :disabled="submitting || !selectedReason" @tap="handleSubmit">
        {{ submitting ? '提交中...' : '提交退款申请' }}
      </button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { orderApi } from '@/api/order'

interface OrderInfo {
  id: number
  orderNo: string
  status: number
  statusText: string
  totalAmount: string
  payAmount: string
  items: Array<{
    id: number
    productName: string
    skuName?: string
    image: string
    price: string
    quantity: number
  }>
}

const refundReasons = [
  { label: '商品质量问题', value: 'quality_issue' },
  { label: '商品与描述不符', value: 'description_mismatch' },
  { label: '发货速度太慢', value: 'slow_shipping' },
  { label: '商品损坏', value: 'damaged_goods' },
  { label: '不想要了/拍错', value: 'changed_mind' },
  { label: '其他原因', value: 'other' },
]

const loading = ref(true)
const submitting = ref(false)
const order = ref<OrderInfo | null>(null)
const selectedReason = ref('')
const refundDesc = ref('')

const selectReason = (value: string) => {
  selectedReason.value = value
}

onLoad((options: any) => {
  const orderId = parseInt(options?.orderId)
  if (orderId) {
    loadOrderDetail(orderId)
  } else {
    loading.value = false
    uni.showToast({ title: '订单信息不存在', icon: 'none' })
  }
})

const loadOrderDetail = async (orderId: number) => {
  try {
    loading.value = true
    const data = await orderApi.getOrderDetail(orderId)
    order.value = data
  } catch (e) {
    uni.showToast({ title: '加载订单信息失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

const handleSubmit = async () => {
  if (!selectedReason.value) {
    uni.showToast({ title: '请选择退款原因', icon: 'none' })
    return
  }
  if (!order.value) return

  submitting.value = true
  try {
    await orderApi.refundOrder(order.value.id, {
      reason: selectedReason.value,
      refundDesc: refundDesc.value,
      applyType: 'full',
    })
    uni.showToast({ title: '退款申请已提交', icon: 'success', duration: 2000 })
    setTimeout(() => {
      uni.redirectTo({
        url: `/pages/order/refund-status?orderId=${order.value!.id}`,
      })
    }, 2000)
  } catch (e: any) {
    uni.showToast({
      title: e.message || '提交失败，请稍后重试',
      icon: 'none',
    })
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.refund-apply-page {
  min-height: 100vh;
  background-color: #f5f5f5;
  padding-bottom: 120rpx;
}

.loading-state {
  display: flex;
  justify-content: center;
  padding: 100rpx 0;
  color: #999;
}

.section-title {
  font-size: 28rpx;
  color: #666;
  padding: 24rpx 30rpx 16rpx;
}

.order-card {
  background: #fff;
  margin: 0 20rpx;
  border-radius: 12rpx;
  padding: 24rpx;
}

.order-row {
  display: flex;
  justify-content: space-between;
  padding: 12rpx 0;
  font-size: 28rpx;
}

.order-row .label {
  color: #666;
}

.order-row .value {
  color: #333;
}

.order-row .price {
  color: #f44;
  font-weight: bold;
  font-size: 30rpx;
}

.goods-section {
  margin-top: 20rpx;
}

.goods-list {
  background: #fff;
  margin: 0 20rpx;
  border-radius: 12rpx;
  padding: 20rpx 24rpx;
}

.goods-item {
  display: flex;
  align-items: center;
  padding: 12rpx 0;
  border-bottom: 1rpx solid #f0f0f0;
}

.goods-item:last-child {
  border-bottom: none;
}

.goods-image {
  width: 120rpx;
  height: 120rpx;
  border-radius: 8rpx;
  margin-right: 20rpx;
  background: #f5f5f5;
}

.goods-info {
  flex: 1;
}

.goods-name {
  font-size: 28rpx;
  color: #333;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.goods-sku {
  font-size: 24rpx;
  color: #999;
  margin-top: 6rpx;
  display: block;
}

.goods-price-row {
  display: flex;
  justify-content: space-between;
  margin-top: 10rpx;
}

.goods-price {
  font-size: 28rpx;
  color: #f44;
}

.goods-quantity {
  font-size: 24rpx;
  color: #999;
}

.refund-form-section {
  margin-top: 20rpx;
}

.form-group {
  background: #fff;
  margin: 0 20rpx;
  border-radius: 12rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;
}

.form-label {
  font-size: 28rpx;
  color: #333;
  margin-bottom: 16rpx;
}

.required {
  color: #f44;
  margin-right: 4rpx;
}

.optional {
  font-size: 24rpx;
  color: #999;
  margin-left: 8rpx;
}

.reason-list {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.reason-item {
  flex: 0 0 calc(50% - 8rpx);
  padding: 20rpx 16rpx;
  border: 2rpx solid #e4e7ed;
  border-radius: 8rpx;
  font-size: 26rpx;
  color: #666;
  text-align: center;
  position: relative;
  box-sizing: border-box;
}

.reason-item.active {
  border-color: #9B1C1C;
  color: #9B1C1C;
  background: #FEF0F0;
}

.reason-check {
  position: absolute;
  right: 8rpx;
  bottom: 4rpx;
  font-size: 22rpx;
  color: #9B1C1C;
}

.refund-textarea {
  width: 100%;
  min-height: 140rpx;
  background: #f5f5f5;
  border-radius: 8rpx;
  padding: 16rpx;
  font-size: 28rpx;
  box-sizing: border-box;
}

.char-count {
  font-size: 22rpx;
  color: #c0c4cc;
  text-align: right;
  display: block;
  margin-top: 8rpx;
}

.amount-tip {
  background: #fff;
  margin: 0 20rpx;
  border-radius: 12rpx;
  padding: 24rpx;
  display: flex;
  justify-content: space-between;
  font-size: 28rpx;
  color: #333;
}

.amount-value {
  color: #f44;
  font-weight: bold;
  font-size: 32rpx;
}

.submit-section {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: #fff;
  padding: 20rpx 30rpx;
  padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
  box-shadow: 0 -2rpx 8rpx rgba(0, 0, 0, 0.05);
}

.submit-btn {
  width: 100%;
  background: #9B1C1C;
  color: #fff;
  font-size: 32rpx;
  border-radius: 44rpx;
  height: 88rpx;
  line-height: 88rpx;
}

.submit-btn[disabled] {
  background: #ccc;
  color: #fff;
}
</style>
