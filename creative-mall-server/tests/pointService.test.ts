import { pointService } from '../src/services/pointService';

// 模拟 Prisma Client
jest.mock('@prisma/client', () => {
  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    coupon: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      fields: {
        exchangeLimit: 'exchangeLimit',
      },
    },
    pointsRecord: {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
    },
    userCoupon: {
      create: jest.fn(),
    },
    pointsExchangeRecord: {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
    },
    $transaction: jest.fn(),
  };
  return { PrismaClient: jest.fn(() => mockPrisma) };
});

describe('pointService', () => {
  let mockPrisma: any;

  beforeEach(() => {
    jest.clearAllMocks();
    mockPrisma = new (require('@prisma/client').PrismaClient)();
  });

  describe('exchangeCoupon', () => {
    it('应该成功兑换优惠券', async () => {
      // 模拟数据
      const userId = 1;
      const couponId = 1;
      const mockCoupon = {
        id: couponId,
        name: '测试优惠券',
        isExchangeable: true,
        status: 'active',
        startTime: new Date('2024-01-01'),
        endTime: new Date('2024-12-31'),
        exchangeLimit: 10,
        exchangedCount: 5,
        pointsRequired: 100,
      };
      const mockUser = {
        points: 200,
      };

      // 设置模拟返回值
      mockPrisma.coupon.findUnique.mockResolvedValue(mockCoupon);
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      mockPrisma.$transaction.mockImplementation(async (callback: any) => {
        return callback(mockPrisma);
      });
      mockPrisma.user.update.mockResolvedValue({});
      mockPrisma.pointsRecord.create.mockResolvedValue({});
      mockPrisma.coupon.update.mockResolvedValue({});
      mockPrisma.userCoupon.create.mockResolvedValue({ id: 1 });
      mockPrisma.pointsExchangeRecord.create.mockResolvedValue({});

      // 执行测试
      const result = await pointService.exchangeCoupon(userId, couponId);

      // 验证结果
      expect(result.success).toBe(true);
      expect(result.message).toBe('兑换成功');
      expect(result.userCouponId).toBe(1);

      // 验证调用
      expect(mockPrisma.coupon.findUnique).toHaveBeenCalledWith({
        where: { id: couponId },
      });
      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: userId },
        select: { points: true },
      });
    });

    it('应该在积分不足时返回失败', async () => {
      const userId = 1;
      const couponId = 1;
      const mockCoupon = {
        id: couponId,
        name: '测试优惠券',
        isExchangeable: true,
        status: 'active',
        startTime: new Date('2024-01-01'),
        endTime: new Date('2024-12-31'),
        exchangeLimit: 10,
        exchangedCount: 5,
        pointsRequired: 100,
      };
      const mockUser = {
        points: 50, // 积分不足
      };

      mockPrisma.coupon.findUnique.mockResolvedValue(mockCoupon);
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);

      const result = await pointService.exchangeCoupon(userId, couponId);

      expect(result.success).toBe(false);
      expect(result.message).toBe('积分余额不足');
    });

    it('应该在优惠券不可兑换时返回失败', async () => {
      const userId = 1;
      const couponId = 1;
      const mockCoupon = {
        id: couponId,
        name: '测试优惠券',
        isExchangeable: false, // 设置为不可兑换
        status: 'active',
        startTime: '2024-01-01T00:00:00.000Z', // ISO字符串
        endTime: '2027-12-31T23:59:59.999Z', // ISO字符串
        exchangeLimit: 10,
        exchangedCount: 5,
        pointsRequired: 100,
      };

      mockPrisma.coupon.findUnique.mockResolvedValue(mockCoupon);

      const result = await pointService.exchangeCoupon(userId, couponId);

      expect(result.success).toBe(false);
      expect(result.message).toBe('该优惠券不可兑换');
    });

    it('应该在兑换数量达到上限时返回失败', async () => {
      const userId = 1;
      const couponId = 1;
      const mockCoupon = {
        id: couponId,
        name: '测试优惠券',
        isExchangeable: true,
        status: 'active',
        startTime: new Date('2024-01-01'),
        endTime: new Date('2027-12-31'), // 延长到2027年
        exchangeLimit: 10,
        exchangedCount: 10, // 已达到上限
        pointsRequired: 100,
      };
      const mockUser = {
        id: userId,
        points: 200,
      };

      mockPrisma.coupon.findUnique.mockResolvedValue(mockCoupon);
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);

      const result = await pointService.exchangeCoupon(userId, couponId);

      expect(result.success).toBe(false);
      expect(result.message).toBe('优惠券兑换数量已达到上限');
    });
  });

  describe('getExchangeableCoupons', () => {
    it('应该返回可兑换的优惠券列表', async () => {
      const mockCoupons = [
        {
          id: 1,
          name: '优惠券1',
          discountType: 'fixed',
          discountValue: 10,
          minAmount: 100,
          pointsRequired: 100,
          exchangeLimit: 10,
          exchangedCount: 5,
          startTime: new Date('2024-01-01'),
          endTime: new Date('2024-12-31'),
        },
        {
          id: 2,
          name: '优惠券2',
          discountType: 'percentage',
          discountValue: 20,
          minAmount: 200,
          pointsRequired: 200,
          exchangeLimit: 0,
          exchangedCount: 0,
          startTime: new Date('2024-01-01'),
          endTime: new Date('2024-12-31'),
        },
      ];

      mockPrisma.coupon.findMany.mockResolvedValue(mockCoupons);

      const result = await pointService.getExchangeableCoupons();

      expect(result.list).toHaveLength(2);
      expect(result.list[0].name).toBe('优惠券1');
      expect(result.list[1].name).toBe('优惠券2');
    });
  });
});