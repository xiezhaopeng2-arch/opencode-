import { Context } from 'koa';
import { 
  getCouponTemplateList,
  createCouponTemplate,
  updateCouponTemplate,
  deleteCouponTemplate
} from '../src/controllers/marketing/couponTemplateController';
import { Decimal } from '@prisma/client/runtime/library';

// 在 jest.mock 工厂函数内部创建 mock
jest.mock('../src/utils/prisma', () => ({
  prisma: {
    couponTemplate: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findFirst: jest.fn(),
      upsert: jest.fn(),
      count: jest.fn(),
      aggregate: jest.fn(),
      groupBy: jest.fn(),
    },
    userCoupon: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findFirst: jest.fn(),
      upsert: jest.fn(),
      count: jest.fn(),
      aggregate: jest.fn(),
      groupBy: jest.fn(),
    },
  },
}));

// 获取 mock 实例
const { prisma: mockPrisma } = require('../src/utils/prisma');

// 模拟 response utils
jest.mock('../src/utils/response', () => ({
  success: jest.fn((ctx: any, data: any, message?: string) => {
    ctx.body = { success: true, data, message };
  }),
  fail: jest.fn((ctx: any, message: string, code?: number) => {
    ctx.status = code || 500;
    ctx.body = { success: false, message };
  }),
}));

describe('CouponTemplateController', () => {
  let mockCtx: any;

  beforeEach(() => {
    // 清理所有 mock
    jest.clearAllMocks();
    
    mockCtx = {
      query: {},
      params: {},
      request: { body: {} },
      state: { user: { userId: 1, role: 'admin' } },
      body: null,
      status: 200,
    };
  });

  describe('getCouponTemplateList', () => {
    it('应该成功获取优惠券模板列表', async () => {
      // 模拟数据
      const mockTemplates = [
        {
          id: 1,
          name: '测试优惠券',
          type: 'fixed',
          value: new Decimal(10),
          minAmount: new Decimal(100),
          totalCount: 100,
          usedCount: 10,
          startTime: new Date(),
          endTime: new Date(),
          status: 'active',
          createdAt: new Date(),
          updatedAt: new Date(),
          dailyLimit: 0,
          isNewUserCoupon: false,
          totalLimit: 0,
          weeklyLimit: 0,
          _count: { userCoupons: 10 }
        }
      ];

      mockPrisma.couponTemplate.findMany.mockResolvedValue(mockTemplates);
      mockPrisma.couponTemplate.count.mockResolvedValue(1);

      // 执行
      await getCouponTemplateList(mockCtx);

      // 验证
      expect(mockPrisma.couponTemplate.findMany).toHaveBeenCalled();
      expect(mockCtx.body.success).toBe(true);
    });

    it('应该处理查询参数', async () => {
      mockCtx.query = { page: '1', pageSize: '10', status: 'active' };
      
      mockPrisma.couponTemplate.findMany.mockResolvedValue([]);
      mockPrisma.couponTemplate.count.mockResolvedValue(0);

      await getCouponTemplateList(mockCtx);

      expect(mockPrisma.couponTemplate.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { status: 'active' },
          skip: 0,
          take: 10,
        })
      );
    });
  });

  describe('createCouponTemplate', () => {
    it('应该成功创建优惠券模板', async () => {
      // 模拟请求数据
      mockCtx.request.body = {
        name: '新优惠券',
        type: 'fixed',
        value: 20,
        minAmount: 200,
        totalCount: 50,
        startTime: new Date().toISOString(),
        endTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      };

      const mockCreatedTemplate = {
        id: 2,
        ...mockCtx.request.body,
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrisma.couponTemplate.create.mockResolvedValue(mockCreatedTemplate);

      // 执行
      await createCouponTemplate(mockCtx);

      // 验证
      expect(mockPrisma.couponTemplate.create).toHaveBeenCalled();
      expect(mockCtx.body.success).toBe(true);
      expect(mockCtx.body.message).toBe('优惠券模板创建成功');
    });

    it('应该验证必填字段', async () => {
      mockCtx.request.body = {
        name: '新优惠券',
        // 缺少其他必填字段
      };

      await createCouponTemplate(mockCtx);

      expect(mockCtx.body.success).toBe(false);
      expect(mockCtx.body.message).toBe('缺少必填字段');
    });

    it('应该验证优惠券类型', async () => {
      mockCtx.request.body = {
        name: '新优惠券',
        type: 'invalid',
        value: 20,
        totalCount: 50,
        startTime: new Date().toISOString(),
        endTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      };

      await createCouponTemplate(mockCtx);

      expect(mockCtx.body.success).toBe(false);
      expect(mockCtx.body.message).toBe('优惠券类型无效');
    });
  });

  describe('deleteCouponTemplate', () => {
    it('应该成功删除优惠券模板', async () => {
      mockCtx.params = { id: '1' };
      
      mockPrisma.couponTemplate.findUnique.mockResolvedValue({
        id: 1,
        name: '测试优惠券',
        type: 'fixed',
        value: new Decimal(10),
        minAmount: new Decimal(100),
        totalCount: 100,
        usedCount: 10,
        startTime: new Date(),
        endTime: new Date(),
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date(),
        dailyLimit: 0,
        isNewUserCoupon: false,
        totalLimit: 0,
        weeklyLimit: 0,
      });
      mockPrisma.userCoupon.count.mockResolvedValue(0);
      mockPrisma.couponTemplate.delete.mockResolvedValue({} as any);

      await deleteCouponTemplate(mockCtx);

      expect(mockPrisma.couponTemplate.delete).toHaveBeenCalled();
      expect(mockCtx.body.success).toBe(true);
      expect(mockCtx.body.message).toBe('优惠券模板删除成功');
    });

    it('应该阻止删除有用户领取的优惠券模板', async () => {
      mockCtx.params = { id: '1' };
      
      mockPrisma.couponTemplate.findUnique.mockResolvedValue({
        id: 1,
        name: '测试优惠券',
        type: 'fixed',
        value: new Decimal(10),
        minAmount: new Decimal(100),
        totalCount: 100,
        usedCount: 10,
        startTime: new Date(),
        endTime: new Date(),
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date(),
        dailyLimit: 0,
        isNewUserCoupon: false,
        totalLimit: 0,
        weeklyLimit: 0,
      });
      mockPrisma.userCoupon.count.mockResolvedValue(5);

      await deleteCouponTemplate(mockCtx);

      expect(mockPrisma.couponTemplate.delete).not.toHaveBeenCalled();
      expect(mockCtx.body.success).toBe(false);
      expect(mockCtx.body.message).toBe('该优惠券模板已有用户领取，无法删除');
    });

    it('应该处理模板不存在的情况', async () => {
      mockCtx.params = { id: '999' };
      
      mockPrisma.couponTemplate.findUnique.mockResolvedValue(null);

      await deleteCouponTemplate(mockCtx);

      expect(mockPrisma.couponTemplate.delete).not.toHaveBeenCalled();
      expect(mockCtx.status).toBe(404);
      expect(mockCtx.body.message).toBe('优惠券模板不存在');
    });
  });
});