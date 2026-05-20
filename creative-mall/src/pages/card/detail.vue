<template>
  <view class="card-detail-page">
    <!-- 加载中 -->
    <view class="loading-mask" v-if="loading">
      <view class="loading-content">
        <text class="loading-text">加载中...</text>
      </view>
    </view>

    <template v-if="!loading && card">
      <!-- 卡券信息卡片 -->
      <view class="card-info-card" :class="getStatusClass(card.status)">
        <view class="card-header">
          <text class="card-no">{{ maskCardNo(card.cardNo) }}</text>
          <view class="card-status" :class="getStatusClass(card.status)">
            {{ getStatusText(card.status) }}
          </view>
        </view>
        <view class="card-balance">
          <text class="balance-label">余额</text>
          <view class="balance-value">
            <text class="symbol">¥</text>
            <text class="amount">{{ Number(card.balance).toFixed(2) }}</text>
          </view>
        </view>
        <view class="card-meta">
          <view class="meta-item">
            <text class="meta-label">有效期</text>
            <text class="meta-value">{{ card.expiryDate ? formatDate(card.expiryDate) : '长期有效' }}</text>
          </view>
          <view class="meta-item">
            <text class="meta-label">绑定时间</text>
            <text class="meta-value">{{ formatDate(card.createdAt) }}</text>
          </view>
          <view class="meta-item" v-if="card.lastUsedAt">
            <text class="meta-label">最后使用</text>
            <text class="meta-value">{{ formatDate(card.lastUsedAt) }}</text>
          </view>
        </view>
      </view>

      <!-- 操作按钮 -->
      <view class="action-section" v-if="card.status === 'active'">
        <view class="action-row">
          <button class="action-btn danger" @click="confirmUnbind">解绑卡券</button>
        </view>
      </view>

      <!-- 交易记录 -->
      <view class="transactions-section">
        <view class="section-title">交易记录</view>
        <view class="transaction-list" v-if="transactions.length > 0">
          <view class="transaction-item" v-for="tx in transactions" :key="tx.id">
            <view class="tx-left">
              <text class="tx-type" :class="tx.type">{{ getTxTypeText(tx.type) }}</text>
              <text class="tx-desc" v-if="tx.description">{{ tx.description }}</text>
              <text class="tx-time">{{ formatDateTime(tx.createdAt) }}</text>
            </view>
            <view class="tx-right">
              <text class="tx-amount" :class="tx.type === 'use' ? 'deduct' : 'add'">
                {{ tx.type === 'use' ? '-' : '+' }}¥{{ Number(tx.amount).toFixed(2) }}
              </text>
              <text class="tx-balance">余额: ¥{{ Number(tx.balanceAfter).toFixed(2) }}</text>
            </view>
          </view>
        </view>
        <view class="empty-tx" v-else>
          <text class="empty-text">暂无交易记录</text>
        </view>
      </view>
    </template>

    <!-- 卡券不存在 -->
    <view class="not-found" v-if="!loading && !card">
      <text class="not-found-text">卡券不存在或已被删除</text>
      <button class="back-btn" @click="goBack">返回</button>
    </view>
  </view>
</template>

<script lang="ts">
import { ref, onMounted } from 'vue';
import { cardApi, CardDetail, CardTransaction } from '@/api/card';

export default {
  name: 'CardDetail',
  setup() {
    const cardId = ref(0);
    const card = ref<CardDetail | null>(null);
    const transactions = ref<CardTransaction[]>([]);
    const loading = ref(true);

    const statusMap: Record<string, string> = {
      active: '正常',
      frozen: '已冻结',
      expired: '已过期',
      cancelled: '已作废',
    };

    const txTypeMap: Record<string, string> = {
      charge: '充值',
      use: '消费',
      refund: '退款',
    };

    const fetchCard = async () => {
      try {
        loading.value = true;
        const data = await cardApi.getDetail(cardId.value);
        card.value = data;
        transactions.value = data.transactions || [];
      } catch (e) {
        console.error('获取卡券详情失败:', e);
        uni.showToast({ title: '获取卡券详情失败', icon: 'none' });
      } finally {
        loading.value = false;
      }
    };

    const getStatusText = (status: string) => statusMap[status] || status;
    const getTxTypeText = (type: string) => txTypeMap[type] || type;

    const getStatusClass = (status: string) => {
      if (status === 'active') return 'active';
      if (status === 'frozen') return 'frozen';
      return 'inactive';
    };

    const maskCardNo = (cardNo: string) => {
      if (cardNo.length > 8) return cardNo.slice(0, 4) + '****' + cardNo.slice(-4);
      return cardNo;
    };

    const formatDate = (dateStr: string) => {
      const d = new Date(dateStr);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };

    const formatDateTime = (dateStr: string) => {
      const d = new Date(dateStr);
      return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    };

    const confirmUnbind = () => {
      uni.showModal({
        title: '确认解绑',
        content: '解绑后该卡券将从您的账户中移除，确定要解绑吗？',
        success: async (res) => {
          if (res.confirm) {
            try {
              await cardApi.unbind(cardId.value);
              uni.showToast({ title: '解绑成功', icon: 'success' });
              setTimeout(() => uni.navigateBack(), 1000);
            } catch (e) {
              uni.showToast({ title: '解绑失败', icon: 'none' });
            }
          }
        },
      });
    };

    const goBack = () => uni.navigateBack();

    onMounted(() => {
      const pages = getCurrentPages();
      const currentPage = pages[pages.length - 1] as any;
      cardId.value = parseInt(currentPage.$route.query.id || '0', 10);
      if (cardId.value) {
        fetchCard();
      } else {
        loading.value = false;
      }
    });

    return {
      card,
      transactions,
      loading,
      getStatusText,
      getTxTypeText,
      getStatusClass,
      maskCardNo,
      formatDate,
      formatDateTime,
      confirmUnbind,
      goBack,
    };
  },
};
</script>

<style lang="scss">
.card-detail-page {
  min-height: 100vh;
  background-color: #f5f5f5;
  padding-bottom: 40rpx;
}

.card-info-card {
  margin: 20rpx;
  border-radius: 16rpx;
  padding: 30rpx;
  color: #fff;
  position: relative;
  overflow: hidden;

  &.active {
    background: linear-gradient(135deg, #667eea, #764ba2);
  }

  &.frozen {
    background: linear-gradient(135deg, #bdc3c7, #95a5a6);
  }

  &.inactive {
    background: linear-gradient(135deg, #bdc3c7, #95a5a6);
    opacity: 0.75;
  }

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 30rpx;

    .card-no {
      font-size: 30rpx;
      letter-spacing: 2rpx;
    }

    .card-status {
      font-size: 22rpx;
      padding: 6rpx 16rpx;
      border-radius: 20rpx;

      &.active { background: rgba(255,255,255,0.25); }
      &.frozen { background: rgba(255,255,255,0.25); }
      &.inactive { background: rgba(0,0,0,0.2); }
    }
  }

  .card-balance {
    margin-bottom: 30rpx;

    .balance-label {
      font-size: 24rpx;
      opacity: 0.75;
      margin-bottom: 6rpx;
    }

    .balance-value {
      display: flex;
      align-items: baseline;

      .symbol { font-size: 36rpx; margin-right: 6rpx; }
      .amount { font-size: 56rpx; font-weight: bold; }
    }
  }

  .card-meta {
    .meta-item {
      display: flex;
      justify-content: space-between;
      margin-bottom: 12rpx;

      .meta-label { font-size: 24rpx; opacity: 0.75; }
      .meta-value { font-size: 24rpx; }
    }
  }
}

.action-section {
  margin: 0 20rpx;
  padding: 20rpx 0;

  .action-row {
    display: flex;
    gap: 20rpx;

    .action-btn {
      flex: 1;
      height: 76rpx;
      line-height: 76rpx;
      border-radius: 38rpx;
      font-size: 28rpx;
      text-align: center;

      &.danger {
        background: #fff;
        color: #e54d42;
        border: 1rpx solid #e54d42;
      }
    }
  }
}

.transactions-section {
  margin: 0 20rpx;
  background: #fff;
  border-radius: 16rpx;
  padding: 20rpx 30rpx;

  .section-title {
    font-size: 30rpx;
    font-weight: bold;
    color: #333;
    margin-bottom: 20rpx;
  }

  .transaction-list {
    .transaction-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20rpx 0;
      border-bottom: 1rpx solid #f5f5f5;

      &:last-child { border-bottom: none; }

      .tx-left {
        .tx-type {
          display: inline-block;
          font-size: 24rpx;
          padding: 4rpx 12rpx;
          border-radius: 6rpx;
          margin-bottom: 6rpx;

          &.charge { background: #e8f5e9; color: #43a047; }
          &.use { background: #fce4ec; color: #e53935; }
          &.refund { background: #e3f2fd; color: #1e88e5; }
        }

        .tx-desc {
          font-size: 24rpx;
          color: #666;
          display: block;
          margin-bottom: 4rpx;
        }

        .tx-time {
          font-size: 22rpx;
          color: #999;
          display: block;
        }
      }

      .tx-right {
        text-align: right;

        .tx-amount {
          font-size: 30rpx;
          font-weight: bold;
          display: block;
          margin-bottom: 4rpx;

          &.add { color: #43a047; }
          &.deduct { color: #333; }
        }

        .tx-balance {
          font-size: 22rpx;
          color: #999;
          display: block;
        }
      }
    }
  }

  .empty-tx {
    padding: 60rpx 0;
    text-align: center;

    .empty-text {
      font-size: 26rpx;
      color: #999;
    }
  }
}

.not-found {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 120rpx;

  .not-found-text { font-size: 28rpx; color: #999; margin-bottom: 40rpx; }

  .back-btn {
    width: 200rpx;
    height: 72rpx;
    line-height: 72rpx;
    background: #e54d42;
    border-radius: 36rpx;
    color: #fff;
    font-size: 28rpx;
  }
}

.loading-mask {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(255,255,255,0.9);
  display: flex;
  align-items: center;
  justify-content: center;

  .loading-text { font-size: 28rpx; color: #666; }
}
</style>
