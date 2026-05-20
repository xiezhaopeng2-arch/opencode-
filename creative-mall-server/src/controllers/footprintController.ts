import { Context } from 'koa';
import { footprintService } from '../services/footprintService';
import { success, fail } from '../utils/response';
import { UserPayload } from '../middlewares/auth';

export const footprintController = {
  /**
   * GET /api/footprint/list
   * 获取浏览历史
   */
  async getList(ctx: Context) {
    const user = ctx.state.user as UserPayload;
    const { page, pageSize } = ctx.query as { page?: string; pageSize?: string };

    const pageNum = parseInt(page || '1', 10);
    const pageSizeNum = parseInt(pageSize || '20', 10);

    if (isNaN(pageNum) || pageNum < 1) return fail(ctx, '页码参数错误', 400);
    if (isNaN(pageSizeNum) || pageSizeNum < 1 || pageSizeNum > 100) return fail(ctx, '每页条数参数错误', 400);

    try {
      const result = await footprintService.getList(user.userId, { page: pageNum, pageSize: pageSizeNum });
      success(ctx, result);
    } catch (error) {
      fail(ctx, '获取浏览历史失败', 500);
    }
  },

  /**
   * DELETE /api/footprint/clear
   * 清除浏览历史
   */
  async clear(ctx: Context) {
    const user = ctx.state.user as UserPayload;

    try {
      const result = await footprintService.clear(user.userId);
      success(ctx, result);
    } catch (error) {
      fail(ctx, '清除浏览历史失败', 500);
    }
  },

  /**
   * POST /api/footprint/record
   * 记录商品浏览
   */
  async record(ctx: Context) {
    const user = ctx.state.user as UserPayload;
    const { productId } = ctx.request.body as { productId?: number };

    if (!productId) return fail(ctx, '商品ID不能为空', 400);

    try {
      await footprintService.recordView(user.userId, productId);
      success(ctx, { message: '已记录' });
    } catch (error) {
      fail(ctx, '记录浏览失败', 500);
    }
  },
};
