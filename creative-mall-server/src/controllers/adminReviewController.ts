import { Context } from 'koa';
import { success, fail } from '../utils/response';
import { reviewService } from '../services/reviewService';

export const adminReviewController = {
  /**
   * GET /api/admin/reviews
   * 获取评论列表（管理员）
   */
  async getList(ctx: Context) {
    try {
      const { keyword = '', productId, userId, status, page = '1', pageSize = '20' } = ctx.query as any;
      const data = await reviewService.getReviewList({
        keyword,
        productId: productId ? parseInt(productId) : undefined,
        userId: userId ? parseInt(userId) : undefined,
        status: status !== undefined && status !== '' ? parseInt(status) : undefined,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      });
      success(ctx, data);
    } catch (error) {
      fail(ctx, error.message || '获取评论列表失败', 500);
    }
  },

  /**
   * GET /api/admin/reviews/:id
   * 获取评论详情（管理员）
   */
  async getDetail(ctx: Context) {
    const reviewId = parseInt(ctx.params.id);
    if (isNaN(reviewId)) {
      return fail(ctx, '无效的评论ID', 400);
    }

    try {
      const review = await reviewService.getReviewDetail(reviewId);
      if (!review) {
        return fail(ctx, '评论不存在', 404);
      }
      success(ctx, review);
    } catch (error) {
      fail(ctx, error.message || '获取评论详情失败', 500);
    }
  },

  /**
   * PUT /api/admin/reviews/:id/status
   * 更新评论状态（管理员功能）
   */
  async updateStatus(ctx: Context) {
    const reviewId = parseInt(ctx.params.id);
    if (isNaN(reviewId)) {
      return fail(ctx, '无效的评论ID', 400);
    }

    const { status } = ctx.request.body as { status: number };
    if (status === undefined) {
      return fail(ctx, '状态不能为空', 400);
    }

    try {
      const result = await reviewService.updateReviewStatus(reviewId, status);
      if (!result) {
        return fail(ctx, '更新评论状态失败', 400);
      }
      success(ctx, { message: '更新成功' });
    } catch (error) {
      fail(ctx, error.message || '更新评论状态失败', 500);
    }
  },

  /**
   * DELETE /api/admin/reviews/:id
   * 删除评论（管理员功能）
   */
  async delete(ctx: Context) {
    const reviewId = parseInt(ctx.params.id);
    if (isNaN(reviewId)) {
      return fail(ctx, '无效的评论ID', 400);
    }

    try {
      const result = await reviewService.deleteReview(reviewId, 0, true); // 0 表示系统操作，true 表示管理员权限
      if (!result) {
        return fail(ctx, '删除评论失败', 400);
      }
      success(ctx, { message: '删除成功' });
    } catch (error) {
      fail(ctx, error.message || '删除评论失败', 500);
    }
  },

  /**
   * POST /api/admin/reviews/batch-delete
   * 批量删除评论
   */
  async batchDelete(ctx: Context) {
    const { ids } = ctx.request.body as { ids: number[] };
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return fail(ctx, '请选择要删除的评论', 400);
    }

    try {
      // TODO: Implement batch delete in reviewService
      // For now, delete one by one
      for (const id of ids) {
        await reviewService.deleteReview(id, 0, true);
      }
      success(ctx, { message: '批量删除成功' });
    } catch (error) {
      fail(ctx, error.message || '批量删除失败', 500);
    }
  },
};
