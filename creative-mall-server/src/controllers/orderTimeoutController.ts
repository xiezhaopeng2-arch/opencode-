import { Context } from 'koa';
import { success, fail } from '../utils/response';
import { orderTimeoutService } from '../services/orderTimeoutService';

export const orderTimeoutController = {
  /**
   * 手动触发超时订单检查
   */
  async manualCheck(ctx: Context) {
    try {
      const result = await orderTimeoutService.manualTimeoutCheck();
      success(ctx, result, '超时订单检查完成');
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '操作失败');
    }
  },

  /**
   * 获取超时统计信息
   */
  async getStats(ctx: Context) {
    try {
      const { startDate, endDate } = ctx.query as any;
      
      let start: Date | undefined;
      let end: Date | undefined;
      
      if (startDate) {
        start = new Date(startDate);
      }
      if (endDate) {
        end = new Date(endDate);
      }
      
      const stats = await orderTimeoutService.getTimeoutStats(start, end);
      success(ctx, stats);
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '操作失败');
    }
  },

  /**
   * 获取超时日志列表
   */
  async getLogs(ctx: Context) {
    try {
      const { page = '1', pageSize = '20' } = ctx.query as any;
      
      const logs = await orderTimeoutService.getTimeoutLogs(
        parseInt(page),
        parseInt(pageSize)
      );
      
      success(ctx, logs);
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '操作失败');
    }
  },

  /**
   * 获取单个订单的超时信息
   */
  async getOrderTimeoutInfo(ctx: Context) {
    try {
      const orderId = parseInt(ctx.params.id);
      
      const order = await ctx.prisma.order.findUnique({
        where: { id: orderId },
        select: {
          id: true,
          orderNo: true,
          status: true,
          timeoutAt: true,
          timeoutStatus: true,
          createdAt: true,
        },
      });
      
      if (!order) {
        fail(ctx, '订单不存在');
        return;
      }
      
      // 计算剩余时间
      let remainingTime = null;
      if (order.timeoutAt && order.status === 1 && order.timeoutStatus === 'pending') {
        const now = new Date();
        const timeoutAt = new Date(order.timeoutAt);
        remainingTime = Math.max(0, timeoutAt.getTime() - now.getTime());
      }
      
      success(ctx, {
        ...order,
        remainingTime,
        remainingMinutes: remainingTime ? Math.floor(remainingTime / (1000 * 60)) : null,
        remainingSeconds: remainingTime ? Math.floor((remainingTime % (1000 * 60)) / 1000) : null,
      });
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '操作失败');
    }
  },

  /**
   * 批量取消超时订单（管理接口）
   */
  async batchCancelTimeoutOrders(ctx: Context) {
    try {
      const { orderIds } = ctx.request.body as any;
      
      if (!Array.isArray(orderIds) || orderIds.length === 0) {
        fail(ctx, '请提供要取消的订单ID列表');
        return;
      }
      
      const results = [];
      for (const orderId of orderIds) {
        try {
          const result = await orderTimeoutService.cancelTimeoutOrder(orderId);
          results.push(result);
        } catch (error) {
          results.push({
            orderId,
            success: false,
            error: error instanceof Error ? error.message : '未知错误',
          });
        }
      }
      
      const successCount = results.filter(r => r.success).length;
      const failCount = results.filter(r => !r.success).length;
      
      success(ctx, {
        total: orderIds.length,
        success: successCount,
        failed: failCount,
        details: results,
      }, `批量取消完成：成功${successCount}个，失败${failCount}个`);
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '操作失败');
    }
  },
};