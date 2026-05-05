import { Context } from 'koa';
import { success, fail } from '../utils/response';
import { productService } from '../services/productService';

export const adminProductController = {
  /**
   * GET /api/admin/products
   * 获取商品列表（管理端）
   */
  async list(ctx: Context) {
    try {
      const { keyword, status, categoryId, page = 1, pageSize = 10 } = ctx.query;

      const data = await productService.getAdminProductList({
        keyword: keyword as string | undefined,
        status: status !== undefined ? Number(status) : undefined,
        categoryId: categoryId ? Number(categoryId) : undefined,
        page: Number(page),
        pageSize: Number(pageSize),
      });

      success(ctx, data);
    } catch (error) {
      fail(ctx, error.message || '获取商品列表失败', 500);
    }
  },

  /**
   * POST /api/admin/products
   * 创建商品
   */
  async create(ctx: Context) {
    try {
      const product = await productService.create(ctx.request.body as any);
      success(ctx, product);
    } catch (error) {
      fail(ctx, error.message || '创建商品失败', 500);
    }
  },

  /**
   * PUT /api/admin/products/:id
   * 更新商品
   */
  async update(ctx: Context) {
    const id = parseInt(ctx.params.id);
    if (isNaN(id)) {
      return fail(ctx, '无效的商品ID', 400);
    }

    try {
      const product = await productService.update(id, ctx.request.body as any);
      if (!product) {
        return fail(ctx, '商品不存在', 404);
      }
      success(ctx, product);
    } catch (error) {
      fail(ctx, error.message || '更新商品失败', 500);
    }
  },

  /**
   * DELETE /api/admin/products/:id
   * 删除商品
   */
  async delete(ctx: Context) {
    const id = parseInt(ctx.params.id);
    if (isNaN(id)) {
      return fail(ctx, '无效的商品ID', 400);
    }

    try {
      const result = await productService.delete(id);
      if (!result) {
        return fail(ctx, '商品不存在', 404);
      }
      success(ctx, null);
    } catch (error) {
      fail(ctx, error.message || '删除商品失败', 500);
    }
  },

  /**
   * PUT /api/admin/products/:id/status
   * 更新商品状态
   */
  async updateStatus(ctx: Context) {
    const id = parseInt(ctx.params.id);
    if (isNaN(id)) {
      return fail(ctx, '无效的商品ID', 400);
    }

    const { status } = ctx.request.body as { status: number };
    if (status === undefined) {
      return fail(ctx, '状态不能为空', 400);
    }

    try {
      const product = await productService.updateStatus(id, status);
      if (!product) {
        return fail(ctx, '商品不存在', 404);
      }
      success(ctx, product);
    } catch (error) {
      fail(ctx, error.message || '更新商品状态失败', 500);
    }
  },
};
