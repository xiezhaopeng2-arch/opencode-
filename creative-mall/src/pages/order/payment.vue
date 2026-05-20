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
          <text class="amount-value total">¥{{ displayAmount.toFixed(2) }}</text>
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

        <!-- 储值卡支付 -->
        <view class="method-item" :class="{ active: selectedMethod === 'card' }" @click="selectMethod('card')">
          <view class="method-icon card"></view>
          <view class="method-info">
            <text class="method-name">储值卡支付</text>
            <text class="method-desc" v-if="selectedCard">
              已选：{{ maskCardNo(selectedCard.cardNo) }}（余额 ¥{{ Number(selectedCard.balance).toFixed(2) }}）
            </text>
            <text class="method-desc" v-else>使用储值卡余额支付</text>
          </view>
          <view class="method-radio">
            <view class="radio-inner" v-if="selectedMethod === 'card'"></view>
          </view>
        </view>
      </view>

      <!-- 选择储值卡 -->
      <view class="card-selector" v-if="selectedMethod === 'card'">
        <view class="selector-title">选择要使用的储值卡</view>
        <view class="card-options" v-if="userCards.length > 0">
          <view
            class="card-option"
            v-for="card in userCards"
            :key="card.id"
            :class="{ selected: selectedCardId === card.id }"
            @click="selectCard(card)"
          >
            <view class="card-option-bg">
              <text class="card-option-no">{{ maskCardNo(card.cardNo) }}</text>
              <text class="card-option-balance">¥{{ Number(card.balance).toFixed(2) }}</text>
              <view class="card-option-check" v-if="selectedCardId === card.id">✓</view>
            </view>
          </view>
        </view>
        <view class="no-cards" v-else>
          <text>暂无可用储值卡</text>
          <text class="go-bind" @click="goBindCard">去绑定 ></text>
        </view>

        <!-- 余额不足提示 -->
        <view class="card-insufficient" v-if="selectedCard && cardVerifyResult && cardVerifyResult.needOtherPayment && cardVerifyResult.valid">
          <text class="insufficient-text">
            储值卡余额不足，可抵扣 ¥{{ cardVerifyResult.availableAmount.toFixed(2) }}，
            剩余 ¥{{ cardVerifyResult.otherAmount.toFixed(2) }} 需使用微信支付
          </text>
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
        <text class="total-value">{{ displayAmount.toFixed(2) }}</text>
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
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { payApi } from '@/api/pay';
import { orderApi } from '@/api/order';
import { cardApi } from '@/api/card';

export default {
  name: 'PaymentPage',
  setup() {
    const orderId = ref('');
    const order = ref({
      orderNo: '',
      items: [],
      totalAmount: 0,
      freightAmount: 0,
      discountAmount: 0,
      payAmount: 0,
    });
    const selectedMethod = ref('wechat');
    const countdown = ref(0);
    const isPaying = ref(false);
    const isLoading = ref(true);
    let countdownTimer = null;

    // 卡券支付相关
    const userCards = ref([]);
    const selectedCardId = ref(0);
    const selectedCard = ref(null);
    const cardVerifyResult = ref(null);

    const displayAmount = computed(() => {
      const amt = Number(order.value.payAmount) || 0;
      if (selectedMethod.value === 'card' && cardVerifyResult.value && cardVerifyResult.value.needOtherPayment) {
        return cardVerifyResult.value.otherAmount;
      }
      return amt;
    });
    
    // 获取订单详情
    const fetchOrderDetail = async () => {
      try {
        isLoading.value = true;
        const res = await orderApi.getDetail(orderId.value);
        if (res.code === 0) {
          order.value = res.data;
          await fetchCountdown();
        } else {
          uni.showToast({ title: res.message || '获取订单详情失败', icon: 'none' });
        }
      } catch (error) {
        console.error('获取订单详情失败:', error);
        uni.showToast({ title: '获取订单详情失败', icon: 'none' });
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

    // 获取用户卡券
    const fetchCards = async () => {
      try {
        const data = await cardApi.getList();
        userCards.value = (data.cards || []).filter(c => c.status === 'active');
      } catch (e) {
        console.error('获取卡券列表失败:', e);
      }
    };
    
    // 启动倒计时定时器
    const startCountdownTimer = () => {
      if (countdownTimer) clearInterval(countdownTimer);
      countdownTimer = setInterval(() => {
        if (countdown.value > 0) {
          countdown.value--;
        } else {
          clearInterval(countdownTimer);
          uni.showToast({ title: '支付已超时', icon: 'none' });
          setTimeout(() => {
            uni.redirectTo({ url: '/pages/order/list' });
          }, 1500);
        }
      }, 1000);
    };
    
    // 选择支付方式
    const selectMethod = (method) => {
      selectedMethod.value = method;
      if (method === 'card') {
        fetchCards();
      }
    };

    // 选择卡券
    const selectCard = async (card) => {
      selectedCardId.value = card.id;
      selectedCard.value = card;
      // 验证该卡券是否可用于此订单
      try {
        const res = await payApi.cardVerify(orderId.value, card.id);
        if (res.code === 0) {
          cardVerifyResult.value = res.data;
        }
      } catch (e) {
        cardVerifyResult.value = { valid: false, message: '验证失败' };
      }
    };

    const maskCardNo = (cardNo) => {
      if (cardNo.length > 8) return cardNo.slice(0, 4) + '****' + cardNo.slice(-4);
      return cardNo;
    };

    const goBindCard = () => {
      uni.navigateTo({ url: '/pages/card/bind' });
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

        if (selectedMethod.value === 'card') {
          // 储值卡支付
          await handleCardPay();
        } else {
          // 微信支付（保留原逻辑）
          await handleWechatPay();
        }
      } catch (error) {
        console.error('支付失败:', error);
        uni.showToast({ title: '支付失败', icon: 'none' });
        isPaying.value = false;
      }
    };

    // 储值卡支付
    const handleCardPay = async () => {
      if (!selectedCardId.value) {
        uni.showToast({ title: '请选择储值卡', icon: 'none' });
        isPaying.value = false;
        return;
      }

      try {
        const res = await payApi.cardPay(orderId.value, selectedCardId.value);
        if (res.code === 0) {
          const result = res.data;
          if (result.isFullPayment) {
            // 全额支付成功
            uni.redirectTo({
              url: `/pages/order/pay-result?orderId=${orderId.value}&status=success`,
            });
          } else if (result.remainingAmount > 0) {
            // 部分支付，剩余用微信支付
            uni.showToast({ title: `卡券已抵扣，还需支付 ¥${result.remainingAmount.toFixed(2)}`, icon: 'none', duration: 2000 });
            // 切换到微信支付继续完成
            selectedMethod.value = 'wechat';
            isPaying.value = false;
          }
        } else {
          uni.showToast({ title: res.message || '储值卡支付失败', icon: 'none' });
          isPaying.value = false;
        }
      } catch (error) {
        console.error('储值卡支付失败:', error);
        uni.showToast({ title: error.message || '储值卡支付失败', icon: 'none' });
        isPaying.value = false;
      }
    };

    // 微信支付（模拟支付）
    const handleWechatPay = async () => {
      try {
        await orderApi.payOrder(parseInt(orderId.value));
        uni.showToast({ title: '支付成功', icon: 'success' });
        setTimeout(() => {
          uni.redirectTo({
            url: `/pages/order/pay-result?orderId=${orderId.value}&status=success`,
          });
        }, 1000);
      } catch (error) {
        console.error('支付失败:', error);
        uni.showToast({ title: '支付失败', icon: 'none' });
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
            uni.redirectTo({
              url: `/pages/order/pay-result?orderId=${orderId.value}&status=success`,
            });
          } else if (status === 'FAILED') {
            uni.showToast({ title: '支付失败', icon: 'none' });
            isPaying.value = false;
          } else {
            setTimeout(queryPaymentStatus, 2000);
          }
        }
      } catch (error) {
        console.error('查询支付状态失败:', error);
        isPaying.value = false;
      }
    };
    
    onMounted(() => {
      const pages = getCurrentPages();
      const currentPage = pages[pages.length - 1];
      orderId.value = currentPage.$route.query.orderId;
      
      if (orderId.value) {
        fetchOrderDetail();
        fetchCards();
      } else {
        uni.showToast({ title: '订单ID不存在', icon: 'none' });
        setTimeout(() => uni.navigateBack(), 1500);
      }
    });
    
    onUnmounted(() => {
      if (countdownTimer) clearInterval(countdownTimer);
    });
    
    return {
      order,
      orderId,
      selectedMethod,
      countdown,
      isPaying,
      isLoading,
      userCards,
      selectedCardId,
      selectedCard,
      cardVerifyResult,
      displayAmount,
      selectMethod,
      selectCard,
      maskCardNo,
      goBindCard,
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
      
      &:last-child { margin-bottom: 0; }
      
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
          
          .price-symbol { font-size: 24rpx; color: #e54d42; }
          .price-value { font-size: 32rpx; color: #e54d42; font-weight: bold; }
          .item-quantity { font-size: 24rpx; color: #999; margin-left: 20rpx; }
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
      
      &:last-child { margin-bottom: 0; }
      
      .amount-label { font-size: 28rpx; color: #666; }
      
      .amount-value {
        font-size: 28rpx;
        color: #333;
        
        &.discount { color: #e54d42; }
        &.total { font-size: 36rpx; font-weight: bold; color: #e54d42; }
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
      
      &.active { border-color: #e54d42; background-color: #fff5f5; }
      &:last-child { margin-bottom: 0; }
      
      .method-icon {
        width: 60rpx;
        height: 60rpx;
        border-radius: 8rpx;
        margin-right: 20rpx;
        
        &.wechat { background: linear-gradient(135deg, #07c160, #06ad56); }
        &.card { background: linear-gradient(135deg, #667eea, #764ba2); }
      }
      
      .method-info {
        flex: 1;
        
        .method-name { font-size: 28rpx; color: #333; font-weight: bold; }
        .method-desc { font-size: 24rpx; color: #999; margin-top: 5rpx; }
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

.card-selector {
  margin-top: 20rpx;

  .selector-title { font-size: 26rpx; color: #666; margin-bottom: 16rpx; }

  .card-options {
    display: flex;
    gap: 16rpx;
    flex-wrap: wrap;

    .card-option {
      width: calc(50% - 8rpx);

      .card-option-bg {
        background: linear-gradient(135deg, #667eea, #764ba2);
        border-radius: 12rpx;
        padding: 24rpx 20rpx;
        color: #fff;
        position: relative;
        border: 3rpx solid transparent;

        &.selected { border-color: #fff; }

        .card-option-no {
          font-size: 24rpx;
          opacity: 0.9;
          display: block;
          margin-bottom: 10rpx;
        }

        .card-option-balance {
          font-size: 36rpx;
          font-weight: bold;
        }

        .card-option-check {
          position: absolute;
          top: 10rpx;
          right: 14rpx;
          width: 36rpx;
          height: 36rpx;
          background: rgba(255,255,255,0.3);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 22rpx;
        }
      }

      &.selected .card-option-bg {
        border-color: #fff;
        box-shadow: 0 0 12rpx rgba(102,126,234,0.5);
      }
    }
  }

  .no-cards {
    padding: 30rpx;
    text-align: center;
    font-size: 26rpx;
    color: #999;

    .go-bind { color: #e54d42; margin-left: 10rpx; }
  }

  .card-insufficient {
    margin-top: 16rpx;
    padding: 16rpx 20rpx;
    background: #fff3e0;
    border-radius: 8rpx;

    .insufficient-text { font-size: 24rpx; color: #e65100; }
  }
}

.payment-countdown {
  background-color: #fff;
  margin: 20rpx;
  border-radius: 16rpx;
  padding: 30rpx;
  text-align: center;
  
  .countdown-text { font-size: 28rpx; color: #666; }
  .countdown-time { font-size: 36rpx; color: #e54d42; font-weight: bold; margin-left: 10rpx; }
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
    .total-label { font-size: 28rpx; color: #666; }
    .total-symbol { font-size: 28rpx; color: #e54d42; }
    .total-value { font-size: 40rpx; color: #e54d42; font-weight: bold; }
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
    
    .loading-text { font-size: 28rpx; color: #666; }
  }
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
</style>
