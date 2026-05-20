import { Context } from 'koa';
import { success, fail } from '../utils/response';
import { cartService } from '../services/cartService';

export const cartController = {
  async getCart(ctx: Context) {
    try {
      if (!ctx.state.user) {
        fail(ctx, '用户未登录', 401);
        return;
      }
      const userId = ctx.state.user.userId;
      const data = await cartService.getCart(userId);
      success(ctx, data);
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '操作失败');
    }
  },

  async addItem(ctx: Context) {
    try {
      if (!ctx.state.user) {
        fail(ctx, '用户未登录', 401);
        return;
      }
      const userId = ctx.state.user.userId;
      const { productId, skuId, quantity } = ctx.request.body as any;
      await cartService.addToCart(userId, productId, skuId, quantity);
      const data = await cartService.getCart(userId);
      success(ctx, data, '加入购物车成功');
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '操作失败');
    }
  },

  async updateQuantity(ctx: Context) {
    try {
      if (!ctx.state.user) {
        fail(ctx, '用户未登录', 401);
        return;
      }
      const userId = ctx.state.user.userId;
      const id = parseInt(ctx.params.id);
      const { quantity } = ctx.request.body as any;
      await cartService.updateQuantity(id, userId, quantity);
      const data = await cartService.getCart(userId);
      success(ctx, data);
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '操作失败');
    }
  },

  async remove(ctx: Context) {
    try {
      if (!ctx.state.user) {
        fail(ctx, '用户未登录', 401);
        return;
      }
      const userId = ctx.state.user.userId;
      const id = parseInt(ctx.params.id);
      await cartService.remove(id, userId);
      const data = await cartService.getCart(userId);
      success(ctx, data);
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '操作失败');
    }
  },

  async toggleSelect(ctx: Context) {
    try {
      if (!ctx.state.user) {
        fail(ctx, '用户未登录', 401);
        return;
      }
      const userId = ctx.state.user.userId;
      const id = parseInt(ctx.params.id);
      const { selected } = ctx.request.body as any;
      await cartService.toggleSelect(id, userId, selected);
      const data = await cartService.getCart(userId);
      success(ctx, data);
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '操作失败');
    }
  },

  async selectAll(ctx: Context) {
    try {
      if (!ctx.state.user) {
        fail(ctx, '用户未登录', 401);
        return;
      }
      const userId = ctx.state.user.userId;
      const { selected } = ctx.request.body as any;
      await cartService.selectAll(userId, selected);
      const data = await cartService.getCart(userId);
      success(ctx, data);
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '操作失败');
    }
  },

  async clearSelected(ctx: Context) {
    try {
      if (!ctx.state.user) {
        fail(ctx, '用户未登录', 401);
        return;
      }
      const userId = ctx.state.user.userId;
      await cartService.clearSelected(userId);
      const data = await cartService.getCart(userId);
      success(ctx, data);
    } catch (e: unknown) {
      fail(ctx, e instanceof Error ? e.message : '操作失败');
    }
  }
};
