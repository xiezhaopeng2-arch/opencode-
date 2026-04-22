import { Context } from 'koa';
import { success, fail } from '../utils/response';
import { userService } from '../services/userService';

export const adminUserController = {
  /**
   * GET /api/admin/users
   * 获取用户列表
   */
  async getList(ctx: Context) {
    try {
      const { keyword = '', page = '1', pageSize = '20' } = ctx.query as any;
      const data = await userService.getList({
        keyword,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      });
      success(ctx, data);
    } catch (error) {
      fail(ctx, error.message || '获取用户列表失败', 500);
    }
  },

  /**
   * GET /api/admin/users/:id
   * 获取用户详情
   */
  async getDetail(ctx: Context) {
    const userId = parseInt(ctx.params.id);
    if (isNaN(userId)) {
      return fail(ctx, '无效的用户ID', 400);
    }

    try {
      const user = await userService.getDetail(userId);
      if (!user) {
        return fail(ctx, '用户不存在', 404);
      }
      success(ctx, user);
    } catch (error) {
      fail(ctx, error.message || '获取用户详情失败', 500);
    }
  },
};
