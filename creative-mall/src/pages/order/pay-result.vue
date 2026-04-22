<template>
  <view class="pay-result-page">
    <!-- 支付成功 -->
    <view class="result-content" v-if="status === 'success'">
      <view class="result-icon success">
        <view class="icon-circle">
          <view class="icon-check"></view>
        </view>
      </view>
      <text class="result-title">支付成功</text>
      <text class="result-desc">您的订单已支付成功，我们将尽快为您发货</text>
      
      <view class="order-info">
        <view class="info-row">
          <text class="info-label">订单号</text>
          <text class="info-value">{{ order.orderNo }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">支付金额</text>
          <text class="info-value amount">¥{{ order.finalAmount.toFixed(2) }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">支付方式</text>
          <text class="info-value">微信支付</text>
        </view>
        <view class="info-row">
          <text class="info-label">支付时间</text>
          <text class="info-value">{{ formatTime(order.payTime) }}</text>
        </view>
      </view>
      
      <view class="result-actions">
        <button class="action-btn primary" @click="viewOrder">查看订单</button>
        <button class="action-btn secondary" @click="continueShopping">继续购物</button>
      </view>
    </view>
    
    <!-- 支付失败 -->
    <view class="result-content" v-else-if="status === 'failed'">
      <view class="result-icon failed">
        <view class="icon-circle">
          <view class="icon-cross"></view>
        </view>
      </view>
      <text class="result-title">支付失败</text>
      <text class="result-desc">支付过程中出现问题，请重试或选择其他支付方式</text>
      
      <view class="order-info">
        <view class="info-row">
          <text class="info-label">订单号</text>
          <text class="info-value">{{ order.orderNo }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">订单金额</text>
          <text class="info-value amount">¥{{ order.finalAmount.toFixed(2) }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">失败原因</text>
          <text class="info-value error">{{ failReason }}</text>
        </view>
      </view>
      
      <view class="result-actions">
        <button class="action-btn primary" @click="retryPay">重新支付</button>
        <button class="action-btn secondary" @click="viewOrder">查看订单</button>
      </view>
    </view>
    
    <!-- 支付超时 -->
    <view class="result-content" v-else-if="status === 'timeout'">
      <view class="result-icon timeout">
        <view class="icon-circle">
          <view class="icon-timeout"></view>
        </view>
      </view>
      <text class="result-title">支付超时</text>
      <text class="result-desc">订单支付已超时，订单已自动取消</text>
      
      <view class="order-info">
        <view class="info-row">
          <text class="info-label">订单号</text>
          <text class="info-value">{{ order.orderNo }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">订单金额</text>
          <text class="info-value amount">¥{{ order.finalAmount.toFixed(2) }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">超时时间</text>
          <text class="info-value">30分钟</text>
        </view>
      </view>
      
      <view class="result-actions">
        <button class="action-btn primary" @click="recreateOrder">重新下单</button>
        <button class="action-btn secondary" @click="continueShopping">继续购物</button>
      </view>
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
import { ref, onMounted } from 'vue';
import { orderApi } from '@/api/order';

export default {
  name: 'PayResultPage',
  setup() {
    const orderId = ref('');
    const status = ref('success'); // success, failed, timeout
    const failReason = ref('');
    const order = ref({
      orderNo: '',
      finalAmount: 0,
      payTime: null,
    });
    const isLoading = ref(true);
    
    // 获取订单详情
    const fetchOrderDetail = async () => {
      try {
        isLoading.value = true;
        const res = await orderApi.getDetail(orderId.value);
        if (res.code === 0) {
          order.value = res.data;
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
    
    // 格式化时间
    const formatTime = (time) => {
      if (!time) return '';
      const date = new Date(time);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const hour = String(date.getHours()).padStart(2, '0');
      const minute = String(date.getMinutes()).padStart(2, '0');
      const second = String(date.getSeconds()).padStart(2, '0');
      
      return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
    };
    
    // 查看订单
    const viewOrder = () => {
      uni.redirectTo({
        url: `/pages/order/detail?id=${orderId.value}`,
      });
    };
    
    // 继续购物
    const continueShopping = () => {
      uni.switchTab({
        url: '/pages/index/index',
      });
    };
    
    // 重新支付
    const retryPay = () => {
      uni.redirectTo({
        url: `/pages/order/payment?orderId=${orderId.value}`,
      });
    };
    
    // 重新下单
    const recreateOrder = () => {
      uni.redirectTo({
        url: '/pages/order/confirm',
      });
    };
    
    onMounted(() => {
      // 获取参数
      const pages = getCurrentPages();
      const currentPage = pages[pages.length - 1];
      const query = currentPage.$route.query;
      
      orderId.value = query.orderId;
      status.value = query.status || 'success';
      failReason.value = query.reason || '网络异常或支付取消';
      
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
    
    return {
      status,
      failReason,
      order,
      isLoading,
      formatTime,
      viewOrder,
      continueShopping,
      retryPay,
      recreateOrder,
    };
  },
};
</script>

<style lang="scss">
.pay-result-page {
  min-height: 100vh;
  background-color: #f5f5f5;
  padding: 40rpx;
}

.result-content {
  background-color: #fff;
  border-radius: 16rpx;
  padding: 60rpx 40rpx;
  text-align: center;
  
  .result-icon {
    margin-bottom: 40rpx;
    
    .icon-circle {
      width: 160rpx;
      height: 160rpx;
      border-radius: 50%;
      margin: 0 auto;
      display: flex;
      align-items: center;
      justify-content: center;
      
      &.success {
        background: linear-gradient(135deg, #07c160, #06ad56);
      }
      
      &.failed {
        background: linear-gradient(135deg, #e54d42, #d64137);
      }
      
      &.timeout {
        background: linear-gradient(135deg, #f37b1d, #e66c00);
      }
    }
    
    .icon-check {
      width: 40rpx;
      height: 80rpx;
      border: 8rpx solid #fff;
      border-top: none;
      border-left: none;
      transform: rotate(45deg) translateY(-10rpx);
    }
    
    .icon-cross {
      width: 60rpx;
      height: 60rpx;
      position: relative;
      
      &::before,
      &::after {
        content: '';
        position: absolute;
        width: 60rpx;
        height: 8rpx;
        background-color: #fff;
        border-radius: 4rpx;
        top: 50%;
        left: 0;
      }
      
      &::before {
        transform: translateY(-50%) rotate(45deg);
      }
      
      &::after {
        transform: translateY(-50%) rotate(-45deg);
      }
    }
    
    .icon-timeout {
      width: 60rpx;
      height: 60rpx;
      border: 8rpx solid #fff;
      border-radius: 50%;
      position: relative;
      
      &::before {
        content: '';
        position: absolute;
        width: 4rpx;
        height: 20rpx;
        background-color: #fff;
        top: 10rpx;
        left: 50%;
        transform: translateX(-50%);
      }
      
      &::after {
        content: '';
        position: absolute;
        width: 20rpx;
        height: 4rpx;
        background-color: #fff;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
      }
    }
  }
  
  .result-title {
    font-size: 40rpx;
    font-weight: bold;
    color: #333;
    display: block;
    margin-bottom: 20rpx;
  }
  
  .result-desc {
    font-size: 28rpx;
    color: #666;
    display: block;
    margin-bottom: 60rpx;
    line-height: 1.5;
  }
  
  .order-info {
    background-color: #f8f8f8;
    border-radius: 12rpx;
    padding: 30rpx;
    margin-bottom: 60rpx;
    
    .info-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20rpx;
      
      &:last-child {
        margin-bottom: 0;
      }
      
      .info-label {
        font-size: 28rpx;
        color: #666;
      }
      
      .info-value {
        font-size: 28rpx;
        color: #333;
        
        &.amount {
          color: #e54d42;
          font-weight: bold;
        }
        
        &.error {
          color: #e54d42;
        }
      }
    }
  }
  
  .result-actions {
    display: flex;
    flex-direction: column;
    gap: 20rpx;
    
    .action-btn {
      height: 88rpx;
      border-radius: 44rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 32rpx;
      font-weight: bold;
      
      &.primary {
        background: linear-gradient(135deg, #e54d42, #d64137);
        color: #fff;
      }
      
      &.secondary {
        background-color: #fff;
        color: #e54d42;
        border: 2rpx solid #e54d42;
      }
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