import { Context } from 'koa';
import { prisma } from '../../utils/prisma';
import { Prisma } from '@prisma/client';
import { success, fail } from '../../utils/response';

// 获取用户可用优惠券列表
export const getUserAvailableCoupons = async (ctx: Context) => {
  try {
    const userId = ctx.state.user?.userId;
    if (!userId) {
      return fail(ctx, '用户未登录', 401);
    }
    
    const now = new Date();
    
    // 获取用户可用优惠券列表（包含使用次数限制检查）
    const availableCoupons = await prisma.userCoupon.findMany({
      where: {
        userId,
        status: 'unused',
        coupon: {
          status: 'active',
          startTime: { lte: now },
          endTime: { gte: now },
        }
      },
      include: {
        coupon: true
      }
    });

    // 格式化返回数据
    const formattedCoupons = availableCoupons.map(uc => ({
      id: uc.id,
      couponId: uc.couponId,
      code: uc.coupon.code,
      name: uc.coupon.name,
      discountType: uc.coupon.discountType,
      discountValue: uc.coupon.discountValue,
      minAmount: uc.coupon.minAmount,
      startTime: uc.coupon.startTime,
      endTime: uc.coupon.endTime,
      acquiredTime: uc.acquiredTime
    }));

    success(ctx, formattedCoupons);
  } catch (error) {
    console.error('获取用户可用优惠券失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 验证优惠券是否可用
export const validateCoupon = async (ctx: Context) => {
  try {
    const userId = ctx.state.user?.userId;
    if (!userId) {
      return fail(ctx, '用户未登录', 401);
    }

    const { couponId, orderAmount } = ctx.request.body as {
      couponId: number;
      orderAmount: number;
    };

    if (!couponId || orderAmount === undefined) {
      return fail(ctx, '缺少必要参数', 400);
    }

    const now = new Date();
    
    // 查询用户优惠券
    const userCoupon = await prisma.userCoupon.findFirst({
      where: {
        couponId,
        userId,
        status: 'unused'
      },
      include: {
        coupon: true
      }
    });

    if (!userCoupon) {
      return success(ctx, {
        valid: false,
        message: '优惠券不存在或不可用'
      });
    }

    const coupon = userCoupon.coupon;

    // 检查优惠券状态
    if (coupon.status !== 'active') {
      return success(ctx, {
        valid: false,
        message: '优惠券已被禁用'
      });
    }

    // 检查有效期
    if (now < coupon.startTime || now > coupon.endTime) {
      return success(ctx, {
        valid: false,
        message: '优惠券已过期或尚未生效'
      });
    }

    // 检查最低消费额
    if (orderAmount < coupon.minAmount) {
      return success(ctx, {
        valid: false,
        message: `订单金额不满足最低消费额￥${coupon.minAmount}`
      });
    }
    
    // 检查使用次数限制
    if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
      return success(ctx, {
        valid: false,
        message: '优惠券已达到使用上限'
      });
    }

    // 计算折扣金额
    let discountAmount = 0;
    if (coupon.discountType === 'fixed') {
      discountAmount = Math.min(coupon.discountValue, orderAmount); // 固定金额不超过订单金额
    } else if (coupon.discountType === 'percentage') {
      discountAmount = orderAmount * (coupon.discountValue / 100);
    }

    success(ctx, {
      valid: true,
      discountAmount,
      message: '优惠券验证通过'
    });
  } catch (error) {
    console.error('验证优惠券失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 应用优惠券到订单
export const applyCouponToOrder = async (ctx: Context) => {
  try {
    const userId = ctx.state.user?.userId;
    if (!userId) {
      return fail(ctx, '用户未登录', 401);
    }

    const { orderId, couponId } = ctx.params;
    const orderIdNum = parseInt(orderId);
    const couponIdNum = parseInt(couponId);

    if (isNaN(orderIdNum) || isNaN(couponIdNum)) {
      return fail(ctx, '无效的订单ID或优惠券ID', 400);
    }

    // 查询订单
    const order = await prisma.order.findUnique({
      where: { id: orderIdNum }
    });

    if (!order) {
      return fail(ctx, '订单不存在', 404);
    }

    if (order.userId !== userId) {
      return fail(ctx, '无权操作此订单', 403);
    }

    // 查询用户优惠券
    const userCoupon = await prisma.userCoupon.findFirst({
      where: {
        couponId: couponIdNum,
        userId,
        status: 'unused'
      },
      include: {
        coupon: true
      }
    });

    if (!userCoupon) {
      return fail(ctx, '优惠券不存在或不可用', 404);
    }

    const coupon = userCoupon.coupon;
    const now = new Date();

    // 验证优惠券
    if (coupon.status !== 'active') {
      return fail(ctx, '优惠券已被禁用', 400);
    }

    if (now < coupon.startTime || now > coupon.endTime) {
      return fail(ctx, '优惠券已过期或尚未生效', 400);
    }

    if (order.originalAmount < coupon.minAmount) {
      return fail(ctx, `订单金额不满足最低消费额￥${coupon.minAmount}`, 400);
    }

    // 计算折扣金额
    let discountAmount = 0;
    if (coupon.discountType === 'fixed') {
      discountAmount = Math.min(coupon.discountValue, order.originalAmount);
    } else if (coupon.discountType === 'percentage') {
      discountAmount = order.originalAmount * (coupon.discountValue / 100);
    }

    // 更新订单
    await prisma.order.update({
      where: { id: orderIdNum },
      data: {
        couponId: couponIdNum,
        discountAmount,
        finalAmount: order.originalAmount - discountAmount
      }
    });

    // 更新优惠券状态
    await prisma.userCoupon.update({
      where: { id: userCoupon.id },
      data: {
        status: 'used',
        usedTime: now,
        orderId: orderIdNum
      }
    });

    // 更新优惠券使用次数
    await prisma.coupon.update({
      where: { id: couponIdNum },
      data: {
        usedCount: { increment: 1 }
      }
    });

    success(ctx, {
      discountAmount,
      finalAmount: order.originalAmount - discountAmount,
      message: '优惠券应用成功'
    });
  } catch (error) {
    console.error('应用优惠券失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 移除已应用的优惠券
export const removeCouponFromOrder = async (ctx: Context) => {
  try {
    const userId = ctx.state.user?.userId;
    if (!userId) {
      return fail(ctx, '用户未登录', 401);
    }

    const { orderId, couponId } = ctx.params;
    const orderIdNum = parseInt(orderId);
    const couponIdNum = parseInt(couponId);

    if (isNaN(orderIdNum) || isNaN(couponIdNum)) {
      return fail(ctx, '无效的订单ID或优惠券ID', 400);
    }

    // 查询订单
    const order = await prisma.order.findUnique({
      where: { id: orderIdNum }
    });

    if (!order) {
      return fail(ctx, '订单不存在', 404);
    }

    if (order.userId !== userId) {
      return fail(ctx, '无权操作此订单', 403);
    }

    if (order.couponId !== couponIdNum) {
      return fail(ctx, '订单未使用此优惠券', 400);
    }

    // 查询用户优惠券
    const userCoupon = await prisma.userCoupon.findFirst({
      where: {
        couponId: couponIdNum,
        userId,
        status: 'used',
        orderId: orderIdNum
      }
    });

    if (!userCoupon) {
      return fail(ctx, '优惠券记录不存在', 404);
    }

    // 更新订单
    await prisma.order.update({
      where: { id: orderIdNum },
      data: {
        couponId: null,
        discountAmount: 0,
        finalAmount: order.originalAmount
      }
    });

    // 恢复优惠券状态
    await prisma.userCoupon.update({
      where: { id: userCoupon.id },
      data: {
        status: 'unused',
        usedTime: null,
        orderId: null
      }
    });

    // 更新优惠券使用次数
    await prisma.coupon.update({
      where: { id: couponIdNum },
      data: {
        usedCount: { decrement: 1 }
      }
    });

    success(ctx, null, '优惠券移除成功');
  } catch (error) {
    console.error('移除优惠券失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 获取用户优惠券列表（管理员接口）
export const getUserCoupons = async (ctx: Context) => {
  try {
    const { page = 1, pageSize = 10, status, userId } = ctx.query as {
      page?: string;
      pageSize?: string;
      status?: string;
      userId?: string;
    };
    const skip = (Number(page) - 1) * Number(pageSize);
    const take = Number(pageSize);

    const where: Prisma.UserCouponWhereInput = {};
    if (status) {
      where.status = status;
    }
    if (userId) {
      where.userId = parseInt(userId);
    }

    const [userCoupons, total] = await Promise.all([
      prisma.userCoupon.findMany({
        where,
        skip,
        take,
        orderBy: { acquiredTime: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              nickname: true,
              phone: true
            }
          },
          coupon: {
            select: {
              id: true,
              name: true,
              discountType: true,
              discountValue: true,
              minAmount: true,
              startTime: true,
              endTime: true
            }
          }
        }
      }),
      prisma.userCoupon.count({ where })
    ]);

    success(ctx, {
      list: userCoupons,
      pagination: {
        total,
        page: Number(page),
        pageSize: take,
        totalPages: Math.ceil(total / take)
      }
    });
  } catch (error) {
    console.error('获取用户优惠券列表失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};