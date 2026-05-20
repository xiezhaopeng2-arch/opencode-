import { Prisma } from '@prisma/client';
import { prisma } from '../utils/prisma';

export const groupBuyService = {
  // ==================== 拼团活动管理 ====================

  async getActivities(params: {
    title?: string;
    status?: string;
    page: number;
    pageSize: number;
  }) {
    const where: Prisma.GroupBuyActivityWhereInput = {};
    if (params.title) where.title = { contains: params.title };
    if (params.status) where.status = params.status;

    const [list, total] = await Promise.all([
      prisma.groupBuyActivity.findMany({
        where,
        include: {
          product: { select: { id: true, name: true, images: true, price: true, salePrice: true, stock: true } },
          orders: { select: { id: true, status: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
      }),
      prisma.groupBuyActivity.count({ where }),
    ]);

    return {
      list: list.map((a) => {
        const successOrders = a.orders.filter((o) => o.status === 'success').length;
        const totalGroups = new Set(a.orders.map((o) => (o as any).groupId)).size;
        return {
          id: a.id,
          title: a.title,
          productId: a.productId,
          productName: a.product?.name || '',
          productImage: a.product?.images || '',
          price: a.price,
          originalPrice: a.originalPrice,
          groupSize: a.groupSize,
          maxGroups: a.maxGroups,
          startTime: a.startTime.toISOString(),
          endTime: a.endTime.toISOString(),
          status: a.status,
          orderCount: a.orders.length,
          successCount: successOrders,
          groupCount: totalGroups,
          createdAt: a.createdAt.toISOString(),
          updatedAt: a.updatedAt.toISOString(),
        };
      }),
      pagination: {
        page: params.page,
        pageSize: params.pageSize,
        total,
        totalPages: Math.ceil(total / params.pageSize),
      },
    };
  },

  async getActivityById(id: number) {
    return prisma.groupBuyActivity.findUnique({
      where: { id },
      include: {
        product: { select: { id: true, name: true, images: true, price: true, salePrice: true } },
      },
    });
  },

  async createActivity(data: {
    title: string;
    productId: number;
    price: number;
    originalPrice: number;
    groupSize?: number;
    maxGroups?: number | null;
    startTime: string;
    endTime: string;
  }) {
    return prisma.groupBuyActivity.create({
      data: {
        title: data.title,
        productId: data.productId,
        price: data.price,
        originalPrice: data.originalPrice,
        groupSize: data.groupSize ?? 2,
        maxGroups: data.maxGroups ?? null,
        startTime: new Date(data.startTime),
        endTime: new Date(data.endTime),
        status: 'draft',
      },
    });
  },

  async updateActivity(
    id: number,
    data: {
      title?: string;
      price?: number;
      originalPrice?: number;
      groupSize?: number;
      maxGroups?: number | null;
      startTime?: string;
      endTime?: string;
      status?: string;
    }
  ) {
    const updateData: Prisma.GroupBuyActivityUpdateInput = { ...data };
    if (data.startTime !== undefined) {
      updateData.startTime = data.startTime ? new Date(data.startTime) : undefined;
    }
    if (data.endTime !== undefined) {
      updateData.endTime = data.endTime ? new Date(data.endTime) : undefined;
    }
    return prisma.groupBuyActivity.update({ where: { id }, data: updateData });
  },

  async deleteActivity(id: number) {
    const orderCount = await prisma.groupBuyOrder.count({ where: { activityId: id } });
    if (orderCount > 0) throw new Error('该拼团活动有关联订单，无法删除');
    return prisma.groupBuyActivity.delete({ where: { id } });
  },

  // ==================== 拼团订单管理 ====================

  async getOrders(params: {
    activityId?: number;
    groupId?: string;
    status?: string;
    page: number;
    pageSize: number;
  }) {
    const where: Prisma.GroupBuyOrderWhereInput = {};
    if (params.activityId) where.activityId = params.activityId;
    if (params.groupId) where.groupId = params.groupId;
    if (params.status) where.status = params.status;

    const [list, total] = await Promise.all([
      prisma.groupBuyOrder.findMany({
        where,
        include: {
          order: {
            select: { id: true, orderNo: true, userId: true, totalAmount: true, payAmount: true, status: true },
          },
          activity: { select: { id: true, title: true, groupSize: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
      }),
      prisma.groupBuyOrder.count({ where }),
    ]);

    // 统计每个团的参团人数
    const groups = new Map<string, number>();
    list.forEach((o) => {
      const count = groups.get(o.groupId) || 0;
      groups.set(o.groupId, count + 1);
    });

    return {
      list: list.map((o) => ({
        id: o.id,
        activityId: o.activityId,
        activityTitle: o.activity?.title || '',
        orderId: o.orderId,
        orderNo: o.order?.orderNo || '',
        groupId: o.groupId,
        groupSize: o.activity?.groupSize || 0,
        currentSize: groups.get(o.groupId) || 0,
        status: o.status,
        orderStatus: o.order?.status || 1,
        createdAt: o.createdAt.toISOString(),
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
   * 检查拼团是否成团
   * 达到拼团人数 -> 更新所有团员状态为 success
   */
  async checkGroupStatus(groupId: string) {
    const orders = await prisma.groupBuyOrder.findMany({
      where: { groupId },
      include: { activity: true },
    });

    if (orders.length === 0) throw new Error('拼团不存在');

    const activity = orders[0].activity;
    if (orders.length >= activity.groupSize) {
      // 成团：所有订单状态改为 success
      await prisma.groupBuyOrder.updateMany({
        where: { groupId, status: 'pending' },
        data: { status: 'success' },
      });
      return { success: true, currentSize: orders.length, groupSize: activity.groupSize };
    }

    return { success: false, currentSize: orders.length, groupSize: activity.groupSize };
  },
};
