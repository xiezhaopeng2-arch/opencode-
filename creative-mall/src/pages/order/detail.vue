<template>
  <view class="order-detail-page">
    <!-- 加载状态 -->
    <view class="loading-state" v-if="loading">
      <text>加载中...</text>
    </view>
    
    <!-- 订单详情内容 -->
    <view class="order-detail-content" v-else-if="order">
      <!-- 订单状态模块 -->
      <view class="order-status-section">
        <view class="status-header">
          <text class="order-no">订单号: {{ order.orderNo }}</text>
          <text class="order-status" :class="`status-${order.status}`">{{ order.statusText }}</text>
        </view>
        <view class="status-tips" v-if="order.status === 1 && order.expireTime">
          <text>请在 {{ formatExpireTime(order.expireTime) }} 内完成支付，逾期订单将自动取消</text>
        </view>
      </view>
      
      <!-- 商品列表模块 -->
      <view class="goods-section">
        <view class="section-title">商品信息</view>
        <view class="goods-list">
          <view class="goods-item" v-for="item in order.items" :key="item.id">
            <image class="goods-image" :class="{ 'no-image': !item.image }" :src="item.image" mode="aspectFill" />
            <view class="goods-info">
              <text class="goods-name">{{ item.productName }}</text>
              <text class="goods-sku" v-if="item.skuName">{{ item.skuName }}</text>
              <view class="goods-price">
                <text class="price">¥{{ item.price }}</text>
                <text class="quantity">x{{ item.quantity }}</text>
              </view>
            </view>
            <text class="goods-total">¥{{ item.totalPrice }}</text>
          </view>
        </view>
      </view>
      
      <!-- 价格明细模块 -->
      <view class="price-section">
        <view class="section-title">价格明细</view>
        <view class="price-list">
          <view class="price-row">
            <text class="price-label">商品总价</text>
            <text class="price-value">¥{{ order.totalAmount }}</text>
          </view>
          <view class="price-row">
            <text class="price-label">运费</text>
            <text class="price-value">¥{{ order.freightAmount }}</text>
          </view>
          <view class="price-row" v-if="parseFloat(order.discountAmount) > 0">
            <text class="price-label">优惠金额</text>
            <text class="price-value discount">-¥{{ order.discountAmount }}</text>
          </view>
          <view class="price-row total">
            <text class="price-label">实付金额</text>
            <text class="price-value">¥{{ order.payAmount }}</text>
          </view>
        </view>
      </view>
      
      <!-- 收货信息模块 -->
      <view class="address-section">
        <view class="section-title">收货信息</view>
        <view class="address-info">
          <view class="consignee">
            <text class="name">{{ order.receiver }}</text>
            <text class="phone">{{ order.phone }}</text>
          </view>
          <view class="address-detail">{{ order.address }}</view>
          <view class="remark" v-if="order.remark">
            <text class="remark-label">备注:</text>
            <text class="remark-content">{{ order.remark }}</text>
          </view>
        </view>
      </view>
      
      <!-- 订单时间线模块 -->
      <view class="timeline-section">
        <view class="section-title">订单时间线</view>
        <view class="timeline">
          <view class="timeline-item">
            <view class="timeline-dot"></view>
            <view class="timeline-content">
              <text class="timeline-title">订单创建</text>
              <text class="timeline-time">{{ formatTime(order.createdAt) }}</text>
            </view>
          </view>
          <view class="timeline-item" v-if="order.status >= 2">
            <view class="timeline-dot"></view>
            <view class="timeline-content">
              <text class="timeline-title">订单支付</text>
              <text class="timeline-time">{{ formatTime(order.createdAt) }}</text>
            </view>
          </view>
          <view class="timeline-item" v-if="order.status >= 3">
            <view class="timeline-dot"></view>
            <view class="timeline-content">
              <text class="timeline-title">订单发货</text>
              <text class="timeline-time">待实现</text>
            </view>
          </view>
          <view class="timeline-item" v-if="order.status >= 4">
            <view class="timeline-dot"></view>
            <view class="timeline-content">
              <text class="timeline-title">确认收货</text>
              <text class="timeline-time">待实现</text>
            </view>
          </view>
        </view>
      </view>
      
      <!-- 操作按钮模块 -->
      <view class="action-section">
        <view class="action-buttons">
          <!-- 待支付状态 -->
          <view class="btn-group" v-if="order.status === 1">
            <view class="btn btn-default" @click="onCancel">取消订单</view>
            <view class="btn btn-primary" @click="onPay">立即支付</view>
          </view>
          
          <!-- 待发货状态 -->
          <view class="btn-group" v-if="order.status === 2">
            <view class="btn btn-default" @click="onRefund">申请退款</view>
          </view>

          <!-- 待收货状态 -->
          <view class="btn-group" v-if="order.status === 3">
            <view class="btn btn-default" @click="onRefund">申请退款</view>
            <view class="btn btn-primary" @click="onConfirm">确认收货</view>
          </view>

          <!-- 已完成状态 -->
          <view class="btn-group" v-if="order.status === 4">
            <view class="btn btn-default" @click="onRefund">申请退款</view>
            <view class="btn btn-primary" @click="onRebuy">再次购买</view>
          </view>

          <!-- 退款中状态 -->
          <view class="btn-group" v-if="order.status === 6">
            <view class="btn btn-primary" @click="onViewRefund">查看退款状态</view>
          </view>
          
          <!-- 已取消状态 -->
          <view class="btn-group" v-if="order.status === 5">
            <view class="btn btn-primary" @click="onRebuy">再次购买</view>
          </view>
          
          <!-- 已退款状态 -->
          <view class="btn-group" v-if="order.status === 7">
            <view class="btn btn-primary" @click="onRebuy">再次购买</view>
          </view>
        </view>
      </view>
    </view>
    
    <!-- 错误状态 -->
    <view class="error-state" v-else>
      <text>订单不存在或加载失败</text>
      <view class="btn btn-primary" @click="onBack">返回</view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getOrderDetail, cancelOrder, confirmOrder, payOrder } from '@/api/order'

interface OrderItem {
  id: number
  productName: string
  skuName?: string
  image: string
  price: string
  quantity: number
  totalPrice: string
}

interface Order {
  id: number
  orderNo: string
  status: number
  statusText: string
  totalAmount: string
  freightAmount: string
  discountAmount: string
  payAmount: string
  receiver: string
  phone: string
  address: string
  remark?: string
  items: OrderItem[]
  createdAt: string
  expireTime?: string
}

const order = ref<Order | null>(null)
const loading = ref(true)

// 获取订单详情
const fetchOrderDetail = async () => {
  try {
    loading.value = true
    // 从页面参数获取订单ID
    const pages = getCurrentPages()
    const currentPage = pages[pages.length - 1] as any
    const orderId = currentPage.options.id
    
    if (!orderId) {
      console.error('缺少订单ID参数')
      return
    }
    
    const data = await getOrderDetail(parseInt(orderId))
    
    // 处理图片URL：拼接完整的后端地址，确保在任何环境下都能正确加载
    const baseUrl = import.meta.env.VITE_API_BASE_URL || ''
    if (data && data.items) {
      data.items = data.items.map(item => ({
        ...item,
        image: item.image && !item.image.startsWith('http') && baseUrl
          ? `${baseUrl.replace(/\/$/, '')}/${item.image.replace(/^\//, '')}`
          : item.image
      }))
    }
    
    order.value = data
  } catch (error) {
    console.error('获取订单详情失败:', error)
  } finally {
    loading.value = false
  }
}

// 格式化时间
const formatTime = (timeStr: string) => {
  const date = new Date(timeStr)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

// 格式化过期时间
const formatExpireTime = (expireTime: string) => {
  const now = new Date()
  const expire = new Date(expireTime)
  const diff = expire.getTime() - now.getTime()
  
  if (diff <= 0) return '已过期'
  
  const minutes = Math.floor(diff / (1000 * 60))
  const seconds = Math.floor((diff % (1000 * 60)) / 1000)
  
  return `${minutes}分${seconds}秒`
}

// 取消订单
const onCancel = async () => {
  if (!order.value) return
  
  try {
    await cancelOrder(order.value.id)
    uni.showToast({
      title: '订单已取消',
      icon: 'success'
    })
    // 重新获取订单详情
    await fetchOrderDetail()
  } catch (error: any) {
    uni.showToast({
      title: error.message || '取消失败',
      icon: 'none'
    })
  }
}

// 支付订单
const onPay = async () => {
  if (!order.value) return
  
  try {
    await payOrder(order.value.id)
    uni.showToast({
      title: '支付成功',
      icon: 'success'
    })
    // 跳转到支付结果页
    setTimeout(() => {
      uni.redirectTo({
        url: `/pages/order/pay-result?orderId=${order.value!.id}&status=success`
      })
    }, 1000)
  } catch (error: any) {
    uni.showToast({
      title: error.message || '支付失败',
      icon: 'none'
    })
  }
}

// 确认收货
const onConfirm = async () => {
  if (!order.value) return
  
  try {
    await confirmOrder(order.value.id)
    uni.showToast({
      title: '确认收货成功',
      icon: 'success'
    })
    // 重新获取订单详情
    await fetchOrderDetail()
  } catch (error: any) {
    uni.showToast({
      title: error.message || '确认收货失败',
      icon: 'none'
    })
  }
}

// 申请退款（跳转至退款申请页面）
const onRefund = () => {
  if (!order.value) return
  uni.navigateTo({
    url: `/pages/order/refund-apply?orderId=${order.value.id}`
  })
}

// 查看退款状态
const onViewRefund = () => {
  if (!order.value) return
  uni.navigateTo({
    url: `/pages/order/refund-status?orderId=${order.value.id}`
  })
}

// 再次购买
const onRebuy = () => {
  // 跳转到购物车或商品页面
  uni.switchTab({
    url: '/pages/cart/index'
  })
}

// 返回
const onBack = () => {
  uni.navigateBack()
}

onMounted(() => {
  fetchOrderDetail()
})
</script>

<style lang="scss" scoped>
.order-detail-page {
  min-height: 100vh;
  background-color: #f5f5f5;
  padding-bottom: 120px;
}

.loading-state,
.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 400rpx;
  color: #999;
  font-size: 28rpx;
  
  .btn {
    margin-top: 30rpx;
  }
}

.order-status-section {
  background-color: #fff;
  padding: 30rpx;
  margin-bottom: 20rpx;
  
  .status-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20rpx;
    
    .order-no {
      font-size: 28rpx;
      color: #666;
    }
    
    .order-status {
      font-size: 28rpx;
      font-weight: bold;
      
      &.status-1 { color: #ff9900; }
      &.status-2 { color: #1890ff; }
      &.status-3 { color: #52c41a; }
      &.status-4 { color: #52c41a; }
      &.status-5 { color: #999; }
      &.status-6 { color: #faad14; }
      &.status-7 { color: #999; }
    }
  }
  
  .status-tips {
    font-size: 24rpx;
    color: #ff9900;
    background-color: #fff7e6;
    padding: 20rpx;
    border-radius: 8rpx;
  }
}

.section-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 20rpx;
}

.goods-section {
  background-color: #fff;
  padding: 30rpx;
  margin-bottom: 20rpx;
  
  .goods-list {
    .goods-item {
      display: flex;
      align-items: center;
      padding: 20rpx 0;
      border-bottom: 1rpx solid #f0f0f0;
      
      &:last-child {
        border-bottom: none;
      }
      
      .goods-image {
        width: 160rpx;
        height: 160rpx;
        border-radius: 8rpx;
        margin-right: 20rpx;
        
        &.no-image {
          background: linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%);
        }
      }
      
      .goods-info {
        flex: 1;
        
        .goods-name {
          font-size: 28rpx;
          color: #333;
          margin-bottom: 10rpx;
          display: -webkit-box;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 2;
          overflow: hidden;
        }
        
        .goods-sku {
          font-size: 24rpx;
          color: #999;
          margin-bottom: 10rpx;
        }
        
        .goods-price {
          display: flex;
          align-items: center;
          
          .price {
            font-size: 28rpx;
            color: #ff4d4f;
            margin-right: 20rpx;
          }
          
          .quantity {
            font-size: 24rpx;
            color: #999;
          }
        }
      }
      
      .goods-total {
        font-size: 28rpx;
        color: #333;
        font-weight: bold;
      }
    }
  }
}

.price-section {
  background-color: #fff;
  padding: 30rpx;
  margin-bottom: 20rpx;
  
  .price-list {
    .price-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 15rpx 0;
      
      .price-label {
        font-size: 28rpx;
        color: #666;
      }
      
      .price-value {
        font-size: 28rpx;
        color: #333;
        
        &.discount {
          color: #ff4d4f;
        }
      }
      
      &.total {
        border-top: 1rpx solid #f0f0f0;
        margin-top: 10rpx;
        padding-top: 20rpx;
        
        .price-label {
          font-size: 32rpx;
          font-weight: bold;
          color: #333;
        }
        
        .price-value {
          font-size: 32rpx;
          font-weight: bold;
          color: #ff4d4f;
        }
      }
    }
  }
}

.address-section {
  background-color: #fff;
  padding: 30rpx;
  margin-bottom: 20rpx;
  
  .address-info {
    .consignee {
      display: flex;
      align-items: center;
      margin-bottom: 10rpx;
      
      .name {
        font-size: 28rpx;
        color: #333;
        margin-right: 20rpx;
      }
      
      .phone {
        font-size: 28rpx;
        color: #666;
      }
    }
    
    .address-detail {
      font-size: 28rpx;
      color: #666;
      line-height: 1.5;
      margin-bottom: 20rpx;
    }
    
    .remark {
      display: flex;
      align-items: flex-start;
      
      .remark-label {
        font-size: 28rpx;
        color: #666;
        margin-right: 10rpx;
      }
      
      .remark-content {
        font-size: 28rpx;
        color: #333;
        flex: 1;
      }
    }
  }
}

.timeline-section {
  background-color: #fff;
  padding: 30rpx;
  margin-bottom: 20rpx;
  
  .timeline {
    .timeline-item {
      display: flex;
      align-items: flex-start;
      padding: 20rpx 0;
      position: relative;
      
      &:not(:last-child)::before {
        content: '';
        position: absolute;
        left: 15rpx;
        top: 60rpx;
        bottom: -20rpx;
        width: 2rpx;
        background-color: #e8e8e8;
      }
      
      .timeline-dot {
        width: 30rpx;
        height: 30rpx;
        border-radius: 50%;
        background-color: #1890ff;
        margin-right: 20rpx;
        margin-top: 5rpx;
      }
      
      .timeline-content {
        flex: 1;
        
        .timeline-title {
          font-size: 28rpx;
          color: #333;
          margin-bottom: 5rpx;
        }
        
        .timeline-time {
          font-size: 24rpx;
          color: #999;
        }
      }
    }
  }
}

.action-section {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background-color: #fff;
  padding: 20rpx 30rpx;
  box-shadow: 0 -2rpx 10rpx rgba(0, 0, 0, 0.1);
  
  .action-buttons {
    display: flex;
    justify-content: flex-end;
    
    .btn-group {
      display: flex;
      gap: 20rpx;
    }
    
    .btn {
      padding: 20rpx 40rpx;
      border-radius: 8rpx;
      font-size: 28rpx;
      text-align: center;
      
      &.btn-default {
        background-color: #f5f5f5;
        color: #666;
        border: 1rpx solid #d9d9d9;
      }
      
      &.btn-primary {
        background-color: #1890ff;
        color: #fff;
      }
    }
  }
}
</style>