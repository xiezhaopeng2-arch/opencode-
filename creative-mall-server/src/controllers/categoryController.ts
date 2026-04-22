import { Context } from 'koa';
import { categoryService } from '../services/categoryService';
import { success, fail } from '../utils/response';

export const categoryController = {
  async getTree(ctx: Context) {
    try {
      const data = await categoryService.getCategoryTree();
      success(ctx, data);
    } catch (error) {
      console.error('Get category tree error:', error);
      fail(ctx, '获取分类树失败', 500);
    }
  },
};
