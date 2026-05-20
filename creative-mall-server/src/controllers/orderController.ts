import { Context } from 'koa';
import { success, fail } from '../utils/response';
import { orderService } from '../services/orderService';
import { refundService } from '../services/refundService';

export const orderController = {
  async create(ctx: Context) {
    try {
      const userId = ctx.state.user.userId;
      const data = ctx.request.body as any;
      const order = await orderService.createOrder(userId, data);
      success(ctx, {
        orderId: order.id,
        orderNo: order.orderNo,
        payAmount: String(order.payAmount),
        expireTime: new Date(order.createdAt.getTime() + 30 * 60 * 1000).toISOString()
      }, '订单创建成功');
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '操作失败');
    }
  },

  async getList(ctx: Context) {
    try {
      const userId = ctx.state.user.userId;
      const { status, page = '1', pageSize = '20' } = ctx.query as any;
      const data = await orderService.getOrders(userId, {
        status: status ? parseInt(status) : undefined,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      });
      success(ctx, data);
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '操作失败');
    }
  },

  async getDetail(ctx: Context) {
    try {
      const userId = ctx.state.user.userId;
      const orderId = parseInt(ctx.params.id);
      const data = await orderService.getOrderById(userId, orderId);
      success(ctx, data);
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '操作失败');
    }
  },

  async cancel(ctx: Context) {
    try {
      const userId = ctx.state.user.userId;
      const orderId = parseInt(ctx.params.id);
      await orderService.cancelOrder(userId, orderId);
      success(ctx, null, '订单取消成功');
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '操作失败');
    }
  },

  async pay(ctx: Context) {
    try {
      const userId = ctx.state.user.userId;
      const orderId = parseInt(ctx.params.id);
      const { payType = 1 } = ctx.request.body as any;
      const data = await orderService.payOrder(userId, orderId, payType);
      success(ctx, data);
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '操作失败');
    }
  },

  async confirm(ctx: Context) {
    try {
      const userId = ctx.state.user.userId;
      const orderId = parseInt(ctx.params.id);
      await orderService.confirmReceive(userId, orderId);
      success(ctx, null, '确认收货成功');
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '操作失败');
    }
  },

  async applyRefund(ctx: Context) {
    try {
      const userId = ctx.state.user.userId;
      const orderId = parseInt(ctx.params.id);
      const { reason = '', refundAmount, refundDesc, applyType } = ctx.request.body as any;
      const record = await orderService.applyRefund(userId, orderId, reason, refundAmount, refundDesc, applyType);
      success(ctx, {
        orderId: record.orderId,
        refundNo: record.refundNo,
        refundAmount: record.refundAmount.toString(),
        status: record.status,
        applyTime: record.createdAt.toISOString(),
      }, '退款申请已提交');
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '操作失败');
    }
  },

  async getRefundStatus(ctx: Context) {
    try {
      const _userId = ctx.state.user.userId;
      const orderId = parseInt(ctx.params.id);
      const data = await refundService.getRefundStatus(orderId);
      if (!data) {
        return fail(ctx, '未找到退款记录', 404);
      }
      success(ctx, data);
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '操作失败');
    }
  },

  async getRefundDetail(ctx: Context) {
    try {
      const _userId = ctx.state.user.userId;
      const orderId = parseInt(ctx.params.id);
      const data = await refundService.getRefundDetail(orderId);
      if (!data) {
        return fail(ctx, '未找到退款记录', 404);
      }
      success(ctx, data);
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '操作失败');
    }
  }
};
