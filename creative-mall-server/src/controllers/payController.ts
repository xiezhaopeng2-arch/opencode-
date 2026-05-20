import { Context } from 'koa';
import { payService } from '../services/payService';
import { paymentService } from '../services/paymentService';
import { success, fail } from '../utils/response';

interface CreatePaymentBody {
  orderId: number;
}

interface RefundBody {
  orderId: number;
  refundAmount: number;
  reason: string;
}

export const payController = {
  /**
   * 创建支付订单
   */
  async create(ctx: Context) {
    try {
      const body = ctx.request.body as CreatePaymentBody;
      const { orderId } = body;
      
      if (!orderId) {
        ctx.status = 400;
        ctx.body = {
          code: 400,
          message: '缺少订单ID',
        };
        return;
      }

      const result = await payService.createUnifiedOrder(Number(orderId));
      
      ctx.body = {
        code: 0,
        message: 'success',
        data: result,
      };
    } catch (error) {
      fail(ctx, error instanceof Error ? error.message : '创建支付订单失败', 500);
    }
  },

  /**
   * 查询支付状态
   */
  async query(ctx: Context) {
    try {
      const { orderId } = ctx.params;
      
      if (!orderId) {
        ctx.status = 400;
        ctx.body = {
          code: 400,
          message: '缺少订单ID',
        };
        return;
      }

      const result = await payService.queryPaymentStatus(Number(orderId));
      
      ctx.body = {
        code: 0,
        message: 'success',
        data: result,
      };
    } catch (error) {
      fail(ctx, error instanceof Error ? error.message : '查询支付状态失败', 500);
    }
  },

  /**
   * 微信支付回调
   */
  async notify(ctx: Context) {
    try {
      const notifyData = ctx.request.body as Record<string, unknown>;
      
      const result = await payService.handleWechatNotify(notifyData);
      
      if (result) {
        ctx.body = {
          return_code: 'SUCCESS',
          return_msg: 'OK',
        };
      } else {
        ctx.body = {
          return_code: 'FAIL',
          return_msg: '处理失败',
        };
      }
    } catch (error) {
      console.error('处理微信支付回调失败:', error);
      ctx.body = {
        return_code: 'FAIL',
        return_msg: error.message || '处理失败',
      };
    }
  },

  /**
   * 申请退款
   */
  async refund(ctx: Context) {
    try {
      const body = ctx.request.body as RefundBody;
      const { orderId, refundAmount, reason } = body;
      
      if (!orderId || !refundAmount || !reason) {
        ctx.status = 400;
        ctx.body = {
          code: 400,
          message: '缺少必要参数',
        };
        return;
      }

      const result = await payService.applyRefund(Number(orderId), Number(refundAmount), reason);
      
      ctx.body = {
        code: 0,
        message: 'success',
        data: result,
      };
    } catch (error) {
      fail(ctx, error instanceof Error ? error.message : '申请退款失败', 500);
    }
  },

  /**
   * 获取支付状态
   */
  async getStatus(ctx: Context) {
    try {
      const { orderId } = ctx.params;
      
      if (!orderId) {
        ctx.status = 400;
        ctx.body = {
          code: 400,
          message: '缺少订单ID',
        };
        return;
      }

      const result = await paymentService.getPaymentStatus(Number(orderId));
      
      ctx.body = {
        code: 0,
        message: 'success',
        data: result,
      };
    } catch (error) {
      fail(ctx, error instanceof Error ? error.message : '获取支付状态失败', 500);
    }
  },

  /**
   * 获取支付倒计时
   */
  async getCountdown(ctx: Context) {
    try {
      const { orderId } = ctx.params;
      
      if (!orderId) {
        ctx.status = 400;
        ctx.body = {
          code: 400,
          message: '缺少订单ID',
        };
        return;
      }

      const countdown = await paymentService.getPaymentCountdown(Number(orderId));
      
      ctx.body = {
        code: 0,
        message: 'success',
        data: {
          countdown,
        },
      };
    } catch (error) {
      fail(ctx, error instanceof Error ? error.message : '获取支付倒计时失败', 500);
    }
  },

  /**
   * 检查支付超时
   */
  async checkTimeout(ctx: Context) {
    try {
      const { orderId } = ctx.params;
      
      if (!orderId) {
        ctx.status = 400;
        ctx.body = {
          code: 400,
          message: '缺少订单ID',
        };
        return;
      }

      const isTimeout = await paymentService.checkPaymentTimeout(Number(orderId));
      
      ctx.body = {
        code: 0,
        message: 'success',
        data: {
          isTimeout,
        },
      };
    } catch (error) {
      fail(ctx, error instanceof Error ? error.message : '检查支付超时失败', 500);
    }
  },

  /**
   * 同步支付状态
   */
  async syncStatus(ctx: Context) {
    try {
      const { orderId } = ctx.params;
      
      if (!orderId) {
        ctx.status = 400;
        ctx.body = {
          code: 400,
          message: '缺少订单ID',
        };
        return;
      }

      const result = await paymentService.syncPaymentStatus(Number(orderId));
      
      ctx.body = {
        code: 0,
        message: 'success',
        data: result,
      };
    } catch (error) {
      fail(ctx, error instanceof Error ? error.message : '同步支付状态失败', 500);
    }
  },
};