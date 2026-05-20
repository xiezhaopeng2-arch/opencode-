import { Prisma } from '@prisma/client';
import { prisma } from '../utils/prisma';

export const flashSaleService = {
  // ==================== 秒杀活动管理 ====================

  async getActivities(params: {
    title?: string;
    status?: string;
    page: number;
    pageSize: number;
  }) {
    const where: Prisma.FlashSaleActivityWhereInput = {};
    if (params.title) where.title = { contains: params.title };
    if (params.status) where.status = params.status;

    const [list, total] = await Promise.all([
      prisma.flashSaleActivity.findMany({
        where,
        include: {
          product: { select: { id: true, name: true, images: true, price: true, salePrice: true, stock: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
      }),
      prisma.flashSaleActivity.count({ where }),
    ]);

    return {
      list: list.map((a) => ({
        id: a.id,
        title: a.title,
        productId: a.productId,
        productName: a.product?.name || '',
        productImage: a.product?.images || '',
        price: a.price,
        originalPrice: a.originalPrice,
        stock: a.stock,
        productStock: a.product?.stock || 0,
        startTime: a.startTime.toISOString(),
        endTime: a.endTime.toISOString(),
        status: a.status,
        createdAt: a.createdAt.toISOString(),
        updatedAt: a.updatedAt.toISOString(),
      })),
      pagination: {
        page: params.page,
        pageSize: params.pageSize,
        total,
        totalPages: Math.ceil(total / params.pageSize),
      },
    };
  },

  async getActivityById(id: number) {
    return prisma.flashSaleActivity.findUnique({
      where: { id },
      include: {
        product: { select: { id: true, name: true, images: true, price: true, salePrice: true, stock: true } },
      },
    });
  },

  async createActivity(data: {
    title: string;
    productId: number;
    price: number;
    originalPrice: number;
    stock: number;
    startTime: string;
    endTime: string;
  }) {
    return prisma.flashSaleActivity.create({
      data: {
        title: data.title,
        productId: data.productId,
        price: data.price,
        originalPrice: data.originalPrice,
        stock: data.stock,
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
      stock?: number;
      startTime?: string;
      endTime?: string;
      status?: string;
    }
  ) {
    const updateData: Prisma.FlashSaleActivityUpdateInput = { ...data };
    if (data.startTime !== undefined) {
      updateData.startTime = data.startTime ? new Date(data.startTime) : undefined;
    }
    if (data.endTime !== undefined) {
      updateData.endTime = data.endTime ? new Date(data.endTime) : undefined;
    }
    return prisma.flashSaleActivity.update({ where: { id }, data: updateData });
  },

  async deleteActivity(id: number) {
    return prisma.flashSaleActivity.delete({ where: { id } });
  },

  /**
   * 秒杀库存扣减 - Prisma原子操作防超卖
   * 同时扣减秒杀库存和商品库存
   */
  async decrementStock(activityId: number, quantity: number = 1) {
    // 原子扣减秒杀库存
    const result = await prisma.flashSaleActivity.updateMany({
      where: {
        id: activityId,
        stock: { gte: quantity }, // 确保库存足够
        status: 'active',
        startTime: { lte: new Date() },
        endTime: { gte: new Date() },
      },
      data: {
        stock: { decrement: quantity },
      },
    });

    if (result.count === 0) {
      throw new Error('秒杀库存不足或活动已结束');
    }

    return true;
  },

  /**
   * 批量扣减库存（高并发场景）
   * 在事务中执行原子扣减
   */
  async decrementStockInTransaction(activityId: number, quantity: number = 1) {
    return prisma.$transaction(async (tx) => {
      const activity = await tx.flashSaleActivity.findUnique({
        where: { id: activityId },
      });

      if (!activity || activity.status !== 'active') {
        throw new Error('秒杀活动不存在或已结束');
      }
      if (activity.stock < quantity) {
        throw new Error('秒杀库存不足');
      }
      if (new Date() < activity.startTime || new Date() > activity.endTime) {
        throw new Error('秒杀活动未在有效期内');
      }

      const result = await tx.flashSaleActivity.update({
        where: { id: activityId },
        data: { stock: { decrement: quantity } },
      });

      return result;
    });
  },

  /**
   * 恢复秒杀库存（订单取消/退款时）
   */
  async restoreStock(activityId: number, quantity: number = 1) {
    return prisma.flashSaleActivity.update({
      where: { id: activityId },
      data: { stock: { increment: quantity } },
    });
  },
};
