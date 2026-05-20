<template>
  <view class="order-list-page">
    <!-- 状态标签 -->
    <view class="status-tabs">
      <view 
        class="tab-item" 
        :class="{ active: currentStatus === '' }"
        @click="onTabChange('')"
      >
        <text>全部</text>
      </view>
      <view 
        class="tab-item" 
        :class="{ active: currentStatus === '1' }"
        @click="onTabChange('1')"
      >
        <text>待付款</text>
      </view>
      <view 
        class="tab-item" 
        :class="{ active: currentStatus === '2' }"
        @click="onTabChange('2')"
      >
        <text>待发货</text>
      </view>
      <view 
        class="tab-item" 
        :class="{ active: currentStatus === '3' }"
        @click="onTabChange('3')"
      >
        <text>待收货</text>
      </view>
      <view 
        class="tab-item" 
        :class="{ active: currentStatus === '4' }"
        @click="onTabChange('4')"
      >
        <text>已完成</text>
      </view>
    </view>
    
    <!-- 订单列表 -->
    <scroll-view class="order-list" scroll-y @scrolltolower="onLoadMore">
      <view class="order-item" v-for="order in orders" :key="order.id" @click="onOrderDetail(order.id)">
        <view class="order-header">
          <text class="order-no">订单号: {{ order.orderNo }}</text>
          <text class="order-status" :class="`status-${order.status}`">{{ order.statusText }}</text>
        </view>
        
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
          </view>
        </view>
        
        <view class="order-footer">
          <view class="total-info" @click="togglePriceDetail(order)">
            <text class="total-label">合计:</text>
            <text class="total-amount">¥{{ order.payAmount }}</text>
            <text class="expand-icon" :class="{ expanded: order.priceExpanded }">▼</text>
          </view>
          <view class="action-btns">
            <view class="btn btn-default" v-if="order.status === 1" @click.stop="onCancel(order.id)">取消</view>
            <view class="btn btn-primary" v-if="order.status === 1" @click.stop="onPay(order.id)">支付</view>
            <view class="btn btn-default" v-if="order.status === 3" @click.stop="onConfirm(order.id)">确认收货</view>
          </view>
        </view>
        
        <!-- 金额详情 -->
        <view class="price-detail" v-if="order.priceExpanded">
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
      
      <!-- 空状态 -->
      <view class="empty-state" v-if="!loading && orders.length === 0">
        <image src="/static/empty-order.png" mode="aspectFit" />
        <text>暂无订单</text>
      </view>
      
      <!-- 加载状态 -->
      <view class="loading-more" v-if="loading">
        <text>加载中...</text>
      </view>
      
      <!-- 没有更多 -->
      <view class="no-more" v-if="!loading && !hasMore && orders.length > 0">
        <text>没有更多了</text>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { getOrders, cancelOrder, confirmOrder } from '@/api/order'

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
  items: OrderItem[]
  itemCount: number
  createdAt: string
  expireTime?: string | null
  priceExpanded?: boolean
}

const orders = ref<Order[]>([])
const currentStatus = ref('')
const loading = ref(false)
const page = ref(1)
const pageSize = ref(10)
const hasMore = ref(true)

// 加载订单
const loadOrders = async (reset = false) => {
  if (loading.value) return
  if (!reset && !hasMore.value) return
  
  loading.value = true
  try {
    const res = await getOrders({
      status: currentStatus.value ? parseInt(currentStatus.value) : undefined,
      page: reset ? 1 : page.value,
      pageSize: pageSize.value
    })
    
    // 处理图片URL，拼接基础URL（使用与 request.ts 一致的默认值）
    const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
    if (res.list && res.list.length > 0) {
      res.list = res.list.map(order => ({
        ...order,
        items: order.items.map(item => ({
          ...item,
          image: item.image && !item.image.startsWith('http')
            ? `${baseUrl.replace(/\/$/, '')}/${item.image.replace(/^\//, '')}`
            : item.image
        }))
      }))
    }
    
    if (reset) {
      orders.value = res.list
      page.value = 1
    } else {
      orders.value.push(...res.list)
    }
    
    hasMore.value = res.list.length >= pageSize.value
    if (!reset) page.value++
  } catch (e: any) {
    uni.showToast({ title: e.message || '加载失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

// 切换价格详情展开/收起
const togglePriceDetail = (order: Order) => {
  order.priceExpanded = !order.priceExpanded
}

// 切换标签
const onTabChange = (status: string) => {
  if (currentStatus.value === status) return
  currentStatus.value = status
  loadOrders(true)
}

// 加载更多
const onLoadMore = () => {
  if (!loading.value && hasMore.value) {
    loadOrders()
  }
}

// 订单详情
const onOrderDetail = (id: number) => {
  uni.navigateTo({ url: `/pages/order/detail?id=${id}` })
}

// 取消订单
const onCancel = async (id: number) => {
  uni.showModal({
    title: '提示',
    content: '确定要取消该订单吗？',
    success: async (res) => {
      if (res.confirm) {
        try {
          await cancelOrder(id)
          uni.showToast({ title: '取消成功', icon: 'success' })
          loadOrders(true)
        } catch (e: any) {
          uni.showToast({ title: e.message || '取消失败', icon: 'none' })
        }
      }
    }
  })
}

// 支付
const onPay = (id: number) => {
  uni.navigateTo({ url: `/pages/order/payment?orderId=${id}` })
}

// 确认收货
const onConfirm = async (id: number) => {
  uni.showModal({
    title: '提示',
    content: '确定已收到货物吗？',
    success: async (res) => {
      if (res.confirm) {
        try {
          await confirmOrder(id)
          uni.showToast({ title: '确认收货成功', icon: 'success' })
          loadOrders(true)
        } catch (e: any) {
          uni.showToast({ title: e.message || '确认收货失败', icon: 'none' })
        }
      }
    }
  })
}

onMounted(() => {
  // 获取页面参数
  const pages = getCurrentPages()
  const current = pages[pages.length - 1]
  const status = (current as any).options?.status
  
  if (status) {
    currentStatus.value = status
  }
  
  loadOrders(true)
})

onShow(() => {
  // 页面显示时刷新订单列表（从支付页返回时）
  if (orders.value.length > 0) {
    loadOrders(true)
  }
})
</script>

<style lang="scss" scoped>
@import '@/styles/design-tokens.scss';

.order-list-page {
  min-height: 100vh;
  background: $color-bg-page;
}

.status-tabs {
  display: flex;
  background: #fff;
  padding: $spacing-sm 0;
  position: sticky;
  top: 0;
  z-index: 10;
  
  .tab-item {
    flex: 1;
    text-align: center;
    padding: $spacing-sm 0;
    position: relative;
    
    text {
      font-size: $font-size-base;
      color: $color-text-secondary;
    }
    
    &.active {
      text {
        color: $color-primary;
        font-weight: bold;
      }
      
      &::after {
        content: '';
        position: absolute;
        bottom: 0;
        left: 50%;
        transform: translateX(-50%);
        width: 60rpx;
        height: 4rpx;
        background: $color-primary;
        border-radius: 2rpx;
      }
    }
  }
}

.order-list {
  height: calc(100vh - 100rpx);
  padding: $spacing-sm;
}

.order-item {
  background: #fff;
  border-radius: $radius-md;
  margin-bottom: $spacing-sm;
  overflow: hidden;
  
  .order-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: $spacing-base;
    border-bottom: 1rpx solid $color-border-light;
    
    .order-no {
      font-size: $font-size-sm;
      color: $color-text-secondary;
    }
    
    .order-status {
      font-size: $font-size-sm;
      &.status-1 { color: $color-warning; }
      &.status-2 { color: $color-primary; }
      &.status-3 { color: $color-success; }
      &.status-4 { color: $color-text-secondary; }
    }
  }
  
  .goods-list {
    padding: $spacing-base;
    
    .goods-item {
      display: flex;
      margin-bottom: $spacing-sm;
      
      &:last-child { margin-bottom: 0; }
      
      .goods-image {
        width: 160rpx;
        height: 160rpx;
        border-radius: $radius-sm;
        background: $color-bg-page;
        
        &.no-image {
          background: linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%);
        }
      }
      
      .goods-info {
        flex: 1;
        margin-left: $spacing-base;
        display: flex;
        flex-direction: column;
        
        .goods-name {
          font-size: $font-size-base;
          color: $color-text-primary;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        
        .goods-sku {
          font-size: $font-size-sm;
          color: $color-text-secondary;
          margin-top: $spacing-xs;
        }
        
        .goods-price {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-top: auto;
          
          .price {
            font-size: $font-size-base;
            color: $color-price;
            font-weight: bold;
          }
          
          .quantity {
            font-size: $font-size-sm;
            color: $color-text-secondary;
          }
        }
      }
    }
  }
  
  .order-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: $spacing-base;
    border-top: 1rpx solid $color-border-light;
    
    .total-info {
      display: flex;
      align-items: center;
      
      .total-label {
        font-size: $font-size-sm;
        color: $color-text-secondary;
      }
      
      .total-amount {
        font-size: $font-size-lg;
        color: $color-price;
        font-weight: bold;
        margin-left: $spacing-xs;
      }
      
      .expand-icon {
        font-size: 20rpx;
        color: $color-text-secondary;
        margin-left: $spacing-xs;
        transition: transform 0.2s;
        
        &.expanded {
          transform: rotate(180deg);
        }
      }
    }
    
    .action-btns {
      display: flex;
      gap: $spacing-sm;
      
      .btn {
        padding: $spacing-xs $spacing-base;
        border-radius: $radius-round;
        font-size: $font-size-sm;
        
        &.btn-default {
          border: 1rpx solid $color-border-light;
          color: $color-text-primary;
        }
        
        &.btn-primary {
          background: $color-primary;
          color: #fff;
        }
      }
    }
  }
}

.price-detail {
  padding: $spacing-base;
  padding-top: 0;
  border-top: 1rpx dashed $color-border-light;
  
  .price-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10rpx 0;
    
    .price-label {
      font-size: 24rpx;
      color: $color-text-secondary;
    }
    
    .price-value {
      font-size: 24rpx;
      color: $color-text-primary;
      
      &.discount {
        color: $color-price;
      }
    }
    
    &.total {
      border-top: 1rpx solid $color-border-light;
      margin-top: 10rpx;
      padding-top: 15rpx;
      
      .price-label {
        font-size: 28rpx;
        font-weight: bold;
        color: $color-text-primary;
      }
      
      .price-value {
        font-size: 28rpx;
        font-weight: bold;
        color: $color-price;
      }
    }
  }
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 200rpx;
  
  image {
    width: 300rpx;
    height: 300rpx;
    margin-bottom: $spacing-base;
  }
  
  text {
    font-size: $font-size-base;
    color: $color-text-secondary;
  }
}

.loading-more,
.no-more {
  text-align: center;
  padding: $spacing-base;
  
  text {
    font-size: $font-size-sm;
    color: $color-text-secondary;
  }
}
</style>