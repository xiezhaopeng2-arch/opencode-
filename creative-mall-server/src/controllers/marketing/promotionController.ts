import { Context } from 'koa';
import { prisma } from '../../utils/prisma';
import { Prisma } from '@prisma/client';
import { success, fail } from '../../utils/response';

// 获取促销活动列表
export const getPromotionList = async (ctx: Context) => {
  try {
    const { page = 1, pageSize = 10, status, type } = ctx.query as {
      page?: string;
      pageSize?: string;
      status?: string;
      type?: string;
    };
    const skip = (Number(page) - 1) * Number(pageSize);
    const take = Number(pageSize);

    const where: Prisma.PromotionWhereInput = {};
    if (status) {
      where.status = status;
    }
    if (type) {
      where.type = type;
    }

    const [promotions, total] = await Promise.all([
      prisma.promotion.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: { products: true }
          }
        }
      }),
      prisma.promotion.count({ where })
    ]);

    success(ctx, {
      list: promotions.map(p => ({
        ...p,
        productCount: p._count.products
      })),
      pagination: {
        total,
        page: Number(page),
        pageSize: take,
        totalPages: Math.ceil(total / take)
      }
    });
  } catch (error) {
    console.error('获取促销活动列表失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 获取促销活动详情
export const getPromotionDetail = async (ctx: Context) => {
  try {
    const { id } = ctx.params;
    
    const promotion = await prisma.promotion.findUnique({
      where: { id: parseInt(id) },
      include: {
        products: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                price: true,
                salePrice: true,
                images: true
              }
            }
          }
        },
        _count: {
          select: { products: true }
        }
      }
    });

    if (!promotion) {
      return fail(ctx, '促销活动不存在', 404);
    }

    success(ctx, {
      ...promotion,
      productCount: promotion._count.products
    });
  } catch (error) {
    console.error('获取促销活动详情失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 创建促销活动
export const createPromotion = async (ctx: Context) => {
  try {
    const { name, type, config, startTime, endTime } = ctx.request.body as {
      name: string;
      type: string;
      config: Prisma.InputJsonValue;
      startTime: string;
      endTime: string;
    };

    // 验证必填字段
    if (!name || !type || !config || !startTime || !endTime) {
      return fail(ctx, '缺少必填字段', 400);
    }

    // 验证活动类型
    if (!['discount', 'full_reduction'].includes(type)) {
      return fail(ctx, '无效的活动类型', 400);
    }

    // 验证活动配置
    const configObj = config as Record<string, number>;
    if (type === 'discount' && (!configObj.discountRate || configObj.discountRate <= 0 || configObj.discountRate >= 1)) {
      return fail(ctx, '折扣率必须在0-1之间', 400);
    }

    if (type === 'full_reduction' && (!configObj.fullAmount || !configObj.reduceAmount || configObj.reduceAmount <= 0)) {
      return fail(ctx, '满减金额必须大于0', 400);
    }

    // 验证时间
    const start = new Date(startTime);
    const end = new Date(endTime);
    if (start >= end) {
      return fail(ctx, '结束时间必须晚于开始时间', 400);
    }

    const promotion = await prisma.promotion.create({
      data: {
        name,
        type,
        config,
        startTime: start,
        endTime: end,
        status: 'draft'
      }
    });

    success(ctx, promotion, '促销活动创建成功');
  } catch (error) {
    console.error('创建促销活动失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 更新促销活动
export const updatePromotion = async (ctx: Context) => {
  try {
    const { id } = ctx.params;
    const { name, type, config, startTime, endTime, status } = ctx.request.body as {
      name?: string;
      type?: string;
      config?: Prisma.InputJsonValue;
      startTime?: string;
      endTime?: string;
      status?: string;
    };

    // 检查活动是否存在
    const existingPromotion = await prisma.promotion.findUnique({
      where: { id: parseInt(id) }
    });

    if (!existingPromotion) {
      return fail(ctx, '促销活动不存在', 404);
    }

    // 验证活动类型
    if (type && !['discount', 'full_reduction'].includes(type)) {
      return fail(ctx, '无效的活动类型', 400);
    }

    // 验证状态
    if (status && !['draft', 'active', 'ended'].includes(status)) {
      return fail(ctx, '状态无效', 400);
    }

    const updateData: Prisma.PromotionUpdateInput = {};
    if (name) updateData.name = name;
    if (type) updateData.type = type;
    if (config) updateData.config = config;
    if (startTime) updateData.startTime = new Date(startTime);
    if (endTime) updateData.endTime = new Date(endTime);
    if (status) updateData.status = status;

    const promotion = await prisma.promotion.update({
      where: { id: parseInt(id) },
      data: updateData
    });

    success(ctx, promotion, '促销活动更新成功');
  } catch (error) {
    console.error('更新促销活动失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 删除促销活动
export const deletePromotion = async (ctx: Context) => {
  try {
    const { id } = ctx.params;

    // 检查活动是否存在
    const promotion = await prisma.promotion.findUnique({
      where: { id: parseInt(id) }
    });

    if (!promotion) {
      return fail(ctx, '促销活动不存在', 404);
    }

    if (promotion.status === 'active') {
      return fail(ctx, '进行中的活动无法删除', 400);
    }

    // 删除活动商品关联
    await prisma.promotionProduct.deleteMany({
      where: { promotionId: parseInt(id) }
    });

    // 删除活动
    await prisma.promotion.delete({
      where: { id: parseInt(id) }
    });

    success(ctx, null, '促销活动删除成功');
  } catch (error) {
    console.error('删除促销活动失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 添加活动商品
export const addPromotionProducts = async (ctx: Context) => {
  try {
    const { id } = ctx.params;
    const { productIds } = ctx.request.body as {
      productIds: number[];
    };

    // 验证必填字段
    if (!productIds || productIds.length === 0) {
      return fail(ctx, '商品ID列表不能为空', 400);
    }

    // 检查活动是否存在
    const promotion = await prisma.promotion.findUnique({
      where: { id: parseInt(id) }
    });

    if (!promotion) {
      return fail(ctx, '促销活动不存在', 404);
    }

    // 检查商品是否存在
    const products = await prisma.product.findMany({
      where: {
        id: { in: productIds }
      }
    });

    if (products.length !== productIds.length) {
      return fail(ctx, '部分商品不存在', 400);
    }

    // 创建活动商品关联
    const promotionProducts = await Promise.all(
      productIds.map((productId: number) =>
        prisma.promotionProduct.upsert({
          where: {
            promotionId_productId: {
              promotionId: parseInt(id),
              productId
            }
          },
          update: {},
          create: {
            promotionId: parseInt(id),
            productId
          }
        })
      )
    );

    success(ctx, promotionProducts, '活动商品添加成功');
  } catch (error) {
    console.error('添加活动商品失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 移除活动商品
export const removePromotionProduct = async (ctx: Context) => {
  try {
    const { id, productId } = ctx.params;

    await prisma.promotionProduct.delete({
      where: {
        promotionId_productId: {
          promotionId: parseInt(id),
          productId: parseInt(productId)
        }
      }
    });

    success(ctx, null, '活动商品移除成功');
  } catch (error) {
    console.error('移除活动商品失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 获取当前有效的促销活动（用户端）
export const getActivePromotions = async (ctx: Context) => {
  try {
    const now = new Date();
    
    const promotions = await prisma.promotion.findMany({
      where: {
        status: 'active',
        startTime: { lte: now },
        endTime: { gte: now }
      },
      include: {
        products: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                price: true,
                salePrice: true,
                images: true
              }
            }
          }
        }
      },
      orderBy: { startTime: 'desc' }
    });

    success(ctx, promotions);
  } catch (error) {
    console.error('获取当前促销活动失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 获取活动统计
export const getPromotionStats = async (ctx: Context) => {
  try {
    const { startDate, endDate } = ctx.query as {
      startDate?: string;
      endDate?: string;
    };

    const where: Prisma.PromotionWhereInput = {};
    if (startDate && endDate) {
      where.createdAt = {
        gte: new Date(startDate),
        lte: new Date(endDate)
      };
    }

    const [totalPromotions, activePromotions, draftPromotions, endedPromotions] = await Promise.all([
      prisma.promotion.count({ where }),
      prisma.promotion.count({ where: { ...where, status: 'active' } }),
      prisma.promotion.count({ where: { ...where, status: 'draft' } }),
      prisma.promotion.count({ where: { ...where, status: 'ended' } })
    ]);

    // 获取活动类型分布
    const typeDistribution = await prisma.promotion.groupBy({
      by: ['type'],
      where,
      _count: true
    });

    success(ctx, {
      totalPromotions,
      activePromotions,
      draftPromotions,
      endedPromotions,
      typeDistribution
    });
  } catch (error) {
    console.error('获取活动统计失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};