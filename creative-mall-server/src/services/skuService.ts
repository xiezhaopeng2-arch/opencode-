import { prisma } from '../utils/prisma';

export const skuService = {
  /**
   * 获取商品SKU列表（管理员）
   */
  async getSkusByProductId(productId: number) {
    const skus = await prisma.productSku.findMany({
      where: { productId },
      orderBy: { id: 'asc' },
    });

    return skus.map((sku) => ({
      ...sku,
      createdAt: sku.createdAt.toISOString(),
      updatedAt: sku.updatedAt.toISOString(),
    }));
  },

  /**
   * 创建SKU
   */
  async createSku(data: {
    productId: number;
    name: string;
    price: number;
    stock: number;
    skuCode?: string;
    image?: string;
    attributes?: string;
    status?: number;
  }) {
    return prisma.productSku.create({
      data: {
        productId: data.productId,
        name: data.name,
        price: data.price,
        stock: data.stock ?? 0,
        skuCode: data.skuCode || null,
        image: data.image || null,
        attributes: data.attributes || null,
        status: data.status ?? 1,
      },
    });
  },

  /**
   * 更新SKU
   */
  async updateSku(
    id: number,
    data: {
      name?: string;
      price?: number;
      stock?: number;
      skuCode?: string;
      image?: string;
      attributes?: string;
      status?: number;
    }
  ) {
    return prisma.productSku.update({
      where: { id },
      data,
    });
  },

  /**
   * 删除SKU
   */
  async deleteSku(id: number) {
    return prisma.productSku.delete({
      where: { id },
    });
  },
};
