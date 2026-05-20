<template>
  <view class="card-list-page">
    <!-- 总余额 -->
    <view class="total-balance-card">
      <view class="balance-label">储值卡总余额</view>
      <view class="balance-value">
        <text class="symbol">¥</text>
        <text class="amount">{{ totalBalance.toFixed(2) }}</text>
      </view>
      <view class="balance-hint">可在支持储值卡支付的订单中使用</view>
    </view>

    <!-- 卡券列表 -->
    <view class="card-section" v-if="cards.length > 0">
      <view class="section-title">我的卡券 ({{ cards.length }})</view>
      <view class="card-list">
        <view
          class="card-item"
          v-for="card in cards"
          :key="card.id"
          @click="goDetail(card.id)"
        >
          <view class="card-bg" :class="getStatusClass(card.status)">
            <view class="card-header">
              <text class="card-no">{{ maskCardNo(card.cardNo) }}</text>
              <view class="card-status-tag" :class="getStatusClass(card.status)">
                {{ getStatusText(card.status) }}
              </view>
            </view>
            <view class="card-balance">
              <text class="card-balance-label">余额</text>
              <text class="card-balance-value">¥{{ Number(card.balance).toFixed(2) }}</text>
            </view>
            <view class="card-footer">
              <text class="card-expiry" v-if="card.expiryDate">
                有效期至 {{ formatDate(card.expiryDate) }}
              </text>
              <text class="card-expiry" v-else>长期有效</text>
              <text class="card-arrow">➜</text>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 空状态 -->
    <view class="empty-state" v-if="!loading && cards.length === 0">
      <image class="empty-img" src="/static/empty-card.png" mode="aspectFit"></image>
      <text class="empty-text">暂无储值卡</text>
      <button class="bind-btn" @click="goBind">绑定储值卡</button>
    </view>

    <!-- 绑定按钮（固定在底部） -->
    <view class="bottom-actions" v-if="cards.length > 0">
      <button class="action-btn" @click="goBind">
        <text class="action-icon">+</text>
        绑定新卡
      </button>
    </view>

    <!-- 加载中 -->
    <view class="loading-mask" v-if="loading">
      <view class="loading-content">
        <text class="loading-text">加载中...</text>
      </view>
    </view>
  </view>
</template>

<script lang="ts">
import { ref, onMounted } from 'vue';
import { cardApi, CardInfo } from '@/api/card';

export default {
  name: 'CardList',
  setup() {
    const cards = ref<CardInfo[]>([]);
    const totalBalance = ref(0);
    const loading = ref(true);

    const statusMap: Record<string, string> = {
      active: '正常',
      frozen: '已冻结',
      expired: '已过期',
      cancelled: '已作废',
    };

    const fetchCards = async () => {
      try {
        loading.value = true;
        const data = await cardApi.getList();
        cards.value = data.cards || [];
        totalBalance.value = data.totalBalance || 0;
      } catch (e) {
        console.error('获取卡券列表失败:', e);
        uni.showToast({ title: '获取卡券列表失败', icon: 'none' });
      } finally {
        loading.value = false;
      }
    };

    const getStatusText = (status: string) => statusMap[status] || status;

    const getStatusClass = (status: string) => {
      if (status === 'active') return 'active';
      if (status === 'frozen') return 'frozen';
      return 'inactive';
    };

    const maskCardNo = (cardNo: string) => {
      if (cardNo.length > 8) {
        return cardNo.slice(0, 4) + '****' + cardNo.slice(-4);
      }
      return cardNo;
    };

    const formatDate = (dateStr: string) => {
      const d = new Date(dateStr);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };

    const goDetail = (id: number) => {
      uni.navigateTo({ url: `/pages/card/detail?id=${id}` });
    };

    const goBind = () => {
      uni.navigateTo({ url: '/pages/card/bind' });
    };

    onMounted(() => {
      fetchCards();
    });

    return {
      cards,
      totalBalance,
      loading,
      getStatusText,
      getStatusClass,
      maskCardNo,
      formatDate,
      goDetail,
      goBind,
    };
  },
};
</script>

<style lang="scss">
.card-list-page {
  min-height: 100vh;
  background-color: #f5f5f5;
  padding-bottom: 120rpx;
}

.total-balance-card {
  background: linear-gradient(135deg, #e54d42, #d64137);
  margin: 20rpx;
  border-radius: 16rpx;
  padding: 40rpx 30rpx;
  color: #fff;

  .balance-label {
    font-size: 26rpx;
    opacity: 0.9;
    margin-bottom: 10rpx;
  }

  .balance-value {
    display: flex;
    align-items: baseline;
    margin-bottom: 10rpx;

    .symbol {
      font-size: 36rpx;
      margin-right: 6rpx;
    }

    .amount {
      font-size: 56rpx;
      font-weight: bold;
    }
  }

  .balance-hint {
    font-size: 22rpx;
    opacity: 0.75;
  }
}

.card-section {
  margin: 0 20rpx;

  .section-title {
    font-size: 28rpx;
    color: #666;
    margin-bottom: 20rpx;
    padding-left: 10rpx;
  }
}

.card-list {
  .card-item {
    margin-bottom: 20rpx;
    border-radius: 16rpx;
    overflow: hidden;

    .card-bg {
      padding: 30rpx;
      position: relative;

      &.active {
        background: linear-gradient(135deg, #667eea, #764ba2);
      }

      &.frozen {
        background: linear-gradient(135deg, #bdc3c7, #95a5a6);
      }

      &.inactive {
        background: linear-gradient(135deg, #bdc3c7, #95a5a6);
        opacity: 0.7;
      }

      .card-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 24rpx;

        .card-no {
          font-size: 28rpx;
          color: rgba(255, 255, 255, 0.9);
          letter-spacing: 2rpx;
        }

        .card-status-tag {
          font-size: 20rpx;
          padding: 4rpx 14rpx;
          border-radius: 20rpx;
          color: #fff;

          &.active {
            background: rgba(255, 255, 255, 0.25);
          }

          &.frozen {
            background: rgba(255, 255, 255, 0.25);
          }

          &.inactive {
            background: rgba(0, 0, 0, 0.2);
          }
        }
      }

      .card-balance {
        display: flex;
        align-items: baseline;
        margin-bottom: 24rpx;

        .card-balance-label {
          font-size: 24rpx;
          color: rgba(255, 255, 255, 0.75);
          margin-right: 14rpx;
        }

        .card-balance-value {
          font-size: 44rpx;
          font-weight: bold;
          color: #fff;
        }
      }

      .card-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;

        .card-expiry {
          font-size: 22rpx;
          color: rgba(255, 255, 255, 0.7);
        }

        .card-arrow {
          font-size: 24rpx;
          color: rgba(255, 255, 255, 0.7);
        }
      }
    }
  }
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 120rpx;

  .empty-img {
    width: 240rpx;
    height: 240rpx;
    margin-bottom: 30rpx;
  }

  .empty-text {
    font-size: 28rpx;
    color: #999;
    margin-bottom: 40rpx;
  }

  .bind-btn {
    width: 300rpx;
    height: 80rpx;
    line-height: 80rpx;
    background: linear-gradient(135deg, #e54d42, #d64137);
    border-radius: 40rpx;
    color: #fff;
    font-size: 30rpx;
    text-align: center;
  }
}

.bottom-actions {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 20rpx 30rpx;
  padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
  background: #fff;
  box-shadow: 0 -2rpx 10rpx rgba(0, 0, 0, 0.05);

  .action-btn {
    width: 100%;
    height: 80rpx;
    line-height: 80rpx;
    background: linear-gradient(135deg, #e54d42, #d64137);
    border-radius: 40rpx;
    color: #fff;
    font-size: 30rpx;
    display: flex;
    align-items: center;
    justify-content: center;

    .action-icon {
      font-size: 36rpx;
      margin-right: 10rpx;
    }
  }
}

.loading-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;

  .loading-text {
    font-size: 28rpx;
    color: #666;
  }
}
</style>
