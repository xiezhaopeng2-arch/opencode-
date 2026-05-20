<template>
  <view class="card-bind-page">
    <!-- 绑定方式选择 -->
    <view class="bind-section">
      <view class="section-title">绑定储值卡</view>
      <view class="section-desc">输入卡号和密码，将储值卡绑定到您的账户</view>

      <view class="form-group">
        <view class="form-label">卡号</view>
        <input
          class="form-input"
          v-model="cardNo"
          placeholder="请输入卡号"
          :maxlength="32"
          placeholder-style="color:#ccc"
        />
      </view>

      <view class="form-group">
        <view class="form-label">卡密（选填）</view>
        <input
          class="form-input"
          v-model="pin"
          placeholder="请输入卡密"
          password
          :maxlength="20"
          placeholder-style="color:#ccc"
        />
      </view>

      <button
        class="submit-btn"
        :disabled="submitting || !cardNo"
        @click="handleBind"
      >
        <text v-if="submitting">绑定中...</text>
        <text v-else>立即绑定</text>
      </button>
    </view>

    <!-- 绑定说明 -->
    <view class="tips-section">
      <view class="tips-title">绑定说明</view>
      <view class="tips-list">
        <view class="tips-item">1. 请输入实体储值卡上的卡号进行绑定</view>
        <view class="tips-item">2. 部分卡券需要输入卡密验证，请查看卡券背面</view>
        <view class="tips-item">3. 绑定后可在支付时使用储值卡余额</view>
        <view class="tips-item">4. 一张卡券只能绑定一个账户</view>
        <view class="tips-item">5. 如有问题请联系客服</view>
      </view>
    </view>
  </view>
</template>

<script lang="ts">
import { ref } from 'vue';
import { cardApi } from '@/api/card';

export default {
  name: 'CardBind',
  setup() {
    const cardNo = ref('');
    const pin = ref('');
    const submitting = ref(false);

    const handleBind = async () => {
      if (!cardNo.value.trim()) {
        uni.showToast({ title: '请输入卡号', icon: 'none' });
        return;
      }

      try {
        submitting.value = true;
        const result = await cardApi.bind(cardNo.value.trim(), pin.value || undefined);
        uni.showToast({ title: '绑定成功', icon: 'success' });
        setTimeout(() => {
          uni.navigateBack();
        }, 1200);
      } catch (e: any) {
        uni.showToast({
          title: e.message || '绑定失败，请检查卡号密码是否正确',
          icon: 'none',
          duration: 2500,
        });
      } finally {
        submitting.value = false;
      }
    };

    return {
      cardNo,
      pin,
      submitting,
      handleBind,
    };
  },
};
</script>

<style lang="scss">
.card-bind-page {
  min-height: 100vh;
  background-color: #f5f5f5;
}

.bind-section {
  margin: 20rpx;
  background: #fff;
  border-radius: 16rpx;
  padding: 30rpx;

  .section-title {
    font-size: 34rpx;
    font-weight: bold;
    color: #333;
    margin-bottom: 10rpx;
  }

  .section-desc {
    font-size: 24rpx;
    color: #999;
    margin-bottom: 36rpx;
  }

  .form-group {
    margin-bottom: 30rpx;

    .form-label {
      font-size: 28rpx;
      color: #333;
      margin-bottom: 14rpx;
    }

    .form-input {
      width: 100%;
      height: 88rpx;
      background: #f8f8f8;
      border-radius: 12rpx;
      padding: 0 24rpx;
      font-size: 28rpx;
      color: #333;
      box-sizing: border-box;
    }
  }

  .submit-btn {
    width: 100%;
    height: 88rpx;
    line-height: 88rpx;
    background: linear-gradient(135deg, #e54d42, #d64137);
    border-radius: 44rpx;
    color: #fff;
    font-size: 32rpx;
    font-weight: bold;
    text-align: center;
    margin-top: 20rpx;

    &[disabled] {
      background: linear-gradient(135deg, #ccc, #bbb);
    }
  }
}

.tips-section {
  margin: 20rpx;
  background: #fff;
  border-radius: 16rpx;
  padding: 30rpx;

  .tips-title {
    font-size: 28rpx;
    font-weight: bold;
    color: #333;
    margin-bottom: 20rpx;
  }

  .tips-list {
    .tips-item {
      font-size: 24rpx;
      color: #666;
      line-height: 44rpx;
    }
  }
}
</style>
