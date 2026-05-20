import { Context } from 'koa';
import { statService } from '../services/statService';
import { success, fail } from '../utils/response';

export const statController = {
  /**
   * GET /api/stats/dashboard
   * 获取Dashboard概览数据
   */
  async getDashboardOverview(ctx: Context) {
    try {
      const overview = await statService.getDashboardOverview();
      success(ctx, overview);
    } catch (error) {
      const message = error instanceof Error ? error.message : '获取Dashboard数据失败';
      fail(ctx, message, 500);
    }
  },

  /**
   * GET /api/stats/sales
   * 获取销售统计数据
   */
  async getSalesStats(ctx: Context) {
    try {
      const { startDate, endDate } = ctx.query;
      
      if (!startDate || !endDate) {
        return fail(ctx, '缺少日期参数', 400);
      }

      const start = new Date(startDate as string);
      const end = new Date(endDate as string);

      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        return fail(ctx, '日期格式错误', 400);
      }

      const stats = await statService.getSalesStats(start, end);
      success(ctx, stats);
    } catch (error) {
      const message = error instanceof Error ? error.message : '获取销售统计数据失败';
      fail(ctx, message, 500);
    }
  },

  /**
   * GET /api/stats/users
   * 获取用户统计数据
   */
  async getUserStats(ctx: Context) {
    try {
      const { startDate, endDate } = ctx.query;
      
      if (!startDate || !endDate) {
        return fail(ctx, '缺少日期参数', 400);
      }

      const start = new Date(startDate as string);
      const end = new Date(endDate as string);

      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        return fail(ctx, '日期格式错误', 400);
      }

      const stats = await statService.getUserStats(start, end);
      success(ctx, stats);
    } catch (error) {
      const message = error instanceof Error ? error.message : '获取用户统计数据失败';
      fail(ctx, message, 500);
    }
  },

  /**
   * GET /api/stats/products
   * 获取商品统计数据
   */
  async getProductStats(ctx: Context) {
    try {
      const { startDate, endDate } = ctx.query;
      
      if (!startDate || !endDate) {
        return fail(ctx, '缺少日期参数', 400);
      }

      const start = new Date(startDate as string);
      const end = new Date(endDate as string);

      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        return fail(ctx, '日期格式错误', 400);
      }

      const stats = await statService.getProductStats(start, end);
      success(ctx, stats);
    } catch (error) {
      const message = error instanceof Error ? error.message : '获取商品统计数据失败';
      fail(ctx, message, 500);
    }
  },

  /**
   * GET /api/stats/sales/detail
   * 获取销售详情（支持日期筛选，默认全部）
   */
  async getSalesDetail(ctx: Context) {
    try {
      const { date, startDate, endDate, granularity = 'day', page = 1, pageSize = 20 } = ctx.query;
      
      let queryStartDate: Date | undefined;
      let queryEndDate: Date | undefined;
      
      if (date) {
        // 单个日期筛选
        queryStartDate = new Date(date as string);
        queryStartDate.setHours(0, 0, 0, 0);
        queryEndDate = new Date(date as string);
        queryEndDate.setHours(23, 59, 59, 999);
      } else if (startDate && endDate) {
        // 日期范围筛选
        queryStartDate = new Date(startDate as string);
        queryStartDate.setHours(0, 0, 0, 0);
        queryEndDate = new Date(endDate as string);
        queryEndDate.setHours(23, 59, 59, 999);
      }
      
      const validGranularities = ['hour', 'day', 'month'];
      const gran = validGranularities.includes(granularity as string) ? granularity as 'hour' | 'day' | 'month' : 'day';
      
      const result = await statService.getSalesDetail(
        queryStartDate,
        queryEndDate,
        gran,
        Number(page),
        Number(pageSize)
      );
      success(ctx, result);
    } catch (error) {
      const message = error instanceof Error ? error.message : '获取销售详情失败';
      fail(ctx, message, 500);
    }
  },

  /**
   * POST /api/stats/calculate
   * 手动触发统计计算（管理员操作）
   */
  async triggerCalculation(ctx: Context) {
    try {
      const { date } = ctx.request.body as { date?: string };
      
      if (date) {
        // 计算指定日期的统计
        const targetDate = new Date(date);
        if (isNaN(targetDate.getTime())) {
          return fail(ctx, '日期格式错误', 400);
        }
        await statService.calculateDailyStats(targetDate);
        success(ctx, { message: `已计算 ${date} 的统计数据` });
      } else {
        // 计算昨日的统计
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        await statService.calculateDailyStats(yesterday);
        success(ctx, { message: '已计算昨日的统计数据' });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : '触发统计计算失败';
      fail(ctx, message, 500);
    }
  },
};