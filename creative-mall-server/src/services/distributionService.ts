import { Prisma } from '@prisma/client';
import { prisma } from '../utils/prisma';

// ==================== 分销商管理 ====================

export const distributionService = {
  async getMerchants(params: {
    level?: number;
    status?: string;
    page: number;
    pageSize: number;
  }) {
    const where: Prisma.DistributionMerchantWhereInput = {};
    if (params.level) where.level = params.level;
    if (params.status) where.status = params.status;

    const [list, total] = await Promise.all([
      prisma.distributionMerchant.findMany({
        where,
        include: { user: { select: { id: true, nickname: true, phone: true, avatar: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
      }),
      prisma.distributionMerchant.count({ where }),
    ]);

    return {
      list: list.map((m) => ({
        id: m.id,
        userId: m.userId,
        nickname: m.user?.nickname || '',
        phone: m.user?.phone || '',
        avatar: m.user?.avatar || '',
        level: m.level,
        commission: m.commission,
        status: m.status,
        parentUserId: m.parentUserId,
        createdAt: m.createdAt.toISOString(),
        updatedAt: m.updatedAt.toISOString(),
      })),
      pagination: {
        page: params.page,
        pageSize: params.pageSize,
        total,
        totalPages: Math.ceil(total / params.pageSize),
      },
    };
  },

  async getMerchantById(id: number) {
    return prisma.distributionMerchant.findUnique({
      where: { id },
      include: { user: { select: { id: true, nickname: true, phone: true, avatar: true } } },
    });
  },

  async createMerchant(data: { userId: number; level?: number; parentUserId?: number }) {
    const existing = await prisma.distributionMerchant.findUnique({ where: { userId: data.userId } });
    if (existing) throw new Error('该用户已是分销商');

    return prisma.distributionMerchant.create({
      data: {
        userId: data.userId,
        level: data.level ?? 1,
        parentUserId: data.parentUserId || null,
        commission: 0,
        status: 'active',
      },
    });
  },

  async updateMerchant(
    id: number,
    data: { level?: number; status?: string; parentUserId?: number | null }
  ) {
    return prisma.distributionMerchant.update({ where: { id }, data });
  },

  async deleteMerchant(id: number) {
    const orderCount = await prisma.distributionOrder.count({ where: { merchantId: id } });
    if (orderCount > 0) throw new Error('该分销商有关联订单，无法删除');
    return prisma.distributionMerchant.delete({ where: { id } });
  },

  // ==================== 分销商品管理 ====================

  async getProducts(params: { status?: string; page: number; pageSize: number }) {
    const where: Prisma.DistributionProductWhereInput = {};
    if (params.status) where.status = params.status;

    const [list, total] = await Promise.all([
      prisma.distributionProduct.findMany({
        where,
        include: {
          product: {
            select: { id: true, name: true, price: true, salePrice: true, images: true, status: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
      }),
      prisma.distributionProduct.count({ where }),
    ]);

    return {
      list: list.map((p) => ({
        id: p.id,
        productId: p.productId,
        productName: p.product?.name || '',
        productPrice: p.product?.salePrice || p.product?.price || 0,
        productImage: p.product?.images || '',
        productStatus: p.product?.status || 0,
        commissionRate: p.commissionRate,
        status: p.status,
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString(),
      })),
      pagination: {
        page: params.page,
        pageSize: params.pageSize,
        total,
        totalPages: Math.ceil(total / params.pageSize),
      },
    };
  },

  async createProduct(data: { productId: number; commissionRate?: number }) {
    const existing = await prisma.distributionProduct.findUnique({
      where: { productId: data.productId },
    });
    if (existing) throw new Error('该商品已配置分销');

    return prisma.distributionProduct.create({
      data: {
        productId: data.productId,
        commissionRate: data.commissionRate ?? 0.1,
        status: 'active',
      },
    });
  },

  async updateProduct(
    id: number,
    data: { commissionRate?: number; status?: string }
  ) {
    return prisma.distributionProduct.update({ where: { id }, data });
  },

  async deleteProduct(id: number) {
    return prisma.distributionProduct.delete({ where: { id } });
  },

  // ==================== 分销订单管理 ====================

  async getOrders(params: {
    merchantId?: number;
    status?: string;
    page: number;
    pageSize: number;
  }) {
    const where: Prisma.DistributionOrderWhereInput = {};
    if (params.merchantId) where.merchantId = params.merchantId;
    if (params.status) where.status = params.status;

    const [list, total] = await Promise.all([
      prisma.distributionOrder.findMany({
        where,
        include: {
          merchant: {
            include: { user: { select: { id: true, nickname: true, phone: true } } },
          },
          order: {
            select: { id: true, orderNo: true, totalAmount: true, payAmount: true, status: true, createdAt: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
      }),
      prisma.distributionOrder.count({ where }),
    ]);

    // 计算佣金总额统计
    const totalCommission = await prisma.distributionOrder.aggregate({
      where,
      _sum: { commission: true },
    });

    return {
      list: list.map((o) => ({
        id: o.id,
        orderId: o.orderId,
        orderNo: o.order?.orderNo || '',
        merchantId: o.merchantId,
        merchantName: o.merchant?.user?.nickname || '',
        merchantPhone: o.merchant?.user?.phone || '',
        totalAmount: o.order?.totalAmount || 0,
        payAmount: o.order?.payAmount || 0,
        commission: o.commission,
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
      totalCommission: totalCommission._sum.commission || 0,
    };
  },

  /**
   * 创建分销订单佣金记录（订单完成时调用）
   * 佣金 = 商品售价 × 佣金比例
   */
  async createOrderCommission(orderId: number, merchantId: number) {
    // 检查是否已存在
    const existing = await prisma.distributionOrder.findUnique({ where: { orderId } });
    if (existing) return existing;

    // 获取分销商品信息
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: { select: { productId: true, price: true, quantity: true } } },
    });
    if (!order) throw new Error('订单不存在');

    let totalCommission = 0;

    for (const item of order.items) {
      const distProduct = await prisma.distributionProduct.findUnique({
        where: { productId: item.productId, status: 'active' },
      });
      if (distProduct) {
        totalCommission += item.price * item.quantity * distProduct.commissionRate;
      }
    }

    // 佣金保留2位小数，精确计算
    totalCommission = Math.round(totalCommission * 100) / 100;

    return prisma.distributionOrder.create({
      data: {
        orderId,
        merchantId,
        commission: totalCommission,
        status: 'pending',
      },
    });
  },

  /**
   * 更新分销佣金状态
   */
  async updateOrderStatus(id: number, status: string) {
    return prisma.distributionOrder.update({ where: { id }, data: { status } });
  },
};
