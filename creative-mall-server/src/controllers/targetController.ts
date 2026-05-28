import { Context } from 'koa';
import { targetService } from '../services/targetService';
import { success, fail } from '../utils/response';

export const targetController = {
  async getTargets(ctx: Context) {
    try {
      const { year, month } = ctx.query;
      const targets = await targetService.getTargets(
        year ? Number(year) : undefined,
        month ? Number(month) : undefined
      );
      success(ctx, targets);
    } catch (error) {
      const message = error instanceof Error ? error.message : '获取目标配置失败';
      fail(ctx, message, 500);
    }
  },

  async createOrUpdateTarget(ctx: Context) {
    try {
      const data = ctx.request.body as {
        year: number;
        month: number;
        salesTarget: number;
        orderTarget: number;
        avgOrderTarget: number;
        refundRateCap: number;
        marginFloor: number;
      };

      if (!data.year || !data.month) {
        return fail(ctx, '缺少年份或月份参数', 400);
      }

      if (data.salesTarget !== undefined && data.salesTarget < 0) {
        return fail(ctx, '销售额目标不能为负数', 400);
      }
      if (data.orderTarget !== undefined && data.orderTarget < 0) {
        return fail(ctx, '订单数目标不能为负数', 400);
      }

      const result = await targetService.upsertTarget({
        year: data.year,
        month: data.month,
        salesTarget: data.salesTarget ?? 0,
        orderTarget: data.orderTarget ?? 0,
        avgOrderTarget: data.avgOrderTarget ?? 0,
        refundRateCap: data.refundRateCap ?? 0,
        marginFloor: data.marginFloor ?? 0,
      });

      success(ctx, result);
    } catch (error) {
      const message = error instanceof Error ? error.message : '保存目标配置失败';
      fail(ctx, message, 500);
    }
  },

  async deleteTarget(ctx: Context) {
    try {
      const { id } = ctx.params;
      if (!id) {
        return fail(ctx, '缺少目标ID', 400);
      }

      await targetService.deleteTarget(Number(id));
      success(ctx, { message: '删除成功' });
    } catch (error) {
      const message = error instanceof Error ? error.message : '删除目标配置失败';
      fail(ctx, message, 500);
    }
  },

  async getTargetByYearMonth(ctx: Context) {
    try {
      const { year, month } = ctx.query;
      if (!year || !month) {
        return fail(ctx, '缺少年份或月份参数', 400);
      }

      const target = await targetService.getTargetByYearMonth(
        Number(year),
        Number(month)
      );
      success(ctx, target);
    } catch (error) {
      const message = error instanceof Error ? error.message : '获取目标配置失败';
      fail(ctx, message, 500);
    }
  },
};