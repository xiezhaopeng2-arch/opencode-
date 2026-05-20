import { Context } from 'koa';
import { prisma } from '../../utils/prisma';
import { Prisma } from '@prisma/client';
import { success, fail } from '../../utils/response';

// 获取积分规则列表
export const getPointsRuleList = async (ctx: Context) => {
  try {
    const { page = 1, pageSize = 10, ruleType, isActive } = ctx.query as {
      page?: string;
      pageSize?: string;
      ruleType?: string;
      isActive?: string;
    };
    const skip = (Number(page) - 1) * Number(pageSize);
    const take = Number(pageSize);

    const where: Prisma.PointsRuleWhereInput = {};
    if (ruleType) {
      where.ruleType = ruleType;
    }
    if (isActive !== undefined) {
      where.isActive = isActive === 'true';
    }

    const [rules, total] = await Promise.all([
      prisma.pointsRule.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' }
      }),
      prisma.pointsRule.count({ where })
    ]);

    success(ctx, {
      list: rules,
      pagination: {
        total,
        page: Number(page),
        pageSize: take,
        totalPages: Math.ceil(total / take)
      }
    });
  } catch (error) {
    console.error('获取积分规则列表失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 获取积分规则详情
export const getPointsRuleDetail = async (ctx: Context) => {
  try {
    const { id } = ctx.params;
    
    const rule = await prisma.pointsRule.findUnique({
      where: { id: parseInt(id) }
    });

    if (!rule) {
      return fail(ctx, '积分规则不存在', 404);
    }

    success(ctx, rule);
  } catch (error) {
    console.error('获取积分规则详情失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 创建积分规则
export const createPointsRule = async (ctx: Context) => {
  try {
    const { ruleType, pointsValue, description } = ctx.request.body as {
      ruleType: string;
      pointsValue: number;
      description?: string;
    };

    // 验证必填字段
    if (!ruleType || pointsValue === undefined) {
      return fail(ctx, '缺少必填字段', 400);
    }

    // 验证规则类型
    if (!['consume', 'signin', 'activity', 'other'].includes(ruleType)) {
      return fail(ctx, '无效的规则类型', 400);
    }

    const rule = await prisma.pointsRule.create({
      data: {
        ruleType,
        pointsValue,
        description,
        isActive: true
      }
    });

    success(ctx, rule, '积分规则创建成功');
  } catch (error) {
    console.error('创建积分规则失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 更新积分规则
export const updatePointsRule = async (ctx: Context) => {
  try {
    const { id } = ctx.params;
    const { ruleType, pointsValue, description, isActive } = ctx.request.body as {
      ruleType?: string;
      pointsValue?: number;
      description?: string;
      isActive?: boolean;
    };

    // 检查规则是否存在
    const existingRule = await prisma.pointsRule.findUnique({
      where: { id: parseInt(id) }
    });

    if (!existingRule) {
      return fail(ctx, '积分规则不存在', 404);
    }

    // 验证规则类型
    if (ruleType && !['consume', 'signin', 'activity', 'other'].includes(ruleType)) {
      return fail(ctx, '无效的规则类型', 400);
    }

    const updateData: Prisma.PointsRuleUpdateInput = {};
    if (ruleType) updateData.ruleType = ruleType;
    if (pointsValue !== undefined) updateData.pointsValue = pointsValue;
    if (description !== undefined) updateData.description = description;
    if (isActive !== undefined) updateData.isActive = isActive;

    const rule = await prisma.pointsRule.update({
      where: { id: parseInt(id) },
      data: updateData
    });

    success(ctx, rule, '积分规则更新成功');
  } catch (error) {
    console.error('更新积分规则失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 删除积分规则
export const deletePointsRule = async (ctx: Context) => {
  try {
    const { id } = ctx.params;

    // 检查规则是否存在
    const rule = await prisma.pointsRule.findUnique({
      where: { id: parseInt(id) }
    });

    if (!rule) {
      return fail(ctx, '积分规则不存在', 404);
    }

    await prisma.pointsRule.delete({
      where: { id: parseInt(id) }
    });

    success(ctx, null, '积分规则删除成功');
  } catch (error) {
    console.error('删除积分规则失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 获取用户积分信息
export const getUserPointsInfo = async (ctx: Context) => {
  try {
    const { userId } = ctx.params;
    
    const userPoints = await prisma.userPoints.findUnique({
      where: { userId: parseInt(userId) }
    });

    if (!userPoints) {
      // 如果用户没有积分记录，创建默认记录
      const newUserPoints = await prisma.userPoints.create({
        data: {
          userId: parseInt(userId),
          totalPoints: 0,
          availablePoints: 0,
          level: 1
        }
      });
      return success(ctx, newUserPoints);
    }

    success(ctx, userPoints);
  } catch (error) {
    console.error('获取用户积分信息失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 获取用户积分流水
export const getUserPointsRecords = async (ctx: Context) => {
  try {
    const { userId } = ctx.params;
    const { page = 1, pageSize = 10, type, changeType } = ctx.query as {
      page?: string;
      pageSize?: string;
      type?: string;
      changeType?: string;
    };
    const skip = (Number(page) - 1) * Number(pageSize);
    const take = Number(pageSize);

    const where: Prisma.PointsRecordWhereInput = { userId: parseInt(userId) };
    if (type) {
      where.type = parseInt(type);
    }
    if (changeType) {
      where.changeType = changeType;
    }

    const [records, total] = await Promise.all([
      prisma.pointsRecord.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' }
      }),
      prisma.pointsRecord.count({ where })
    ]);

    success(ctx, {
      list: records,
      pagination: {
        total,
        page: Number(page),
        pageSize: take,
        totalPages: Math.ceil(total / take)
      }
    });
  } catch (error) {
    console.error('获取用户积分流水失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 手动发放积分
export const grantPoints = async (ctx: Context) => {
  try {
    const { userId, points, changeType, description } = ctx.request.body as {
      userId: number;
      points: number;
      changeType: string;
      description?: string;
    };

    // 验证必填字段
    if (!userId || !points || !changeType) {
      return fail(ctx, '缺少必填字段', 400);
    }

    // 验证积分类型
    if (!['order', 'signin', 'activity', 'other'].includes(changeType)) {
      return fail(ctx, '无效的积分类型', 400);
    }

    // 检查用户是否存在
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return fail(ctx, '用户不存在', 404);
    }

    // 创建积分流水记录
    const pointsRecord = await prisma.pointsRecord.create({
      data: {
        userId,
        type: 1, // 收入
        points,
        changeType,
        remark: description
      }
    });

    // 更新用户积分
    await prisma.userPoints.upsert({
      where: { userId },
      update: {
        totalPoints: { increment: points },
        availablePoints: { increment: points }
      },
      create: {
        userId,
        totalPoints: points,
        availablePoints: points,
        level: 1
      }
    });

    // 更新用户表中的积分字段
    await prisma.user.update({
      where: { id: userId },
      data: {
        points: { increment: points }
      }
    });

    success(ctx, pointsRecord, '积分发放成功');
  } catch (error) {
    console.error('发放积分失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};

// 获取积分统计
export const getPointsStats = async (ctx: Context) => {
  try {
    const { startDate, endDate } = ctx.query as {
      startDate?: string;
      endDate?: string;
    };

    const where: Prisma.PointsRecordWhereInput = {};
    if (startDate && endDate) {
      where.createdAt = {
        gte: new Date(startDate),
        lte: new Date(endDate)
      };
    }

    const [totalUsers, totalPoints, totalIncome, totalExpense] = await Promise.all([
      prisma.userPoints.count(),
      prisma.userPoints.aggregate({
        _sum: {
          totalPoints: true,
          availablePoints: true
        }
      }),
      prisma.pointsRecord.aggregate({
        where: { ...where, type: 1 },
        _sum: { points: true }
      }),
      prisma.pointsRecord.aggregate({
        where: { ...where, type: 2 },
        _sum: { points: true }
      })
    ]);

    // 获取积分等级分布
    const levelDistribution = await prisma.userPoints.groupBy({
      by: ['level'],
      _count: true,
      orderBy: { level: 'asc' }
    });

    // 获取积分来源分布
    const sourceDistribution = await prisma.pointsRecord.groupBy({
      by: ['changeType'],
      where: { ...where, type: 1 },
      _sum: { points: true },
      _count: true
    });

    success(ctx, {
      totalUsers,
      totalPoints: totalPoints._sum.totalPoints || 0,
      availablePoints: totalPoints._sum.availablePoints || 0,
      totalIncome: totalIncome._sum.points || 0,
      totalExpense: totalExpense._sum.points || 0,
      levelDistribution,
      sourceDistribution
    });
  } catch (error) {
    console.error('获取积分统计失败:', error);
    fail(ctx, '服务器内部错误', 500);
  }
};