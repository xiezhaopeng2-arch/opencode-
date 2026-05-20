import { Prisma } from '@prisma/client';
import { prisma } from '../utils/prisma';

export interface FootprintQuery {
  page: number;
  pageSize: number;
}

export const footprintService = {
  /**
   * 获取用户浏览历史（基于 UserBehaviorLog，action='view_product'）
   * 按日期分组去重（同一天同一商品只保留最新一次浏览）
   */
  async getList(userId: number, query: FootprintQuery) {
    const where: Prisma.UserBehaviorLogWhereInput = {
      userId,
      action: 'view_product',
    };

    const [list, total] = await Promise.all([
      prisma.userBehaviorLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      prisma.userBehaviorLog.count({ where }),
    ]);

    // 去重：同一天同一商品只保留最新记录
    const seen = new Set<string>();
    const uniqueList = list.filter((log) => {
      const date = log.createdAt.toISOString().split('T')[0];
      const key = `${date}_${log.targetId}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    // 获取商品信息
    const productIds = [...new Set(uniqueList.map((l) => l.targetId).filter(Boolean))];
    const products = productIds.length > 0
      ? await prisma.product.findMany({
          where: { id: { in: productIds } },
          select: {
            id: true,
            name: true,
            price: true,
            salePrice: true,
            images: true,
            sales: true,
            stock: true,
            status: true,
          },
        })
      : [];

    const productMap = new Map(products.map((p) => [p.id, p]));

    return {
      list: uniqueList.map((log) => {
        const product = log.targetId ? productMap.get(log.targetId) : null;
        let images: string[] = [];
        if (product) {
          try { images = JSON.parse(product.images || '[]'); } catch { /* ignore */ }
        }

        return {
          id: log.id,
          productId: log.targetId,
          name: product?.name || '未知商品',
          price: product?.price || 0,
          salePrice: product?.salePrice || 0,
          image: images[0] || '',
          sales: product?.sales || 0,
          stock: product?.stock || 0,
          status: product?.status || 0,
          createdAt: log.createdAt.toISOString(),
          date: log.createdAt.toISOString().split('T')[0],
        };
      }),
      pagination: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages: Math.ceil(total / query.pageSize),
      },
    };
  },

  /**
   * 清除用户所有浏览历史
   */
  async clear(userId: number) {
    await prisma.userBehaviorLog.deleteMany({
      where: { userId, action: 'view_product' },
    });
    return { success: true, message: '浏览历史已清除' };
  },

  /**
   * 记录商品浏览（供商品详情页调用）
   */
  async recordView(userId: number, productId: number, data?: Prisma.InputJsonValue) {
    await prisma.userBehaviorLog.create({
      data: {
        userId,
        action: 'view_product',
        targetType: 'product',
        targetId: productId,
        data: data || {},
      },
    });
  },
};
