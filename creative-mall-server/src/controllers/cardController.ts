import { Context } from 'koa';
import { cardService } from '../services/cardService';
import { success, fail } from '../utils/response';
import { UserPayload } from '../middlewares/auth';

export const cardController = {
  /**
   * GET /api/cards
   * 获取当前用户的卡券列表
   */
  async getList(ctx: Context) {
    const user = ctx.state.user as UserPayload;
    try {
      const result = await cardService.getUserCards(user.userId);
      success(ctx, result);
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '获取卡券列表失败', 500);
    }
  },

  /**
   * GET /api/cards/:id
   * 获取卡券详情（含交易记录）
   */
  async getDetail(ctx: Context) {
    const user = ctx.state.user as UserPayload;
    const cardId = parseInt(ctx.params.id, 10);
    if (isNaN(cardId)) return fail(ctx, '无效的卡券ID', 400);

    try {
      const result = await cardService.getCardDetail(cardId, user.userId);
      if (!result) return fail(ctx, '卡券不存在', 404);
      success(ctx, result);
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '获取卡券详情失败', 500);
    }
  },

  /**
   * POST /api/cards/bind
   * 绑定卡券
   */
  async bind(ctx: Context) {
    const user = ctx.state.user as UserPayload;
    const { cardNo, pin } = ctx.request.body as { cardNo?: string; pin?: string };
    if (!cardNo) return fail(ctx, '卡号不能为空', 400);

    try {
      const result = await cardService.bindCard(user.userId, cardNo, pin);
      success(ctx, result, '绑定成功');
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '绑定失败', 400);
    }
  },

  /**
   * POST /api/cards/:id/unbind
   * 解绑卡券
   */
  async unbind(ctx: Context) {
    const user = ctx.state.user as UserPayload;
    const cardId = parseInt(ctx.params.id, 10);
    if (isNaN(cardId)) return fail(ctx, '无效的卡券ID', 400);

    try {
      const result = await cardService.unbindCard(user.userId, cardId);
      success(ctx, result, '解绑成功');
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '解绑失败', 400);
    }
  },

  /**
   * GET /api/cards/:id/transactions
   * 获取卡券交易记录
   */
  async getTransactions(ctx: Context) {
    const user = ctx.state.user as UserPayload;
    const cardId = parseInt(ctx.params.id, 10);
    if (isNaN(cardId)) return fail(ctx, '无效的卡券ID', 400);

    try {
      const card = await cardService.getCardDetail(cardId, user.userId);
      if (!card) return fail(ctx, '卡券不存在', 404);
      success(ctx, { transactions: card.transactions });
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '获取交易记录失败', 500);
    }
  },

  /**
   * POST /api/cards/:id/check
   * 检查卡券有效性
   */
  async check(ctx: Context) {
    const user = ctx.state.user as UserPayload;
    const cardId = parseInt(ctx.params.id, 10);
    if (isNaN(cardId)) return fail(ctx, '无效的卡券ID', 400);

    try {
      const result = await cardService.checkCardValidity(cardId, user.userId);
      success(ctx, result);
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '检查卡券失败', 500);
    }
  },

  // ==================== 管理员接口 ====================

  /**
   * GET /api/admin/cards
   * 获取所有卡券列表（管理员）
   */
  async adminGetList(ctx: Context) {
    const { page, pageSize, status, cardNo } = ctx.query as {
      page?: string; pageSize?: string; status?: string; cardNo?: string;
    };
    const pageNum = parseInt(page || '1', 10);
    const pageSizeNum = parseInt(pageSize || '20', 10);

    if (isNaN(pageNum) || pageNum < 1) return fail(ctx, '页码参数错误', 400);
    if (isNaN(pageSizeNum) || pageSizeNum < 1 || pageSizeNum > 100) return fail(ctx, '每页条数参数错误', 400);

    try {
      const result = await cardService.getAllCards({ page: pageNum, pageSize: pageSizeNum, status, cardNo });
      success(ctx, result);
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '获取卡券列表失败', 500);
    }
  },

  /**
   * GET /api/admin/cards/:id
   * 获取卡券详情（管理员）
   */
  async adminGetDetail(ctx: Context) {
    const cardId = parseInt(ctx.params.id, 10);
    if (isNaN(cardId)) return fail(ctx, '无效的卡券ID', 400);

    try {
      const result = await cardService.getCardDetailAdmin(cardId);
      if (!result) return fail(ctx, '卡券不存在', 404);
      success(ctx, result);
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '获取卡券详情失败', 500);
    }
  },

  /**
   * PUT /api/admin/cards/:id/status
   * 更新卡券状态（管理员）
   */
  async adminUpdateStatus(ctx: Context) {
    const cardId = parseInt(ctx.params.id, 10);
    if (isNaN(cardId)) return fail(ctx, '无效的卡券ID', 400);

    const { status } = ctx.request.body as { status?: string };
    if (!status) return fail(ctx, '状态不能为空', 400);

    try {
      const result = await cardService.updateCardStatus(cardId, status);
      success(ctx, result, '状态更新成功');
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '更新状态失败', 400);
    }
  },

  /**
   * GET /api/admin/cards/stats
   * 获取卡券统计（管理员）
   */
  async adminGetStats(ctx: Context) {
    try {
      const result = await cardService.getCardStats();
      success(ctx, result);
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '获取统计失败', 500);
    }
  },
};
