import { orderTimeoutService } from '../src/services/orderTimeoutService';

// 模拟 Prisma Client
jest.mock('@prisma/client', () => {
  const mockPrisma = {
    order: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    orderItem: {
      findMany: jest.fn(),
    },
    productSku: {
      update: jest.fn(),
    },
    product: {
      update: jest.fn(),
    },
    userCoupon: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    coupon: {
      update: jest.fn(),
    },
    orderTimeoutLog: {
      create: jest.fn(),
      count: jest.fn(),
      findMany: jest.fn(),
    },
    $transaction: jest.fn(),
  };
  return { PrismaClient: jest.fn(() => mockPrisma) };
});

describe('orderTimeoutService', () => {
  let mockPrisma: any;

  beforeEach(() => {
    jest.clearAllMocks();
    mockPrisma = new (require('@prisma/client').PrismaClient)();
  });

  describe('checkTimeoutOrders', () => {
    it('应该成功检查并取消超时订单', async () => {
      // 模拟超时订单
      const mockTimeoutOrders = [
        {
          id: 1,
          orderNo: 'ORDER001',
          userId: 1,
          status: 1,
          timeoutStatus: 'pending',
          timeoutAt: new Date(Date.now() - 31 * 60 * 1000), // 31分钟前
          totalAmount: 100,
          payAmount: 90,
          couponId: null,
          items: [
            {
              id: 1,
              productId: 1,
              skuId: null,
              quantity: 2,
              product: { id: 1, name: '测试商品' },
            },
          ],
          coupon: null,
        },
      ];

      // 模拟findUnique返回订单数据（用于cancelTimeoutOrder内部调用）
      mockPrisma.order.findUnique.mockResolvedValue(mockTimeoutOrders[0]);
      mockPrisma.order.findMany.mockResolvedValue(mockTimeoutOrders);
      mockPrisma.$transaction.mockImplementation(async (callback: any) => {
        return callback(mockPrisma);
      });
      mockPrisma.order.update.mockResolvedValue({ id: 1 });
      mockPrisma.orderTimeoutLog.create.mockResolvedValue({ id: 1 });

      const result = await orderTimeoutService.checkTimeoutOrders();

      expect(result.checked).toBe(1);
      expect(result.cancelled).toBe(1);
      expect(result.failed).toBe(0);
      expect(result.details).toHaveLength(1);
      expect(result.details[0].success).toBe(true);
    });

    it('应该处理没有超时订单的情况', async () => {
      mockPrisma.order.findMany.mockResolvedValue([]);

      const result = await orderTimeoutService.checkTimeoutOrders();

      expect(result.checked).toBe(0);
      expect(result.cancelled).toBe(0);
      expect(result.failed).toBe(0);
      expect(result.details).toHaveLength(0);
    });
  });

  describe('cancelTimeoutOrder', () => {
    it('应该成功取消单个超时订单', async () => {
      const orderId = 1;
      const mockOrder = {
        id: orderId,
        orderNo: 'ORDER001',
        userId: 1,
        status: 1,
        timeoutStatus: 'pending',
        timeoutAt: new Date(Date.now() - 31 * 60 * 1000),
        totalAmount: 100,
        payAmount: 90,
        couponId: null,
        items: [
          {
            id: 1,
            productId: 1,
            skuId: null,
            quantity: 2,
            product: { id: 1, name: '测试商品' },
          },
        ],
        coupon: null,
      };

      mockPrisma.order.findUnique.mockResolvedValue(mockOrder);
      mockPrisma.$transaction.mockImplementation(async (callback: any) => {
        return callback(mockPrisma);
      });
      mockPrisma.order.update.mockResolvedValue({ id: 1 });
      mockPrisma.orderTimeoutLog.create.mockResolvedValue({ id: 1 });

      const result = await orderTimeoutService.cancelTimeoutOrder(orderId);

      expect(result.success).toBe(true);
      expect(result.orderId).toBe(orderId);
      expect(result.orderNo).toBe('ORDER001');
      expect(result.inventoryRestored).toBe(true);
      expect(result.couponRestored).toBe(false);
    });

    it('应该在订单不存在时返回失败', async () => {
      const orderId = 999;
      mockPrisma.order.findUnique.mockResolvedValue(null);

      const result = await orderTimeoutService.cancelTimeoutOrder(orderId);

      expect(result.success).toBe(false);
      expect(result.error).toContain('订单不存在');
    });

    it('应该在订单状态不正确时返回失败', async () => {
      const orderId = 1;
      const mockOrder = {
        id: orderId,
        orderNo: 'ORDER001',
        userId: 1,
        status: 2, // 已发货状态
        timeoutStatus: 'pending',
        timeoutAt: new Date(Date.now() - 31 * 60 * 1000),
        totalAmount: 100,
        payAmount: 90,
        couponId: null,
        items: [],
        coupon: null,
      };

      mockPrisma.order.findUnique.mockResolvedValue(mockOrder);

      const result = await orderTimeoutService.cancelTimeoutOrder(orderId);

      expect(result.success).toBe(false);
      expect(result.error).toContain('订单状态不正确');
    });
  });

  describe('getTimeoutStats', () => {
    it('应该返回超时统计信息', async () => {
      mockPrisma.orderTimeoutLog.count
        .mockResolvedValueOnce(100) // total
        .mockResolvedValueOnce(95) // inventoryRestored
        .mockResolvedValueOnce(90); // couponRestored

      const result = await orderTimeoutService.getTimeoutStats();

      expect(result.total).toBe(100);
      expect(result.inventoryRestored).toBe(95);
      expect(result.couponRestored).toBe(90);
      expect(result.inventoryRestoreRate).toBe(95);
      expect(result.couponRestoreRate).toBe(90);
    });

    it('应该在没有数据时返回0统计', async () => {
      mockPrisma.orderTimeoutLog.count.mockResolvedValue(0);

      const result = await orderTimeoutService.getTimeoutStats();

      expect(result.total).toBe(0);
      expect(result.inventoryRestored).toBe(0);
      expect(result.couponRestored).toBe(0);
      expect(result.inventoryRestoreRate).toBe(0);
      expect(result.couponRestoreRate).toBe(0);
    });
  });

  describe('getTimeoutLogs', () => {
    it('应该返回超时日志列表', async () => {
      const mockLogs = [
        {
          id: 1,
          orderId: 1,
          orderNo: 'ORDER001',
          userId: 1,
          timeoutAt: new Date(),
          cancelledAt: new Date(),
          reason: '超时自动取消',
          inventoryRestored: true,
          couponRestored: false,
        },
        {
          id: 2,
          orderId: 2,
          orderNo: 'ORDER002',
          userId: 2,
          timeoutAt: new Date(),
          cancelledAt: new Date(),
          reason: '超时自动取消',
          inventoryRestored: true,
          couponRestored: true,
        },
      ];

      mockPrisma.orderTimeoutLog.findMany.mockResolvedValue(mockLogs);
      mockPrisma.orderTimeoutLog.count.mockResolvedValue(2);

      const result = await orderTimeoutService.getTimeoutLogs(1, 20);

      expect(result.list).toHaveLength(2);
      expect(result.pagination.page).toBe(1);
      expect(result.pagination.pageSize).toBe(20);
      expect(result.pagination.total).toBe(2);
      expect(result.pagination.totalPages).toBe(1);
    });
  });
});