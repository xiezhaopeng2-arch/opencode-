import { Context } from 'koa';
import { pointService, PointsRecordQuery } from '../services/pointService';
import { success, fail } from '../utils/response';
import { UserPayload } from '../middlewares/auth';

export const pointController = {
  /**
   * GET /api/points/balance
   * 获取用户积分余额
   */
  async getBalance(ctx: Context) {
    const user = ctx.state.user as UserPayload;

    try {
      const balance = await pointService.getBalance(user.userId);
      success(ctx, { balance });
    } catch (error) {
      const message = error instanceof Error ? error.message : '获取积分余额失败';
      fail(ctx, message, 500);
    }
  },

  /**
   * GET /api/points/records
   * 获取积分流水（分页）
   */
  async getRecords(ctx: Context) {
    const user = ctx.state.user as UserPayload;
    const { page, pageSize, changeType, keyword } = ctx.query as {
      page?: string;
      pageSize?: string;
      changeType?: string;
      keyword?: string;
    };

    const pageNum = parseInt(page || '1', 10);
    const pageSizeNum = parseInt(pageSize || '20', 10);

    if (isNaN(pageNum) || pageNum < 1) {
      return fail(ctx, '页码参数错误', 400);
    }
    if (isNaN(pageSizeNum) || pageSizeNum < 1 || pageSizeNum > 100) {
      return fail(ctx, '每页条数参数错误', 400);
    }

    try {
      const query: PointsRecordQuery = {
        page: pageNum,
        pageSize: pageSizeNum,
      };
      if (changeType) {
        query.changeType = changeType;
      }
      if (keyword) {
        query.keyword = keyword;
      }

      const result = await pointService.getRecords(user.userId, query);
      success(ctx, result);
    } catch (error) {
      const message = error instanceof Error ? error.message : '获取积分流水失败';
      fail(ctx, message, 500);
    }
  },
};
