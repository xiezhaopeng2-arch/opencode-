import { Context } from 'koa';
import { pointService } from '../services/pointService';
import { success, fail } from '../utils/response';

// 获取可兑换的优惠券列表
export const getExchangeableCoupons = async (ctx: Context) => {
  try {
    const result = await pointService.getExchangeableCoupons();
    
    success(ctx, result);
  } catch (error) {
    console.error('获取可兑换优惠券列表失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 积分兑换优惠券
export const exchangeCoupon = async (ctx: Context) => {
  try {
    const { couponId } = ctx.request.body as { couponId: number };
    const userId = ctx.state.user?.id; // 从JWT中获取用户ID

    if (!userId) {
      return fail(ctx, '用户未认证', 401);
    }

    if (!couponId) {
      return fail(ctx, '缺少优惠券ID', 400);
    }

    const result = await pointService.exchangeCoupon(userId, couponId);

    if (result.success) {
      success(ctx, {
        success: true,
        message: result.message,
        userCouponId: result.userCouponId,
      });
    } else {
      fail(ctx, result.message, 400);
    }
  } catch (error) {
    console.error('积分兑换优惠券失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 获取用户积分兑换记录
export const getExchangeRecords = async (ctx: Context) => {
  try {
    const userId = ctx.state.user?.id; // 从JWT中获取用户ID
    if (!userId) {
      return fail(ctx, '用户未认证', 401);
    }

    const { page = 1, pageSize = 10 } = ctx.query as {
      page?: number;
      pageSize?: number;
    };
    
    const result = await pointService.getExchangeRecords(userId, {
      page: Number(page),
      pageSize: Number(pageSize),
    });

    success(ctx, result);
  } catch (error) {
    console.error('获取积分兑换记录失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};