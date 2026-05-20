import { Prisma } from '@prisma/client';
import { prisma } from '../utils/prisma';

export const memberLevelService = {
  /**
   * 获取会员等级列表（含分页）
   */
  async getLevels(params: {
    keyword?: string;
    status?: number;
    page: number;
    pageSize: number;
  }) {
    const where: Prisma.MemberLevelWhereInput = {};
    if (params.keyword) {
      where.name = { contains: params.keyword };
    }
    if (params.status !== undefined && params.status !== null) {
      where.status = params.status;
    }

    const [list, total] = await Promise.all([
      prisma.memberLevel.findMany({
        where,
        orderBy: { sort: 'asc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
      }),
      prisma.memberLevel.count({ where }),
    ]);

    return {
      list: list.map((level) => ({
        ...level,
        createdAt: level.createdAt.toISOString(),
        updatedAt: level.updatedAt.toISOString(),
      })),
      pagination: {
        page: params.page,
        pageSize: params.pageSize,
        total,
        totalPages: Math.ceil(total / params.pageSize),
      },
    };
  },

  /**
   * 获取启用的会员等级（下拉选择用）
   */
  async getActiveLevels() {
    const levels = await prisma.memberLevel.findMany({
      where: { status: 1 },
      orderBy: { sort: 'asc' },
      select: {
        id: true,
        name: true,
        discount: true,
      },
    });
    return levels;
  },

  /**
   * 创建会员等级
   */
  async createLevel(data: {
    name: string;
    discount: number;
    minPoints: number;
    maxPoints: number;
    benefits?: string;
    icon?: string;
    sort?: number;
    status?: number;
  }) {
    return prisma.memberLevel.create({
      data: {
        name: data.name,
        discount: data.discount ?? 100,
        minPoints: data.minPoints ?? 0,
        maxPoints: data.maxPoints ?? 0,
        benefits: data.benefits || null,
        icon: data.icon || null,
        sort: data.sort ?? 0,
        status: data.status ?? 1,
      },
    });
  },

  /**
   * 更新会员等级
   */
  async updateLevel(
    id: number,
    data: {
      name?: string;
      discount?: number;
      minPoints?: number;
      maxPoints?: number;
      benefits?: string;
      icon?: string;
      sort?: number;
      status?: number;
    }
  ) {
    return prisma.memberLevel.update({
      where: { id },
      data,
    });
  },

  /**
   * 删除会员等级
   */
  async deleteLevel(id: number) {
    return prisma.memberLevel.delete({
      where: { id },
    });
  },

  /**
   * 获取会员统计概览
   */
  async getMemberStats() {
    const [levelCount, activeLevelCount, userPointsSummary] = await Promise.all([
      prisma.memberLevel.count(),
      prisma.memberLevel.count({ where: { status: 1 } }),
      prisma.userPoints.aggregate({
        _avg: { totalPoints: true, availablePoints: true },
        _max: { totalPoints: true },
        _count: true,
      }),
    ]);

    return {
      levelCount,
      activeLevelCount,
      totalUsersWithPoints: userPointsSummary._count,
      avgTotalPoints: Math.round(userPointsSummary._avg.totalPoints || 0),
      avgAvailablePoints: Math.round(userPointsSummary._avg.availablePoints || 0),
      maxTotalPoints: userPointsSummary._max.totalPoints || 0,
    };
  },
};
