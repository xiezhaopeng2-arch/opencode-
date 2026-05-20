import { prisma } from '../utils/prisma';

export interface CollectionQuery {
  page: number;
  pageSize: number;
}

export const collectionService = {
  /**
   * 获取用户收藏列表（分页）
   */
  async getList(userId: number, query: CollectionQuery) {
    const where = { userId };

    const [list, total] = await Promise.all([
      prisma.favorite.findMany({
        where,
        include: {
          product: {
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
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      prisma.favorite.count({ where }),
    ]);

    return {
      list: list.map((f) => {
        const product = f.product;
        let images: string[] = [];
        try {
          images = JSON.parse(product.images || '[]');
        } catch { /* ignore */ }

        return {
          id: f.id,
          productId: product.id,
          name: product.name,
          price: product.price,
          salePrice: product.salePrice,
          image: images[0] || '',
          sales: product.sales,
          stock: product.stock,
          status: product.status,
          createdAt: f.createdAt.toISOString(),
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
   * 添加收藏
   */
  async add(userId: number, productId: number) {
    // 检查是否已收藏
    const existing = await prisma.favorite.findUnique({
      where: { userId_productId: { userId, productId } },
    });
    if (existing) {
      return { success: true, message: '已收藏' };
    }

    await prisma.favorite.create({
      data: { userId, productId },
    });
    return { success: true, message: '收藏成功' };
  },

  /**
   * 取消收藏
   */
  async remove(userId: number, productId: number) {
    await prisma.favorite.deleteMany({
      where: { userId, productId },
    });
    return { success: true, message: '已取消收藏' };
  },

  /**
   * 批量取消收藏
   */
  async removeBatch(userId: number, productIds: number[]) {
    await prisma.favorite.deleteMany({
      where: { userId, productId: { in: productIds } },
    });
    return { success: true, message: '已取消收藏' };
  },

  /**
   * 检查是否已收藏
   */
  async isCollected(userId: number, productId: number) {
    const fav = await prisma.favorite.findUnique({
      where: { userId_productId: { userId, productId } },
    });
    return { collected: !!fav };
  },
};
