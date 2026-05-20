import { Context } from 'koa';
import { success, fail } from '../utils/response';
import { OrderStateMachineService } from '../services/stateMachine/orderStateMachineService';
import { OrderStatusEvent } from '../services/stateMachine/orderStatusEnums';

const stateMachineService = OrderStateMachineService.getInstance();

export const orderStateMachineController = {
  /**
   * 执行订单状态转换
   */
  async transition(ctx: Context) {
    try {
      const userId = ctx.state.user?.userId;
      const orderId = parseInt(ctx.params.id);
      const { event, reason, metadata } = ctx.request.body as any;

      // 验证事件类型
      if (!Object.values(OrderStatusEvent).includes(event)) {
        fail(ctx, '无效的状态转换事件');
        return;
      }

      const operatorType: 'user' | 'admin' | 'system' = userId ? 'user' : 'system';
      const context = {
        orderId,
        userId,
        operatorType,
        reason,
        metadata
      };

      const result = await stateMachineService.transitionOrderStatus(
        orderId, 
        event as OrderStatusEvent, 
        context
      );

      success(ctx, result, '状态转换成功');
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '操作失败');
    }
  },

  /**
   * 获取订单状态历史
   */
  async getStatusHistory(ctx: Context) {
    try {
      const orderId = parseInt(ctx.params.id);
      const history = await stateMachineService.getOrderStatusHistory(orderId);
      success(ctx, history);
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '操作失败');
    }
  },

  /**
   * 获取订单可用转换
   */
  async getAvailableTransitions(ctx: Context) {
    try {
      const orderId = parseInt(ctx.params.id);
      const transitions = await stateMachineService.getAvailableTransitions(orderId);
      success(ctx, transitions);
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '操作失败');
    }
  },

  /**
   * 验证状态转换
   */
  async validateTransition(ctx: Context) {
    try {
      const orderId = parseInt(ctx.params.id);
      const { event } = ctx.query as any;

      if (!event || !Object.values(OrderStatusEvent).includes(event)) {
        fail(ctx, '请提供有效的事件类型');
        return;
      }

      const result = await stateMachineService.validateTransition(
        orderId, 
        event as OrderStatusEvent
      );
      success(ctx, result);
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '操作失败');
    }
  },

  /**
   * 获取状态流转图
   */
  async getStateTransitionGraph(ctx: Context) {
    try {
      const graph = stateMachineService.getStateTransitionGraph();
      success(ctx, graph);
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '操作失败');
    }
  },

  /**
   * 管理员：执行状态转换（支持更多操作）
   */
  async adminTransition(ctx: Context) {
    try {
      const adminId = ctx.state.admin?.adminId;
      const orderId = parseInt(ctx.params.id);
      const { event, reason, metadata } = ctx.request.body as any;

      // 验证事件类型
      if (!Object.values(OrderStatusEvent).includes(event)) {
        fail(ctx, '无效的状态转换事件');
        return;
      }

      const operatorType: 'user' | 'admin' | 'system' = 'admin';
      const context = {
        orderId,
        userId: adminId,
        operatorType,
        reason,
        metadata
      };

      const result = await stateMachineService.transitionOrderStatus(
        orderId, 
        event as OrderStatusEvent, 
        context
      );

      success(ctx, result, '状态转换成功');
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '操作失败');
    }
  }
};