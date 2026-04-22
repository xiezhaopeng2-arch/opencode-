import { Context } from 'koa';
import { bannerService } from '../services/bannerService';
import { success, fail } from '../utils/response';

export const bannerController = {
  async getList(ctx: Context) {
    try {
      const { type } = ctx.query;

      const data = await bannerService.getBanners(
        type ? Number(type) : undefined
      );
      success(ctx, data);
    } catch (error) {
      console.error('Get banners error:', error);
      fail(ctx, '获取轮播图失败', 500);
    }
  },
};
