import { Context } from 'koa';
import { cardPayService } from '../services/cardPayService';
import { success, fail } from '../utils/response';
import { UserPayload } from '../middlewares/auth';

export const cardPayController = {
  /**
   * POST /api/pay/card/verify
   * 验证卡券支付——检查卡券有效性及余额是否足够
   * Body: { orderId, cardId }
   */
  async verify(ctx: Context) {
    const user = ctx.state.user as UserPayload;
    const { orderId, cardId } = ctx.request.body as { orderId?: number; cardId?: number };

    if (!orderId) return fail(ctx, '订单ID不能为空', 400);
    if (!cardId) return fail(ctx, '卡券ID不能为空', 400);

    try {
      const result = await cardPayService.verifyCardPayment(user.userId, orderId, cardId);
      success(ctx, result);
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '验证失败', 400);
    }
  },

  /**
   * POST /api/pay/card
   * 执行卡券支付
   * Body: { orderId, cardId, useAmount? }  useAmount 可选，默认全部使用卡券余额
   */
  async pay(ctx: Context) {
    const user = ctx.state.user as UserPayload;
    const { orderId, cardId, useAmount } = ctx.request.body as {
      orderId?: number; cardId?: number; useAmount?: number;
    };

    if (!orderId) return fail(ctx, '订单ID不能为空', 400);
    if (!cardId) return fail(ctx, '卡券ID不能为空', 400);

    try {
      const result = await cardPayService.executeCardPayment(user.userId, orderId, cardId, useAmount);
      success(ctx, result, '卡券支付成功');
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '支付失败', 400);
    }
  },
};
