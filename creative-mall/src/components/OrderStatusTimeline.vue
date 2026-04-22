<template>
  <view class="status-timeline">
    <view class="timeline-header">
      <text class="timeline-title">订单状态</text>
      <view class="current-status" :style="{ backgroundColor: currentStatusInfo.color }">
        <text class="status-text">{{ currentStatusInfo.name }}</text>
      </view>
    </view>
    
    <view class="timeline-content">
      <view class="timeline-item" v-for="(item, index) in timeline" :key="item.id">
        <view class="timeline-dot" :class="{ 'active': index === 0 }">
          <view class="dot-inner" :style="{ backgroundColor: getStatusColor(item.toStatus) }"></view>
        </view>
        <view class="timeline-line" v-if="index < timeline.length - 1"></view>
        <view class="timeline-info">
          <view class="status-change">
            <text class="from-status">{{ getStatusName(item.fromStatus) }}</text>
            <text class="arrow">→</text>
            <text class="to-status">{{ getStatusName(item.toStatus) }}</text>
          </view>
          <view class="event-info">
            <text class="event-name">{{ getEventName(item.event) }}</text>
            <text class="operator-type">{{ getOperatorTypeName(item.operatorType) }}</text>
          </view>
          <view class="time-info">
            <text class="time">{{ formatTime(item.createdAt) }}</text>
            <text class="reason" v-if="item.reason">({{ item.reason }})</text>
          </view>
        </view>
      </view>
      
      <view class="no-history" v-if="timeline.length === 0">
        <text>暂无状态变更记录</text>
      </view>
    </view>
    
    <view class="available-transitions" v-if="availableTransitions.length > 0">
      <text class="section-title">可执行操作</text>
      <view class="transition-buttons">
        <button 
          v-for="transition in availableTransitions" 
          :key="transition.event"
          class="transition-btn"
          @click="handleTransition(transition.event)"
          :disabled="loading"
        >
          {{ transition.description || getEventName(transition.event) }}
        </button>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useOrderStatusStore } from '@/stores/orderStatusStore';

interface StatusHistoryItem {
  id: number;
  fromStatus: number;
  toStatus: number;
  event: string;
  operatorType: string;
  reason?: string;
  createdAt: string;
}

interface AvailableTransition {
  event: string;
  toStatus: number;
  description?: string;
}

const props = defineProps<{
  orderId: number;
  currentStatus: number;
}>();

const emit = defineEmits<{
  (e: 'status-changed', newStatus: number): void;
  (e: 'transition-failed', error: string): void;
}>();

const orderStatusStore = useOrderStatusStore();

const loading = ref(false);
const timeline = ref<StatusHistoryItem[]>([]);
const availableTransitions = ref<AvailableTransition[]>([]);

// 状态信息映射
const statusInfoMap: Record<number, { name: string; color: string }> = {
  1: { name: '待支付', color: '#E6A23C' },
  2: { name: '待发货', color: '#409EFF' },
  3: { name: '待收货', color: '#67C23A' },
  4: { name: '已完成', color: '#67C23A' },
  5: { name: '已取消', color: '#909399' },
  6: { name: '退款中', color: '#E6A23C' },
  7: { name: '已退款', color: '#909399' }
};

// 事件名称映射
const eventNames: Record<string, string> = {
  pay: '支付',
  ship: '发货',
  receive: '收货',
  cancel: '取消',
  apply_refund: '申请退款',
  approve_refund: '批准退款',
  reject_refund: '拒绝退款',
  timeout: '超时'
};

// 操作人类型映射
const operatorTypeNames: Record<string, string> = {
  user: '用户',
  admin: '管理员',
  system: '系统'
};

const currentStatusInfo = computed(() => {
  return statusInfoMap[props.currentStatus] || { name: '未知状态', color: '#909399' };
});

const getStatusName = (status: number) => {
  return statusInfoMap[status]?.name || '未知状态';
};

const getStatusColor = (status: number) => {
  return statusInfoMap[status]?.color || '#909399';
};

const getEventName = (event: string) => {
  return eventNames[event] || event;
};

const getOperatorTypeName = (type: string) => {
  return operatorTypeNames[type] || type;
};

const formatTime = (timeStr: string) => {
  const date = new Date(timeStr);
  return `${date.getMonth() + 1}/${date.getDate()} ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
};

const loadStatusHistory = async () => {
  try {
    const history = await orderStatusStore.getOrderStatusHistory(props.orderId);
    timeline.value = history.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  } catch (error) {
    console.error('加载状态历史失败:', error);
  }
};

const loadAvailableTransitions = async () => {
  try {
    const transitions = await orderStatusStore.getAvailableTransitions(props.orderId);
    availableTransitions.value = transitions;
  } catch (error) {
    console.error('加载可用转换失败:', error);
  }
};

const handleTransition = async (event: string) => {
  if (loading.value) return;
  
  loading.value = true;
  try {
    const result = await orderStatusStore.transitionOrderStatus(
      props.orderId,
      event,
      { reason: '用户操作' }
    );
    
    if (result.success) {
      emit('status-changed', result.toStatus);
      await loadStatusHistory();
      await loadAvailableTransitions();
    } else {
      emit('transition-failed', result.message);
    }
  } catch (error: any) {
    emit('transition-failed', error.message || '状态转换失败');
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  loadStatusHistory();
  loadAvailableTransitions();
});
</script>

<style scoped>
.status-timeline {
  background-color: #fff;
  border-radius: 12rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;
}

.timeline-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24rpx;
}

.timeline-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
}

.current-status {
  padding: 8rpx 16rpx;
  border-radius: 20rpx;
}

.status-text {
  color: #fff;
  font-size: 24rpx;
  font-weight: bold;
}

.timeline-content {
  position: relative;
}

.timeline-item {
  display: flex;
  position: relative;
  padding-bottom: 32rpx;
}

.timeline-dot {
  width: 24rpx;
  height: 24rpx;
  border-radius: 50%;
  background-color: #e0e0e0;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 20rpx;
  position: relative;
  z-index: 2;
}

.timeline-dot.active {
  background-color: #409EFF;
}

.dot-inner {
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
}

.timeline-line {
  position: absolute;
  left: 11rpx;
  top: 24rpx;
  width: 2rpx;
  height: calc(100% - 24rpx);
  background-color: #e0e0e0;
  z-index: 1;
}

.timeline-info {
  flex: 1;
}

.status-change {
  display: flex;
  align-items: center;
  margin-bottom: 8rpx;
}

.from-status {
  color: #666;
  font-size: 28rpx;
}

.arrow {
  margin: 0 8rpx;
  color: #999;
  font-size: 24rpx;
}

.to-status {
  color: #333;
  font-size: 28rpx;
  font-weight: bold;
}

.event-info {
  display: flex;
  align-items: center;
  margin-bottom: 8rpx;
}

.event-name {
  color: #409EFF;
  font-size: 26rpx;
  margin-right: 16rpx;
}

.operator-type {
  color: #999;
  font-size: 24rpx;
}

.time-info {
  display: flex;
  align-items: center;
}

.time {
  color: #999;
  font-size: 24rpx;
  margin-right: 8rpx;
}

.reason {
  color: #666;
  font-size: 24rpx;
}

.no-history {
  text-align: center;
  padding: 40rpx 0;
  color: #999;
  font-size: 28rpx;
}

.available-transitions {
  margin-top: 32rpx;
  padding-top: 24rpx;
  border-top: 1rpx solid #eee;
}

.section-title {
  font-size: 28rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 16rpx;
}

.transition-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.transition-btn {
  padding: 12rpx 24rpx;
  background-color: #409EFF;
  color: #fff;
  border-radius: 8rpx;
  font-size: 26rpx;
  border: none;
}

.transition-btn:disabled {
  background-color: #a0cfff;
}

.transition-btn::after {
  border: none;
}
</style>