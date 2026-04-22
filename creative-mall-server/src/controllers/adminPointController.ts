import { Context } from 'koa';
import { success, fail } from '../utils/response';
import { pointService } from '../services/pointService';

export const adminPointController = {
  /**
   * GET /api/admin/points/records
   * 获取所有用户积分流水（管理员）
   */
  async getRecords(ctx: Context) {
    try {
      const { page = '1', pageSize = '20', changeType, userId } = ctx.query as any;
      const query = {
        page: parseInt(page),
        pageSize: parseInt(pageSize),
        ...(changeType && { changeType }),
        ...(userId && { userId: parseInt(userId) })
      };
      const result = await pointService.getAllRecords(query);
      success(ctx, result);
    } catch (error) {
      fail(ctx, error.message || '获取积分流水失败', 500);
    }
  },

  /**
   * GET /api/admin/points/:userId/balance
   * 获取指定用户积分余额（管理员）
   */
  async getBalance(ctx: Context) {
    const userId = parseInt(ctx.params.userId);
    if (isNaN(userId)) {
      return fail(ctx, '无效的用户ID', 400);
    }

    try {
      const balance = await pointService.getBalance(userId);
      success(ctx, { balance });
    } catch (error) {
      fail(ctx, error.message || '获取积分余额失败', 500);
    }
  },

  /**
   * POST /api/admin/points/grant
   * 手动发放积分（管理员）
   */
  async grant(ctx: Context) {
    try {
      const { userId, points, changeType, description } = ctx.request.body as {
        userId: number;
        points: number;
        changeType: string;
        description?: string;
      };

      if (!userId || !points || !changeType) {
        return fail(ctx, '用户ID、积分数量和变更类型不能为空', 400);
      }

      await pointService.grantPoints({ userId, points, changeType, description: description || '' });
      success(ctx, null, '积分发放成功');
    } catch (error) {
      fail(ctx, error.message || '积分发放失败', 500);
    }
  },

  /**
   * GET /api/admin/points/stats
   * 获取积分统计（管理员）
   */
  async getStats(ctx: Context) {
    try {
      const { startDate, endDate } = ctx.query as any;
      const stats = await pointService.getStats({ startDate, endDate });
      success(ctx, stats);
    } catch (error) {
      fail(ctx, error.message || '获取积分统计失败', 500);
    }
  },
};
