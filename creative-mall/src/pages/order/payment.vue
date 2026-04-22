<template>
  <view class="payment-page">
    <!-- 订单信息 -->
    <view class="order-info">
      <view class="order-header">
        <text class="order-title">订单信息</text>
        <text class="order-no">订单号：{{ order.orderNo }}</text>
      </view>
      
      <view class="order-items">
        <view class="order-item" v-for="item in order.items" :key="item.id">
          <image class="item-image" :src="item.image" mode="aspectFill"></image>
          <view class="item-info">
            <text class="item-name">{{ item.productName }}</text>
            <text class="item-sku" v-if="item.skuName">{{ item.skuName }}</text>
            <view class="item-price">
              <text class="price-symbol">¥</text>
              <text class="price-value">{{ item.price.toFixed(2) }}</text>
              <text class="item-quantity">x{{ item.quantity }}</text>
            </view>
          </view>
        </view>
      </view>
      
      <view class="order-amount">
        <view class="amount-row">
          <text class="amount-label">商品总价</text>
          <text class="amount-value">¥{{ order.totalAmount.toFixed(2) }}</text>
        </view>
        <view class="amount-row" v-if="order.freightAmount > 0">
          <text class="amount-label">运费</text>
          <text class="amount-value">¥{{ order.freightAmount.toFixed(2) }}</text>
        </view>
        <view class="amount-row" v-if="order.discountAmount > 0">
          <text class="amount-label">优惠</text>
          <text class="amount-value discount">-¥{{ order.discountAmount.toFixed(2) }}</text>
        </view>
        <view class="amount-row total">
          <text class="amount-label">实付金额</text>
          <text class="amount-value total">¥{{ order.finalAmount.toFixed(2) }}</text>
        </view>
      </view>
    </view>
    
    <!-- 支付方式 -->
    <view class="payment-method">
      <view class="method-header">
        <text class="method-title">支付方式</text>
      </view>
      
      <view class="method-list">
        <view class="method-item" :class="{ active: selectedMethod === 'wechat' }" @click="selectMethod('wechat')">
          <view class="method-icon wechat"></view>
          <view class="method-info">
            <text class="method-name">微信支付</text>
            <text class="method-desc">安全快捷的支付方式</text>
          </view>
          <view class="method-radio">
            <view class="radio-inner" v-if="selectedMethod === 'wechat'"></view>
          </view>
        </view>
      </view>
    </view>
    
    <!-- 支付倒计时 -->
    <view class="payment-countdown" v-if="countdown > 0">
      <text class="countdown-text">支付剩余时间：</text>
      <text class="countdown-time">{{ formatCountdown(countdown) }}</text>
    </view>
    
    <!-- 支付按钮 -->
    <view class="payment-footer">
      <view class="payment-total">
        <text class="total-label">合计：</text>
        <text class="total-symbol">¥</text>
        <text class="total-value">{{ order.finalAmount.toFixed(2) }}</text>
      </view>
      <button class="payment-btn" :disabled="isPaying" @click="handlePay">
        <text v-if="isPaying">支付中...</text>
        <text v-else>立即支付</text>
      </button>
    </view>
    
    <!-- 加载状态 -->
    <view class="loading-mask" v-if="isLoading">
      <view class="loading-content">
        <view class="loading-icon"></view>
        <text class="loading-text">加载中...</text>
      </view>
    </view>
  </view>
</template>

<script>
import { ref, onMounted, onUnmounted } from 'vue';
import { useStore } from 'vuex';
import { payApi } from '@/api/pay';
import { orderApi } from '@/api/order';

export default {
  name: 'PaymentPage',
  setup() {
    const store = useStore();
    const orderId = ref('');
    const order = ref({
      orderNo: '',
      items: [],
      totalAmount: 0,
      freightAmount: 0,
      discountAmount: 0,
      finalAmount: 0,
    });
    const selectedMethod = ref('wechat');
    const countdown = ref(0);
    const isPaying = ref(false);
    const isLoading = ref(true);
    let countdownTimer = null;
    
    // 获取订单详情
    const fetchOrderDetail = async () => {
      try {
        isLoading.value = true;
        const res = await orderApi.getDetail(orderId.value);
        if (res.code === 0) {
          order.value = res.data;
          // 获取支付倒计时
          await fetchCountdown();
        } else {
          uni.showToast({
            title: res.message || '获取订单详情失败',
            icon: 'none',
          });
        }
      } catch (error) {
        console.error('获取订单详情失败:', error);
        uni.showToast({
          title: '获取订单详情失败',
          icon: 'none',
        });
      } finally {
        isLoading.value = false;
      }
    };
    
    // 获取支付倒计时
    const fetchCountdown = async () => {
      try {
        const res = await payApi.getCountdown(orderId.value);
        if (res.code === 0) {
          countdown.value = res.data.countdown;
          startCountdownTimer();
        }
      } catch (error) {
        console.error('获取支付倒计时失败:', error);
      }
    };
    
    // 启动倒计时定时器
    const startCountdownTimer = () => {
      if (countdownTimer) {
        clearInterval(countdownTimer);
      }
      
      countdownTimer = setInterval(() => {
        if (countdown.value > 0) {
          countdown.value--;
        } else {
          clearInterval(countdownTimer);
          // 支付超时，跳转到订单列表
          uni.showToast({
            title: '支付已超时',
            icon: 'none',
          });
          setTimeout(() => {
            uni.redirectTo({
              url: '/pages/order/list',
            });
          }, 1500);
        }
      }, 1000);
    };
    
    // 选择支付方式
    const selectMethod = (method) => {
      selectedMethod.value = method;
    };
    
    // 格式化倒计时
    const formatCountdown = (seconds) => {
      const minutes = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };
    
    // 处理支付
    const handlePay = async () => {
      if (isPaying.value) return;
      
      try {
        isPaying.value = true;
        
        // 创建支付订单
        const res = await payApi.create(orderId.value);
        if (res.code === 0) {
          // 调用微信支付
          const payParams = res.data;
          
          uni.requestPayment({
            provider: 'wxpay',
            orderInfo: payParams,
            success: (payRes) => {
              console.log('支付成功:', payRes);
              // 查询支付状态
              queryPaymentStatus();
            },
            fail: (payErr) => {
              console.error('支付失败:', payErr);
              if (payErr.errMsg !== 'requestPayment:fail cancel') {
                uni.showToast({
                  title: '支付失败',
                  icon: 'none',
                });
              }
              isPaying.value = false;
            },
          });
        } else {
          uni.showToast({
            title: res.message || '创建支付订单失败',
            icon: 'none',
          });
          isPaying.value = false;
        }
      } catch (error) {
        console.error('支付失败:', error);
        uni.showToast({
          title: '支付失败',
          icon: 'none',
        });
        isPaying.value = false;
      }
    };
    
    // 查询支付状态
    const queryPaymentStatus = async () => {
      try {
        const res = await payApi.query(orderId.value);
        if (res.code === 0) {
          const status = res.data.paymentStatus;
          
          if (status === 'SUCCESS') {
            // 支付成功，跳转到支付结果页面
            uni.redirectTo({
              url: `/pages/order/pay-result?orderId=${orderId.value}&status=success`,
            });
          } else if (status === 'FAILED') {
            // 支付失败
            uni.showToast({
              title: '支付失败',
              icon: 'none',
            });
            isPaying.value = false;
          } else {
            // 支付中，继续查询
            setTimeout(queryPaymentStatus, 2000);
          }
        }
      } catch (error) {
        console.error('查询支付状态失败:', error);
        isPaying.value = false;
      }
    };
    
    onMounted(() => {
      // 获取订单ID
      const pages = getCurrentPages();
      const currentPage = pages[pages.length - 1];
      orderId.value = currentPage.$route.query.orderId;
      
      if (orderId.value) {
        fetchOrderDetail();
      } else {
        uni.showToast({
          title: '订单ID不存在',
          icon: 'none',
        });
        setTimeout(() => {
          uni.navigateBack();
        }, 1500);
      }
    });
    
    onUnmounted(() => {
      if (countdownTimer) {
        clearInterval(countdownTimer);
      }
    });
    
    return {
      order,
      selectedMethod,
      countdown,
      isPaying,
      isLoading,
      selectMethod,
      formatCountdown,
      handlePay,
    };
  },
};
</script>

<style lang="scss">
.payment-page {
  min-height: 100vh;
  background-color: #f5f5f5;
  padding-bottom: 200rpx;
}

.order-info {
  background-color: #fff;
  margin: 20rpx;
  border-radius: 16rpx;
  padding: 30rpx;
  
  .order-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 30rpx;
    
    .order-title {
      font-size: 32rpx;
      font-weight: bold;
      color: #333;
    }
    
    .order-no {
      font-size: 24rpx;
      color: #999;
    }
  }
  
  .order-items {
    margin-bottom: 30rpx;
    
    .order-item {
      display: flex;
      margin-bottom: 20rpx;
      
      &:last-child {
        margin-bottom: 0;
      }
      
      .item-image {
        width: 120rpx;
        height: 120rpx;
        border-radius: 8rpx;
        margin-right: 20rpx;
      }
      
      .item-info {
        flex: 1;
        
        .item-name {
          font-size: 28rpx;
          color: #333;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        
        .item-sku {
          font-size: 24rpx;
          color: #999;
          margin-top: 8rpx;
        }
        
        .item-price {
          margin-top: 10rpx;
          
          .price-symbol {
            font-size: 24rpx;
            color: #e54d42;
          }
          
          .price-value {
            font-size: 32rpx;
            color: #e54d42;
            font-weight: bold;
          }
          
          .item-quantity {
            font-size: 24rpx;
            color: #999;
            margin-left: 20rpx;
          }
        }
      }
    }
  }
  
  .order-amount {
    border-top: 1rpx solid #eee;
    padding-top: 20rpx;
    
    .amount-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 15rpx;
      
      &:last-child {
        margin-bottom: 0;
      }
      
      .amount-label {
        font-size: 28rpx;
        color: #666;
      }
      
      .amount-value {
        font-size: 28rpx;
        color: #333;
        
        &.discount {
          color: #e54d42;
        }
        
        &.total {
          font-size: 36rpx;
          font-weight: bold;
          color: #e54d42;
        }
      }
      
      &.total {
        border-top: 1rpx solid #eee;
        padding-top: 15rpx;
        margin-top: 15rpx;
      }
    }
  }
}

.payment-method {
  background-color: #fff;
  margin: 20rpx;
  border-radius: 16rpx;
  padding: 30rpx;
  
  .method-header {
    margin-bottom: 30rpx;
    
    .method-title {
      font-size: 32rpx;
      font-weight: bold;
      color: #333;
    }
  }
  
  .method-list {
    .method-item {
      display: flex;
      align-items: center;
      padding: 20rpx;
      border: 2rpx solid #eee;
      border-radius: 12rpx;
      margin-bottom: 20rpx;
      
      &.active {
        border-color: #e54d42;
        background-color: #fff5f5;
      }
      
      &:last-child {
        margin-bottom: 0;
      }
      
      .method-icon {
        width: 60rpx;
        height: 60rpx;
        border-radius: 8rpx;
        margin-right: 20rpx;
        
        &.wechat {
          background: linear-gradient(135deg, #07c160, #06ad56);
        }
      }
      
      .method-info {
        flex: 1;
        
        .method-name {
          font-size: 28rpx;
          color: #333;
          font-weight: bold;
        }
        
        .method-desc {
          font-size: 24rpx;
          color: #999;
          margin-top: 5rpx;
        }
      }
      
      .method-radio {
        width: 40rpx;
        height: 40rpx;
        border: 2rpx solid #ddd;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        
        .radio-inner {
          width: 20rpx;
          height: 20rpx;
          background-color: #e54d42;
          border-radius: 50%;
        }
      }
    }
  }
}

.payment-countdown {
  background-color: #fff;
  margin: 20rpx;
  border-radius: 16rpx;
  padding: 30rpx;
  text-align: center;
  
  .countdown-text {
    font-size: 28rpx;
    color: #666;
  }
  
  .countdown-time {
    font-size: 36rpx;
    color: #e54d42;
    font-weight: bold;
    margin-left: 10rpx;
  }
}

.payment-footer {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background-color: #fff;
  padding: 20rpx 30rpx;
  padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
  box-shadow: 0 -2rpx 10rpx rgba(0, 0, 0, 0.05);
  display: flex;
  align-items: center;
  justify-content: space-between;
  
  .payment-total {
    .total-label {
      font-size: 28rpx;
      color: #666;
    }
    
    .total-symbol {
      font-size: 28rpx;
      color: #e54d42;
    }
    
    .total-value {
      font-size: 40rpx;
      color: #e54d42;
      font-weight: bold;
    }
  }
  
  .payment-btn {
    width: 300rpx;
    height: 88rpx;
    background: linear-gradient(135deg, #e54d42, #d64137);
    border-radius: 44rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #fff;
    font-size: 32rpx;
    font-weight: bold;
    
    &[disabled] {
      background: linear-gradient(135deg, #ccc, #bbb);
    }
  }
}

.loading-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(255, 255, 255, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  
  .loading-content {
    text-align: center;
    
    .loading-icon {
      width: 80rpx;
      height: 80rpx;
      border: 4rpx solid #f3f3f3;
      border-top: 4rpx solid #e54d42;
      border-radius: 50%;
      animation: spin 1s linear infinite;
      margin: 0 auto 20rpx;
    }
    
    .loading-text {
      font-size: 28rpx;
      color: #666;
    }
  }
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
</style>