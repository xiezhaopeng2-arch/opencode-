import { Context } from 'koa';
import { productService } from '../services/productService';
import { success, fail } from '../utils/response';

export const productController = {
  async getList(ctx: Context) {
    try {
      const { categoryId, keyword, page = 1, pageSize = 20, sort } = ctx.query;

      const data = await productService.getProducts({
        categoryId: categoryId ? Number(categoryId) : undefined,
        keyword: keyword as string | undefined,
        page: Number(page),
        pageSize: Number(pageSize),
        sort: sort as string | undefined,
      });

      success(ctx, data);
    } catch (error) {
      console.error('Get product list error:', error);
      fail(ctx, '获取商品列表失败', 500);
    }
  },

  async getDetail(ctx: Context) {
    try {
      const { id } = ctx.params;

      if (!id || isNaN(Number(id))) {
        fail(ctx, '商品ID无效', 400);
        return;
      }

      const data = await productService.getProductById(Number(id));
      success(ctx, data);
    } catch (error) {
      console.error('Get product detail error:', error);
      fail(ctx, '获取商品详情失败', 500);
    }
  },

  async getSkuList(ctx: Context) {
    try {
      const { id } = ctx.params;

      if (!id || isNaN(Number(id))) {
        fail(ctx, '商品ID无效', 400);
        return;
      }

      const data = await productService.getSkuList(Number(id));
      success(ctx, data);
    } catch (error) {
      console.error('Get SKU list error:', error);
      fail(ctx, '获取SKU列表失败', 500);
    }
  },

  async getRecommend(ctx: Context) {
    try {
      const { limit = 10 } = ctx.query;

      const data = await productService.getRecommendProducts(Number(limit));
      success(ctx, data);
    } catch (error) {
      console.error('Get recommend products error:', error);
      fail(ctx, '获取推荐商品失败', 500);
    }
  },

  async searchProducts(ctx: Context) {
    try {
      const { keyword, page = 1, pageSize = 10 } = ctx.query;

      if (!keyword || typeof keyword !== 'string' || keyword.trim() === '') {
        fail(ctx, '搜索关键词不能为空', 400);
        return;
      }

      const data = await productService.searchProducts({
        keyword: keyword.trim(),
        page: Number(page),
        pageSize: Number(pageSize),
      });

      success(ctx, data);
    } catch (error) {
      console.error('Search products error:', error);
      fail(ctx, '搜索商品失败', 500);
    }
  },
};
