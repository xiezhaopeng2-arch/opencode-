import { Context } from 'koa';
import { searchHistoryService } from '../services/searchHistoryService';
import { success, fail } from '../utils/response';

export const searchHistoryController = {
  async saveSearchHistory(ctx: Context) {
    try {
      // 获取当前用户ID（假设通过中间件已经验证并附加到ctx.state.user）
      const userId = ctx.state.user?.id;
      
      if (!userId) {
        // 未登录用户不保存搜索历史
        success(ctx, { message: '未登录用户不保存搜索历史' });
        return;
      }

      const body = ctx.request.body as any;
      const { keyword } = body;

      if (!keyword || typeof keyword !== 'string' || keyword.trim() === '') {
        fail(ctx, '搜索关键词不能为空', 400);
        return;
      }

      await searchHistoryService.saveSearchHistory({
        userId,
        keyword: keyword.trim(),
      });

      success(ctx, { message: '搜索历史保存成功' });
    } catch (error) {
      console.error('Save search history error:', error);
      fail(ctx, '保存搜索历史失败', 500);
    }
  },
};