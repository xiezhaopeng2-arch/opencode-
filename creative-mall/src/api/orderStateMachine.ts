import { request } from '@/utils/request';

export const orderStateMachineApi = {
  /**
   * 执行订单状态转换
   */
  async transitionOrderStatus(
    orderId: number,
    event: string,
    data?: { reason?: string; metadata?: any }
  ) {
    return request.post(`/api/orders/${orderId}/transition`, data || { event });
  },

  /**
   * 获取订单状态历史
   */
  async getStatusHistory(orderId: number) {
    return request.get(`/api/orders/${orderId}/status-history`);
  },

  /**
   * 获取订单可用转换
   */
  async getAvailableTransitions(orderId: number) {
    return request.get(`/api/orders/${orderId}/available-transitions`);
  },

  /**
   * 验证状态转换
   */
  async validateTransition(orderId: number, event: string) {
    return request.get(`/api/orders/${orderId}/validate-transition`, {
      params: { event }
    });
  },

  /**
   * 获取状态流转图
   */
  async getStateTransitionGraph() {
    return request.get('/api/orders/state-transition-graph');
  },

  /**
   * 管理员执行状态转换
   */
  async adminTransitionOrderStatus(
    orderId: number,
    event: string,
    data?: { reason?: string; metadata?: any }
  ) {
    return request.post(`/api/orders/${orderId}/admin-transition`, data || { event });
  }
};