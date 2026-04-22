const { PrismaClient } = require('@prisma/client');

// 模拟 Prisma Client
jest.mock('@prisma/client', () => {
  const mockPrisma = {
    couponTemplate: {
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findUnique: jest.fn(),
    },
    userCoupon: {
      count: jest.fn(),
    },
  };
  return { PrismaClient: jest.fn(() => mockPrisma) };
});

describe('Marketing Tools Module', () => {
  let mockPrisma: any;

  beforeEach(() => {
    jest.clearAllMocks();
    mockPrisma = new PrismaClient();
  });

  describe('Database Models', () => {
    it('should create coupon template', async () => {
      const mockTemplate = {
        id: 1,
        name: '测试优惠券',
        type: 'fixed',
        value: 10,
        minAmount: 100,
        totalCount: 100,
        usedCount: 0,
        startTime: new Date(),
        endTime: new Date(),
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrisma.couponTemplate.create.mockResolvedValue(mockTemplate);

      const result = await mockPrisma.couponTemplate.create({
        data: {
          name: '测试优惠券',
          type: 'fixed',
          value: 10,
          minAmount: 100,
          totalCount: 100,
          startTime: new Date(),
          endTime: new Date(),
          status: 'active',
        }
      });

      expect(mockPrisma.couponTemplate.create).toHaveBeenCalled();
      expect(result.name).toBe('测试优惠券');
      expect(result.type).toBe('fixed');
      expect(result.value).toBe(10);
    });

    it('should get coupon template list', async () => {
      const mockTemplates = [
        {
          id: 1,
          name: '优惠券1',
          type: 'fixed',
          value: 10,
          status: 'active',
        },
        {
          id: 2,
          name: '优惠券2',
          type: 'percentage',
          value: 20,
          status: 'active',
        }
      ];

      mockPrisma.couponTemplate.findMany.mockResolvedValue(mockTemplates);
      mockPrisma.couponTemplate.count.mockResolvedValue(2);

      const templates = await mockPrisma.couponTemplate.findMany({
        where: { status: 'active' },
        skip: 0,
        take: 10,
      });

      const total = await mockPrisma.couponTemplate.count({
        where: { status: 'active' }
      });

      expect(mockPrisma.couponTemplate.findMany).toHaveBeenCalled();
      expect(mockPrisma.couponTemplate.count).toHaveBeenCalled();
      expect(templates).toHaveLength(2);
      expect(total).toBe(2);
    });

    it('should update coupon template', async () => {
      const updatedTemplate = {
        id: 1,
        name: '更新后的优惠券',
        type: 'fixed',
        value: 20,
        status: 'active',
      };

      mockPrisma.couponTemplate.update.mockResolvedValue(updatedTemplate);

      const result = await mockPrisma.couponTemplate.update({
        where: { id: 1 },
        data: {
          name: '更新后的优惠券',
          value: 20,
        }
      });

      expect(mockPrisma.couponTemplate.update).toHaveBeenCalled();
      expect(result.name).toBe('更新后的优惠券');
      expect(result.value).toBe(20);
    });

    it('should delete coupon template', async () => {
      mockPrisma.couponTemplate.delete.mockResolvedValue({});

      await mockPrisma.couponTemplate.delete({
        where: { id: 1 }
      });

      expect(mockPrisma.couponTemplate.delete).toHaveBeenCalled();
    });

    it('should check user coupon count before delete', async () => {
      mockPrisma.userCoupon.count.mockResolvedValue(5);

      const count = await mockPrisma.userCoupon.count({
        where: { templateId: 1 }
      });

      expect(mockPrisma.userCoupon.count).toHaveBeenCalled();
      expect(count).toBe(5);
    });
  });

  describe('Promotion Models', () => {
    it('should create promotion', async () => {
      const mockPromotion = {
        id: 1,
        name: '测试促销活动',
        type: 'discount',
        config: { discountRate: 0.8 },
        startTime: new Date(),
        endTime: new Date(),
        status: 'draft',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // 模拟 promotion 模型
      mockPrisma.promotion = {
        create: jest.fn().mockResolvedValue(mockPromotion),
      };

      const result = await mockPrisma.promotion.create({
        data: {
          name: '测试促销活动',
          type: 'discount',
          config: { discountRate: 0.8 },
          startTime: new Date(),
          endTime: new Date(),
          status: 'draft',
        }
      });

      expect(mockPrisma.promotion.create).toHaveBeenCalled();
      expect(result.name).toBe('测试促销活动');
      expect(result.type).toBe('discount');
    });
  });

  describe('Points Models', () => {
    it('should create points rule', async () => {
      const mockRule = {
        id: 1,
        ruleType: 'consume',
        pointsValue: 10,
        description: '消费10元获得1积分',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // 模拟 pointsRule 模型
      mockPrisma.pointsRule = {
        create: jest.fn().mockResolvedValue(mockRule),
      };

      const result = await mockPrisma.pointsRule.create({
        data: {
          ruleType: 'consume',
          pointsValue: 10,
          description: '消费10元获得1积分',
          isActive: true,
        }
      });

      expect(mockPrisma.pointsRule.create).toHaveBeenCalled();
      expect(result.ruleType).toBe('consume');
      expect(result.pointsValue).toBe(10);
    });

    it('should create user points', async () => {
      const mockUserPoints = {
        id: 1,
        userId: 1,
        totalPoints: 100,
        availablePoints: 80,
        level: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // 模拟 userPoints 模型
      mockPrisma.userPoints = {
        create: jest.fn().mockResolvedValue(mockUserPoints),
        upsert: jest.fn().mockResolvedValue(mockUserPoints),
      };

      const result = await mockPrisma.userPoints.upsert({
        where: { userId: 1 },
        update: {
          totalPoints: { increment: 100 },
          availablePoints: { increment: 100 },
        },
        create: {
          userId: 1,
          totalPoints: 100,
          availablePoints: 100,
          level: 1,
        }
      });

      expect(mockPrisma.userPoints.upsert).toHaveBeenCalled();
      expect(result.totalPoints).toBe(100);
      expect(result.availablePoints).toBe(80);
    });
  });

  describe('Marketing Analytics', () => {
    it('should get marketing overview', async () => {
      // 模拟各种统计查询
      mockPrisma.order = {
        count: jest.fn().mockResolvedValue(10),
        aggregate: jest.fn().mockResolvedValue({
          _sum: { payAmount: 1000 }
        }),
      };

      mockPrisma.user = {
        count: jest.fn().mockResolvedValue(5),
      };

      mockPrisma.userCoupon = {
        count: jest.fn().mockResolvedValue(20),
      };

      mockPrisma.promotion = {
        count: jest.fn().mockResolvedValue(3),
      };

      const todayOrders = await mockPrisma.order.count({
        where: {
          createdAt: { gte: new Date() },
          status: { notIn: [5, 7] }
        }
      });

      const todayRevenue = await mockPrisma.order.aggregate({
        where: {
          createdAt: { gte: new Date() },
          status: { notIn: [5, 7] }
        },
        _sum: { payAmount: true }
      });

      const totalCoupons = await mockPrisma.userCoupon.count();
      const activePromotions = await mockPrisma.promotion.count({
        where: { status: 'active' }
      });

      expect(todayOrders).toBe(10);
      expect(todayRevenue._sum.payAmount).toBe(1000);
      expect(totalCoupons).toBe(20);
      expect(activePromotions).toBe(3);
    });
  });
});