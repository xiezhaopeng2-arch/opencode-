import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { orderApi } from '@/api/order';

interface StatusHistoryItem {
  id: number;
  orderId: number;
  fromStatus: number;
  toStatus: number;
  event: string;
  operatorType: string;
  reason?: string;
  createdAt: string;
  metadata?: any;
}

interface AvailableTransition {
  event: string;
  toStatus: number;
  description?: string;
}

interface TransitionResult {
  success: boolean;
  fromStatus: number;
  toStatus: number;
  message: string;
}

export const useOrderStatusStore = defineStore('orderStatus', () => {
  // 状态
  const statusHistory = ref<Record<number, StatusHistoryItem[]>>({});
  const availableTransitions = ref<Record<number, AvailableTransition[]>>({});
  const loading = ref(false);
  const error = ref<string | null>(null);

  // 获取订单状态历史
  const getOrderStatusHistory = async (orderId: number): Promise<StatusHistoryItem[]> => {
    try {
      loading.value = true;
      error.value = null;

      // 如果已经有缓存且不超过5分钟，直接返回
      if (statusHistory.value[orderId]) {
        const cached = statusHistory.value[orderId];
        const now = Date.now();
        const cacheTime = cached[0]?.createdAt ? new Date(cached[0].createdAt).getTime() : 0;
        if (now - cacheTime < 5 * 60 * 1000) {
          return cached;
        }
      }

      const response = await orderApi.getStatusHistory(orderId);
      const history = response.data || [];
      
      // 缓存结果
      statusHistory.value[orderId] = history;
      
      return history;
    } catch (err: any) {
      error.value = err.message || '获取状态历史失败';
      throw err;
    } finally {
      loading.value = false;
    }
  };

  // 获取订单可用转换
  const getAvailableTransitions = async (orderId: number): Promise<AvailableTransition[]> => {
    try {
      loading.value = true;
      error.value = null;

      const response = await orderApi.getAvailableTransitions(orderId);
      const transitions = response.data || [];
      
      // 缓存结果
      availableTransitions.value[orderId] = transitions;
      
      return transitions;
    } catch (err: any) {
      error.value = err.message || '获取可用转换失败';
      throw err;
    } finally {
      loading.value = false;
    }
  };

  // 执行状态转换
  const transitionOrderStatus = async (
    orderId: number,
    event: string,
    options?: { reason?: string; metadata?: any }
  ): Promise<TransitionResult> => {
    try {
      loading.value = true;
      error.value = null;

      const response = await orderApi.transitionOrderStatus(orderId, event, options);
      const result = response.data;

      // 清除缓存，下次访问时会重新获取
      delete statusHistory.value[orderId];
      delete availableTransitions.value[orderId];

      return result;
    } catch (err: any) {
      error.value = err.message || '状态转换失败';
      throw err;
    } finally {
      loading.value = false;
    }
  };

  // 验证状态转换
  const validateTransition = async (
    orderId: number,
    event: string
  ): Promise<{ valid: boolean; currentStatus: number; message: string }> => {
    try {
      loading.value = true;
      error.value = null;

      const response = await orderApi.validateTransition(orderId, event);
      return response.data;
    } catch (err: any) {
      error.value = err.message || '验证状态转换失败';
      throw err;
    } finally {
      loading.value = false;
    }
  };

  // 获取状态流转图
  const getStateTransitionGraph = async (): Promise<Array<{
    from: number;
    to: number;
    event: string;
    description?: string;
  }>> => {
    try {
      loading.value = true;
      error.value = null;

      const response = await orderApi.getStateTransitionGraph();
      return response.data || [];
    } catch (err: any) {
      error.value = err.message || '获取状态流转图失败';
      throw err;
    } finally {
      loading.value = false;
    }
  };

  // 清除指定订单的缓存
  const clearOrderCache = (orderId: number) => {
    delete statusHistory.value[orderId];
    delete availableTransitions.value[orderId];
  };

  // 清除所有缓存
  const clearAllCache = () => {
    statusHistory.value = {};
    availableTransitions.value = {};
  };

  // 获取订单的最新状态
  const getLatestStatus = (orderId: number): number | null => {
    const history = statusHistory.value[orderId];
    if (history && history.length > 0) {
      return history[0].toStatus;
    }
    return null;
  };

  // 检查订单是否可以执行指定操作
  const canPerformAction = (orderId: number, event: string): boolean => {
    const transitions = availableTransitions.value[orderId];
    if (transitions) {
      return transitions.some(t => t.event === event);
    }
    return false;
  };

  return {
    // 状态
    statusHistory,
    availableTransitions,
    loading,
    error,

    // 方法
    getOrderStatusHistory,
    getAvailableTransitions,
    transitionOrderStatus,
    validateTransition,
    getStateTransitionGraph,
    clearOrderCache,
    clearAllCache,
    getLatestStatus,
    canPerformAction
  };
});