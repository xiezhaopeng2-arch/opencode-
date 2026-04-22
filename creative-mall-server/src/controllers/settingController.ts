import { Context } from 'koa';
import { settingService } from '../services/settingService';
import { success, fail } from '../utils/response';

export const settingController = {
  /**
   * GET /api/settings/all
   * 获取所有设置（按分组组织）
   */
  async getAll(ctx: Context) {
    try {
      const settings = await settingService.getAll();
      success(ctx, settings);
    } catch (error) {
      const message = error instanceof Error ? error.message : '获取设置失败';
      fail(ctx, message, 500);
    }
  },

  /**
   * GET /api/settings/:group
   * 获取指定分组的设置
   */
  async getByGroup(ctx: Context) {
    const { group } = ctx.params;

    if (!group) {
      return fail(ctx, '缺少分组参数', 400);
    }

    try {
      const settings = await settingService.getByGroup(group);
      success(ctx, settings);
    } catch (error) {
      const message = error instanceof Error ? error.message : '获取设置失败';
      fail(ctx, message, 500);
    }
  },

  /**
   * PUT /api/settings/:group
   * 批量保存指定分组的设置
   */
  async saveGroup(ctx: Context) {
    const { group } = ctx.params;
    const data = ctx.request.body as Record<string, any>;

    if (!group) {
      return fail(ctx, '缺少分组参数', 400);
    }

    if (!data || typeof data !== 'object') {
      return fail(ctx, '请求体格式错误', 400);
    }

    try {
      await settingService.saveGroup(group, data);
      success(ctx, null, '保存成功');
    } catch (error) {
      const message = error instanceof Error ? error.message : '保存设置失败';
      fail(ctx, message, 500);
    }
  },
};
