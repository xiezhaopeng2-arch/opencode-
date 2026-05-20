import { Context } from 'koa';
import { collectionService } from '../services/collectionService';
import { success, fail } from '../utils/response';
import { UserPayload } from '../middlewares/auth';

export const collectionController = {
  /**
   * GET /api/collection/list
   * 获取收藏列表
   */
  async getList(ctx: Context) {
    const user = ctx.state.user as UserPayload;
    const { page, pageSize } = ctx.query as { page?: string; pageSize?: string };

    const pageNum = parseInt(page || '1', 10);
    const pageSizeNum = parseInt(pageSize || '20', 10);

    if (isNaN(pageNum) || pageNum < 1) return fail(ctx, '页码参数错误', 400);
    if (isNaN(pageSizeNum) || pageSizeNum < 1 || pageSizeNum > 100) return fail(ctx, '每页条数参数错误', 400);

    try {
      const result = await collectionService.getList(user.userId, { page: pageNum, pageSize: pageSizeNum });
      success(ctx, result);
    } catch (error) {
      fail(ctx, '获取收藏列表失败', 500);
    }
  },

  /**
   * POST /api/collection/add
   * 添加收藏
   */
  async add(ctx: Context) {
    const user = ctx.state.user as UserPayload;
    const { productId } = ctx.request.body as { productId?: number };

    if (!productId) return fail(ctx, '商品ID不能为空', 400);

    try {
      const result = await collectionService.add(user.userId, productId);
      success(ctx, result);
    } catch (error) {
      fail(ctx, '收藏失败', 500);
    }
  },

  /**
   * DELETE /api/collection/remove/:productId
   * 取消收藏
   */
  async remove(ctx: Context) {
    const user = ctx.state.user as UserPayload;
    const productId = parseInt(ctx.params.productId, 10);

    if (isNaN(productId)) return fail(ctx, '商品ID参数错误', 400);

    try {
      const result = await collectionService.remove(user.userId, productId);
      success(ctx, result);
    } catch (error) {
      fail(ctx, '取消收藏失败', 500);
    }
  },

  /**
   * POST /api/collection/remove-batch
   * 批量取消收藏
   */
  async removeBatch(ctx: Context) {
    const user = ctx.state.user as UserPayload;
    const { productIds } = ctx.request.body as { productIds?: number[] };

    if (!productIds || !Array.isArray(productIds) || productIds.length === 0) {
      return fail(ctx, '商品ID列表不能为空', 400);
    }

    try {
      const result = await collectionService.removeBatch(user.userId, productIds);
      success(ctx, result);
    } catch (error) {
      fail(ctx, '批量取消收藏失败', 500);
    }
  },

  /**
   * GET /api/collection/check/:productId
   * 检查是否已收藏
   */
  async check(ctx: Context) {
    const user = ctx.state.user as UserPayload;
    const productId = parseInt(ctx.params.productId, 10);

    if (isNaN(productId)) return fail(ctx, '商品ID参数错误', 400);

    try {
      const result = await collectionService.isCollected(user.userId, productId);
      success(ctx, result);
    } catch (error) {
      fail(ctx, '检查收藏状态失败', 500);
    }
  },
};
