import { Context } from 'koa';
import { prisma } from '../../utils/prisma';
import { Prisma } from '@prisma/client';
import { success, fail } from '../../utils/response';

// 获取优惠券模板列表
export const getCouponTemplateList = async (ctx: Context) => {
  try {
    const { page = 1, pageSize = 10, status } = ctx.query as {
      page?: string;
      pageSize?: string;
      status?: string;
    };
    const skip = (Number(page) - 1) * Number(pageSize);
    const take = Number(pageSize);

    const where: Prisma.CouponTemplateWhereInput = {};
    if (status) {
      where.status = status;
    }

    const [templates, total] = await Promise.all([
      prisma.couponTemplate.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: { userCoupons: true }
          }
        }
      }),
      prisma.couponTemplate.count({ where })
    ]);

    success(ctx, {
      list: templates.map(t => ({
        ...t,
        usedCount: t._count.userCoupons
      })),
      pagination: {
        total,
        page: Number(page),
        pageSize: take,
        totalPages: Math.ceil(total / take)
      }
    });
  } catch (error) {
    console.error('获取优惠券模板列表失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 获取优惠券模板详情
export const getCouponTemplateDetail = async (ctx: Context) => {
  try {
    const { id } = ctx.params;
    
    const template = await prisma.couponTemplate.findUnique({
      where: { id: parseInt(id) },
      include: {
        _count: {
          select: { userCoupons: true }
        }
      }
    });

    if (!template) {
      return fail(ctx, '优惠券模板不存在', 404);
    }

    success(ctx, {
      ...template,
      usedCount: template._count.userCoupons
    });
  } catch (error) {
    console.error('获取优惠券模板详情失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 创建优惠券模板
export const createCouponTemplate = async (ctx: Context) => {
  try {
    const { name, type, value, minAmount, totalCount, startTime, endTime } = ctx.request.body as {
      name: string;
      type: string;
      value: number;
      minAmount?: number;
      totalCount: number;
      startTime: string;
      endTime: string;
    };

    // 验证必填字段
    if (!name || !type || !value || !totalCount || !startTime || !endTime) {
      return fail(ctx, '缺少必填字段', 400);
    }

    // 验证优惠券类型
    if (!['fixed', 'percentage'].includes(type)) {
      return fail(ctx, '优惠券类型无效', 400);
    }

    // 验证时间
    const start = new Date(startTime);
    const end = new Date(endTime);
    if (start >= end) {
      return fail(ctx, '结束时间必须晚于开始时间', 400);
    }

    const template = await prisma.couponTemplate.create({
      data: {
        name,
        type,
        value,
        minAmount: minAmount || 0,
        totalCount,
        startTime: start,
        endTime: end,
        status: 'active'
      }
    });

    success(ctx, template, '优惠券模板创建成功');
  } catch (error) {
    console.error('创建优惠券模板失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 更新优惠券模板
export const updateCouponTemplate = async (ctx: Context) => {
  try {
    const { id } = ctx.params;
    const { name, type, value, minAmount, totalCount, startTime, endTime, status } = ctx.request.body as {
      name?: string;
      type?: string;
      value?: number;
      minAmount?: number;
      totalCount?: number;
      startTime?: string;
      endTime?: string;
      status?: string;
    };

    // 检查模板是否存在
    const existingTemplate = await prisma.couponTemplate.findUnique({
      where: { id: parseInt(id) }
    });

    if (!existingTemplate) {
      return fail(ctx, '优惠券模板不存在', 404);
    }

    // 验证优惠券类型
    if (type && !['fixed', 'percentage'].includes(type)) {
      return fail(ctx, '优惠券类型无效', 400);
    }

    // 验证状态
    if (status && !['active', 'inactive', 'expired'].includes(status)) {
      return fail(ctx, '状态无效', 400);
    }

    const updateData: Prisma.CouponTemplateUpdateInput = {};
    if (name) updateData.name = name;
    if (type) updateData.type = type;
    if (value !== undefined) updateData.value = value;
    if (minAmount !== undefined) updateData.minAmount = minAmount;
    if (totalCount) updateData.totalCount = totalCount;
    if (startTime) updateData.startTime = new Date(startTime);
    if (endTime) updateData.endTime = new Date(endTime);
    if (status) updateData.status = status;

    const template = await prisma.couponTemplate.update({
      where: { id: parseInt(id) },
      data: updateData
    });

    success(ctx, template, '优惠券模板更新成功');
  } catch (error) {
    console.error('更新优惠券模板失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 删除优惠券模板
export const deleteCouponTemplate = async (ctx: Context) => {
  try {
    const { id } = ctx.params;

    // 检查模板是否存在
    const template = await prisma.couponTemplate.findUnique({
      where: { id: parseInt(id) }
    });

    if (!template) {
      return fail(ctx, '优惠券模板不存在', 404);
    }

    // 检查是否有用户已领取该优惠券
    const userCouponCount = await prisma.userCoupon.count({
      where: { templateId: parseInt(id) }
    });

    if (userCouponCount > 0) {
      return fail(ctx, '该优惠券模板已有用户领取，无法删除', 400);
    }

    await prisma.couponTemplate.delete({
      where: { id: parseInt(id) }
    });

    success(ctx, null, '优惠券模板删除成功');
  } catch (error) {
    console.error('删除优惠券模板失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 批量发放优惠券
export const batchGrantCoupons = async (ctx: Context) => {
  try {
    const { templateId, userIds, count = 1 } = ctx.request.body as {
      templateId: number;
      userIds: number[];
      count?: number;
    };

    // 验证必填字段
    if (!templateId || !userIds || userIds.length === 0) {
      return fail(ctx, '缺少必填字段', 400);
    }

    // 检查模板是否存在
    const template = await prisma.couponTemplate.findUnique({
      where: { id: templateId }
    });

    if (!template) {
      return fail(ctx, '优惠券模板不存在', 404);
    }

    // 检查剩余数量
    const remainingCount = template.totalCount - template.usedCount;
    if (remainingCount < userIds.length * count) {
      return fail(ctx, `优惠券剩余数量不足，当前剩余: ${remainingCount}`, 400);
    }

    const results = [];
    
    for (const userId of userIds) {
      for (let i = 0; i < count; i++) {
        const _couponCode = generateCouponCode();
        
        const userCoupon = await prisma.userCoupon.create({
          data: {
            userId,
            couponId: templateId, // 这里暂时使用templateId作为couponId，后续需要修改
            templateId,
            status: 'unused'
          }
        });

        results.push(userCoupon);
      }
    }

    // 更新已使用数量
    await prisma.couponTemplate.update({
      where: { id: templateId },
      data: {
        usedCount: {
          increment: userIds.length * count
        }
      }
    });

    success(ctx, results, `成功为 ${userIds.length} 个用户发放 ${userIds.length * count} 张优惠券`);
  } catch (error) {
    console.error('批量发放优惠券失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 获取优惠券使用统计
export const getCouponStats = async (ctx: Context) => {
  try {
    const { startDate, endDate } = ctx.query as {
      startDate?: string;
      endDate?: string;
    };

    const where: Prisma.CouponTemplateWhereInput = {};
    if (startDate && endDate) {
      where.createdAt = {
        gte: new Date(startDate),
        lte: new Date(endDate)
      };
    }

    const [totalTemplates, activeTemplates, totalUserCoupons, usedUserCoupons] = await Promise.all([
      prisma.couponTemplate.count(),
      prisma.couponTemplate.count({ where: { status: 'active' } }),
      prisma.userCoupon.count(),
      prisma.userCoupon.count({ where: { status: 'used' } })
    ]);

    // 获取最近7天的优惠券使用趋势
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const dailyUsage = await prisma.userCoupon.groupBy({
      by: ['status'],
      where: {
        acquiredDay: {
          gte: sevenDaysAgo
        }
      },
      _count: true
    });

    success(ctx, {
      totalTemplates,
      activeTemplates,
      totalUserCoupons,
      usedUserCoupons,
      usageRate: totalUserCoupons > 0 ? (usedUserCoupons / totalUserCoupons * 100).toFixed(2) : 0,
      dailyUsage
    });
  } catch (error) {
    console.error('获取优惠券使用统计失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 生成优惠券码
function generateCouponCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}