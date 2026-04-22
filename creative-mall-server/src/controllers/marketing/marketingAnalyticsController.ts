import { Context } from 'koa';
import { PrismaClient } from '@prisma/client';
import { success, fail } from '../../utils/response';

const prisma = new PrismaClient();

// 获取营销概览数据
export const getMarketingOverview = async (ctx: Context) => {
  try {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

    // 获取今日数据
    const [todayOrders, todayUsers, todayRevenue] = await Promise.all([
      prisma.order.count({
        where: {
          createdAt: { gte: today },
          status: { notIn: [5, 7] } // 排除已取消和已退款
        }
      }),
      prisma.user.count({
        where: {
          createdAt: { gte: today }
        }
      }),
      prisma.order.aggregate({
        where: {
          createdAt: { gte: today },
          status: { notIn: [5, 7] }
        },
        _sum: {
          payAmount: true
        }
      })
    ]);

    // 获取昨日数据
    const [yesterdayOrders, yesterdayUsers, yesterdayRevenue] = await Promise.all([
      prisma.order.count({
        where: {
          createdAt: { gte: yesterday, lt: today },
          status: { notIn: [5, 7] }
        }
      }),
      prisma.user.count({
        where: {
          createdAt: { gte: yesterday, lt: today }
        }
      }),
      prisma.order.aggregate({
        where: {
          createdAt: { gte: yesterday, lt: today },
          status: { notIn: [5, 7] }
        },
        _sum: {
          payAmount: true
        }
      })
    ]);

    // 获取营销工具使用情况
    const [totalCoupons, usedCoupons, totalPoints, activePromotions] = await Promise.all([
      prisma.userCoupon.count(),
      prisma.userCoupon.count({ where: { status: 'used' } }),
      prisma.pointsRecord.aggregate({
        where: { type: 1 }, // 收入类型
        _sum: { points: true }
      }),
      prisma.promotion.count({ where: { status: 'active' } })
    ]);

    // 计算环比
    const orderGrowth = yesterdayOrders > 0 ? 
      ((todayOrders - yesterdayOrders) / yesterdayOrders * 100).toFixed(2) : '0';
    const userGrowth = yesterdayUsers > 0 ? 
      ((todayUsers - yesterdayUsers) / yesterdayUsers * 100).toFixed(2) : '0';
    const revenueGrowth = (yesterdayRevenue._sum.payAmount || 0) > 0 ? 
      (((todayRevenue._sum.payAmount || 0) - (yesterdayRevenue._sum.payAmount || 0)) / 
      (yesterdayRevenue._sum.payAmount || 0) * 100).toFixed(2) : '0';

    success(ctx, {
      today: {
        orders: todayOrders,
        users: todayUsers,
        revenue: todayRevenue._sum.payAmount || 0
      },
      yesterday: {
        orders: yesterdayOrders,
        users: yesterdayUsers,
        revenue: yesterdayRevenue._sum.payAmount || 0
      },
      growth: {
        orders: parseFloat(orderGrowth),
        users: parseFloat(userGrowth),
        revenue: parseFloat(revenueGrowth)
      },
      marketing: {
        totalCoupons,
        usedCoupons,
        couponUsageRate: totalCoupons > 0 ? (usedCoupons / totalCoupons * 100).toFixed(2) : 0,
        totalPoints: totalPoints._sum.points || 0,
        activePromotions
      }
    });
  } catch (error) {
    console.error('获取营销概览失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 获取优惠券分析数据
export const getCouponAnalytics = async (ctx: Context) => {
  try {
    const { startDate, endDate } = ctx.query as {
      startDate?: string;
      endDate?: string;
    };
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate) : new Date();

    // 获取优惠券使用趋势（按天）
    const dailyUsage = await prisma.$queryRaw`
      SELECT 
        DATE(acquiredTime) as date,
        COUNT(*) as total,
        SUM(CASE WHEN status = 'used' THEN 1 ELSE 0 END) as used,
        SUM(CASE WHEN status = 'expired' THEN 1 ELSE 0 END) as expired
      FROM UserCoupon 
      WHERE acquiredTime >= ${start} AND acquiredTime <= ${end}
      GROUP BY DATE(acquiredTime)
      ORDER BY date
    `;

    // 获取优惠券类型分布
    const typeDistribution = await prisma.userCoupon.groupBy({
      by: ['status'],
      where: {
        acquiredTime: { gte: start, lte: end }
      },
      _count: true
    });

    // 获取热门优惠券TOP10
    const topCoupons = await prisma.userCoupon.groupBy({
      by: ['couponId'],
      where: {
        acquiredTime: { gte: start, lte: end }
      },
      _count: true,
      orderBy: {
        _count: {
          couponId: 'desc'
        }
      },
      take: 10
    });

    // 获取优惠券详情
    const couponDetails = await Promise.all(
      topCoupons.map(async (item) => {
        const coupon = await prisma.coupon.findUnique({
          where: { id: item.couponId },
          select: {
            id: true,
            name: true,
            discountType: true,
            discountValue: true,
            minAmount: true
          }
        });
        return {
          ...coupon,
          usageCount: item._count
        };
      })
    );

    success(ctx, {
      dailyUsage,
      typeDistribution,
      topCoupons: couponDetails
    });
  } catch (error) {
    console.error('获取优惠券分析失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 获取积分分析数据
export const getPointsAnalytics = async (ctx: Context) => {
  try {
    const { startDate, endDate } = ctx.query as {
      startDate?: string;
      endDate?: string;
    };
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate) : new Date();

    // 获取积分收支趋势（按天）
    const dailyTrend = await prisma.$queryRaw`
      SELECT 
        DATE(createdAt) as date,
        SUM(CASE WHEN type = 1 THEN points ELSE 0 END) as income,
        SUM(CASE WHEN type = 2 THEN points ELSE 0 END) as expense
      FROM PointsRecord 
      WHERE createdAt >= ${start} AND createdAt <= ${end}
      GROUP BY DATE(createdAt)
      ORDER BY date
    `;

    // 获取积分来源分布
    const sourceDistribution = await prisma.pointsRecord.groupBy({
      by: ['changeType'],
      where: {
        createdAt: { gte: start, lte: end },
        type: 1 // 只统计收入
      },
      _sum: {
        points: true
      },
      _count: true
    });

    // 获取积分消耗分布
    const expenseDistribution = await prisma.pointsRecord.groupBy({
      by: ['changeType'],
      where: {
        createdAt: { gte: start, lte: end },
        type: 2 // 只统计支出
      },
      _sum: {
        points: true
      },
      _count: true
    });

    // 获取积分等级分布
    const levelDistribution = await prisma.userPoints.groupBy({
      by: ['level'],
      _count: true
    });

    // 获取积分总量统计
    const pointsStats = await prisma.userPoints.aggregate({
      _sum: {
        totalPoints: true,
        availablePoints: true
      },
      _avg: {
        totalPoints: true,
        availablePoints: true
      },
      _count: true
    });

    success(ctx, {
      dailyTrend,
      sourceDistribution,
      expenseDistribution,
      levelDistribution,
      pointsStats: {
        totalPoints: pointsStats._sum.totalPoints || 0,
        availablePoints: pointsStats._sum.availablePoints || 0,
        avgPoints: pointsStats._avg.totalPoints || 0,
        userCount: pointsStats._count
      }
    });
  } catch (error) {
    console.error('获取积分分析失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 获取活动分析数据
export const getPromotionAnalytics = async (ctx: Context) => {
  try {
    const { startDate, endDate } = ctx.query as {
      startDate?: string;
      endDate?: string;
    };
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate) : new Date();

    // 获取活动效果统计
    const promotionStats = await prisma.promotion.findMany({
      where: {
        createdAt: { gte: start, lte: end }
      },
      include: {
        _count: {
          select: { products: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    // 获取活动类型分布
    const typeDistribution = await prisma.promotion.groupBy({
      by: ['type'],
      where: {
        createdAt: { gte: start, lte: end }
      },
      _count: true
    });

    // 获取活动状态分布
    const statusDistribution = await prisma.promotion.groupBy({
      by: ['status'],
      where: {
        createdAt: { gte: start, lte: end }
      },
      _count: true
    });

    // 获取活动商品销售统计
    const promotionProductSales = await prisma.$queryRaw`
      SELECT 
        p.id as promotionId,
        p.name as promotionName,
        p.type as promotionType,
        COUNT(DISTINCT oi.productId) as productCount,
        SUM(oi.quantity) as totalQuantity,
        SUM(oi.totalPrice) as totalSales
      FROM Promotion p
      LEFT JOIN PromotionProduct pp ON p.id = pp.promotionId
      LEFT JOIN OrderItem oi ON pp.productId = oi.productId
      LEFT JOIN \`Order\` o ON oi.orderId = o.id
      WHERE p.createdAt >= ${start} AND p.createdAt <= ${end}
        AND o.status NOT IN (5, 7)
      GROUP BY p.id, p.name, p.type
      ORDER BY totalSales DESC
    `;

    success(ctx, {
      promotionStats,
      typeDistribution,
      statusDistribution,
      promotionProductSales
    });
  } catch (error) {
    console.error('获取活动分析失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 获取用户画像分析
export const getUserProfileAnalytics = async (ctx: Context) => {
  try {
    // 获取用户消费等级分布
    const consumptionLevels = await prisma.$queryRaw`
      SELECT 
        CASE 
          WHEN totalAmount < 100 THEN '0-100元'
          WHEN totalAmount < 500 THEN '100-500元'
          WHEN totalAmount < 1000 THEN '500-1000元'
          WHEN totalAmount < 5000 THEN '1000-5000元'
          ELSE '5000元以上'
        END as level,
        COUNT(*) as count
      FROM (
        SELECT userId, SUM(payAmount) as totalAmount
        FROM \`Order\`
        WHERE status NOT IN (5, 7)
        GROUP BY userId
      ) as user_orders
      GROUP BY level
      ORDER BY 
        CASE level
          WHEN '0-100元' THEN 1
          WHEN '100-500元' THEN 2
          WHEN '500-1000元' THEN 3
          WHEN '1000-5000元' THEN 4
          ELSE 5
        END
    `;

    // 获取用户活跃度分布
    const activityLevels = await prisma.$queryRaw`
      SELECT 
        CASE 
          WHEN orderCount = 0 THEN '未下单'
          WHEN orderCount = 1 THEN '1单'
          WHEN orderCount <= 3 THEN '2-3单'
          WHEN orderCount <= 10 THEN '4-10单'
          ELSE '10单以上'
        END as level,
        COUNT(*) as count
      FROM (
        SELECT userId, COUNT(*) as orderCount
        FROM \`Order\`
        WHERE status NOT IN (5, 7)
        GROUP BY userId
      ) as user_orders
      GROUP BY level
      ORDER BY 
        CASE level
          WHEN '未下单' THEN 1
          WHEN '1单' THEN 2
          WHEN '2-3单' THEN 3
          WHEN '4-10单' THEN 4
          ELSE 5
        END
    `;

    // 获取用户积分等级分布
    const pointsLevels = await prisma.userPoints.groupBy({
      by: ['level'],
      _count: true,
      orderBy: { level: 'asc' }
    });

    // 获取用户优惠券使用情况
    const couponUsage = await prisma.$queryRaw`
      SELECT 
        CASE 
          WHEN usedCount = 0 THEN '未使用'
          WHEN usedCount = 1 THEN '1张'
          WHEN usedCount <= 3 THEN '2-3张'
          ELSE '3张以上'
        END as level,
        COUNT(*) as count
      FROM (
        SELECT userId, COUNT(*) as usedCount
        FROM UserCoupon
        WHERE status = 'used'
        GROUP BY userId
      ) as user_coupons
      GROUP BY level
      ORDER BY 
        CASE level
          WHEN '未使用' THEN 1
          WHEN '1张' THEN 2
          WHEN '2-3张' THEN 3
          ELSE 4
        END
    `;

    // 获取用户注册时间分布
    const registrationTrend = await prisma.$queryRaw`
      SELECT 
        DATE(createdAt) as date,
        COUNT(*) as count
      FROM User
      WHERE createdAt >= DATE_SUB(NOW(), INTERVAL 30 DAY)
      GROUP BY DATE(createdAt)
      ORDER BY date
    `;

    success(ctx, {
      consumptionLevels,
      activityLevels,
      pointsLevels,
      couponUsage,
      registrationTrend
    });
  } catch (error) {
    console.error('获取用户画像分析失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 导出营销数据
export const exportMarketingData = async (ctx: Context) => {
  try {
    const { type, startDate, endDate } = ctx.query as {
      type?: string;
      startDate?: string;
      endDate?: string;
    };
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate) : new Date();

    let data: any = {};

    switch (type) {
      case 'coupon':
        data = await prisma.userCoupon.findMany({
          where: {
            acquiredTime: { gte: start, lte: end }
          },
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
                discountValue: true
              }
            }
          },
          orderBy: { acquiredTime: 'desc' }
        });
        break;

      case 'points':
        data = await prisma.pointsRecord.findMany({
          where: {
            createdAt: { gte: start, lte: end }
          },
          include: {
            user: {
              select: {
                id: true,
                nickname: true,
                phone: true
              }
            }
          },
          orderBy: { createdAt: 'desc' }
        });
        break;

      case 'promotion':
        data = await prisma.promotion.findMany({
          where: {
            createdAt: { gte: start, lte: end }
          },
          include: {
            _count: {
              select: { products: true }
            }
          },
          orderBy: { createdAt: 'desc' }
        });
        break;

      default:
        return fail(ctx, '无效的导出类型', 400);
    }

    success(ctx, {
      data,
      exportTime: new Date().toISOString()
    });
  } catch (error) {
    console.error('导出营销数据失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};