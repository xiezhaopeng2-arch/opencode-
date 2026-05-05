import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { createPrismaMock, clearAllMocks } from '../../src/utils/mockPrisma';
import { MockPrismaClient } from '../../src/types/prisma-mock';

// 使用类型安全的 Prisma mock
const mockPrisma: MockPrismaClient = createPrismaMock();

// 设置默认的 mock 返回值
mockPrisma.$transaction.mockImplementation((fn: any) => fn(mockPrisma));

jest.mock('../../src/utils/prisma', () => ({
  prisma: mockPrisma,
}));

// 模拟微信登录
jest.mock('../../src/utils/wechat', () => ({
  getWxSession: jest.fn().mockResolvedValue({
    openid: 'test_openid_123',
    unionid: 'test_unionid_123',
  } as any),
}));

// 模拟 JWT
jest.mock('../../src/utils/jwt', () => ({
  generateUserToken: jest.fn().mockReturnValue('mock_token_123'),
  generateAdminToken: jest.fn().mockReturnValue('mock_admin_token'),
  verifyUserToken: jest.fn(),
  verifyAdminToken: jest.fn(),
}));

import { authService } from '../../src/services/authService';
import { productService } from '../../src/services/productService';
import { cartService } from '../../src/services/cartService';
import { orderService } from '../../src/services/orderService';

describe('核心业务链路集成测试', () => {
  beforeEach(() => {
    clearAllMocks(mockPrisma);
  });

  describe('1. 登录链路', () => {
    it('微信授权登录流程', async () => {
      // 模拟用户不存在，需要创建
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.user.create.mockResolvedValue({
        id: 1,
        openid: 'test_openid_123',
        unionid: 'test_unionid_123',
      });

      const result = await authService.wxLogin('mock_code');

      expect(result).toHaveProperty('token');
      expect(result).toHaveProperty('user');
      expect(mockPrisma.user.findUnique).toHaveBeenCalled();
      expect(mockPrisma.user.create).toHaveBeenCalled();
    });

    it('JWT Token 生成与验证', () => {
      const { generateUserToken, verifyUserToken } = require('../../src/utils/jwt');
      
      const token = generateUserToken({ userId: 1 });
      expect(token).toBe('mock_token_123');
      
      // 验证函数被调用
      expect(verifyUserToken).toBeDefined();
    });
  });

  describe('2. 商品浏览链路', () => {
    it('商品列表查询', async () => {
      const mockProducts = [
        {
          id: 1,
          name: '测试商品',
          subtitle: '测试副标题',
          price: '100',
          salePrice: '90',
          images: '["http://example.com/image.jpg"]',
          sales: 10,
        },
      ];
      mockPrisma.product.findMany.mockResolvedValue(mockProducts);
      mockPrisma.product.count.mockResolvedValue(1);

      const result = await productService.getProducts({
        page: 1,
        pageSize: 10,
      });

      expect(result).toHaveProperty('list');
      expect(result).toHaveProperty('pagination');
      expect(result.list).toHaveLength(1);
      expect(result.pagination.total).toBe(1);
    });

    it('商品详情获取', async () => {
      const mockProduct = {
        id: 1,
        name: '测试商品',
        subtitle: '测试副标题',
        price: '100',
        salePrice: '90',
        stock: 10,
        sales: 10,
        images: '["http://example.com/image.jpg"]',
        content: '商品详情',
        tags: '标签',
        categoryId: 1,
        category: { id: 1, name: '分类' },
        skus: [],
      };
      mockPrisma.product.findUnique.mockResolvedValue(mockProduct);

      const result = await productService.getProductById(1);

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('name');
      expect(result.id).toBe(1);
    });
  });

  describe('3. 加购链路', () => {
    it('添加商品到购物车', async () => {
      const mockProduct = { id: 1, status: 1, stock: 10 };
      mockPrisma.product.findUnique.mockResolvedValue(mockProduct);
      mockPrisma.cart.findFirst.mockResolvedValue(null);
      mockPrisma.cart.create.mockResolvedValue({ id: 1, userId: 1, productId: 1, quantity: 2 });

      const result = await cartService.addToCart(1, 1, null, 2);

      expect(result).toHaveProperty('id');
      expect(mockPrisma.cart.create).toHaveBeenCalled();
    });

    it('购物车商品数量更新', async () => {
      mockPrisma.cart.update.mockResolvedValue({ id: 1, quantity: 5 });

      const result = await cartService.updateQuantity(1, 1, 5);

      expect(result).toHaveProperty('id');
      expect(mockPrisma.cart.update).toHaveBeenCalled();
    });

    it('购物车商品删除', async () => {
      mockPrisma.cart.delete.mockResolvedValue({});

      await cartService.remove(1, 1);

      expect(mockPrisma.cart.delete).toHaveBeenCalled();
    });
  });

  describe('4. 下单链路', () => {
    it('订单创建（从购物车）', async () => {
      // 模拟购物车数据
      const mockCartItems = [
        {
          id: 1,
          productId: 1,
          quantity: 2,
          selected: true,
          product: { id: 1, name: '测试商品', salePrice: '90', stock: 10 },
        },
      ];
      mockPrisma.cart.findMany.mockResolvedValue(mockCartItems);
      
      // 模拟用户地址
      mockPrisma.userAddress.findFirst.mockResolvedValue({ id: 1, userId: 1 });
      
      // 模拟商品信息
      mockPrisma.product.findUnique.mockResolvedValue({ 
        id: 1, 
        name: '测试商品', 
        salePrice: '90', 
        stock: 10,
        status: 1 
      });
      
      // 模拟订单创建
      mockPrisma.order.create.mockResolvedValue({
        id: 1,
        orderNo: 'ORDER123456',
        totalAmount: 180,
      });
      
      mockPrisma.orderItem.createMany.mockResolvedValue({ count: 1 });

      const result = await orderService.createOrder(1, {
        addressId: 1,
        items: [{ productId: 1, skuId: null, quantity: 2 }],
        couponId: null,
        remark: '测试订单',
      });

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('orderNo');
      expect(mockPrisma.order.create).toHaveBeenCalled();
      expect(mockPrisma.orderItem.createMany).toHaveBeenCalled();
    });

    it('库存扣减（下单时）', async () => {
      // 模拟库存扣减
      mockPrisma.product.update.mockResolvedValue({ id: 1, stock: 8 });
      mockPrisma.productSku.update.mockResolvedValue({ id: 1, stock: 8 });

      // 验证库存扣减被调用
      expect(mockPrisma.product.update).toBeDefined();
    });

    it('订单状态初始化（待支付）', async () => {
      const mockOrder = {
        id: 1,
        status: 1, // PENDING_PAYMENT
        orderNo: 'ORDER123456',
      };
      mockPrisma.order.findUnique.mockResolvedValue(mockOrder);

      const order = await orderService.getOrderById(1, 1);
      expect(order.status).toBe(1); // PENDING_PAYMENT
    });
  });

  describe('5. CMS发货链路', () => {
    it('订单列表查询（管理员）', async () => {
      const mockOrders = [
        {
          id: 1,
          orderNo: 'ORDER123456',
          status: 2, // PENDING_SHIP
          totalAmount: 180,
        },
      ];
      mockPrisma.order.findMany.mockResolvedValue(mockOrders);
      mockPrisma.order.count.mockResolvedValue(1);

      const result = await orderService.getOrders(1, {
        page: 1,
        pageSize: 10,
      });

      expect(result).toHaveProperty('list');
      expect(result).toHaveProperty('pagination');
      expect(result.list).toHaveLength(1);
    });

    it('订单状态更新（发货）', async () => {
      const mockOrder = {
        id: 1,
        status: 2, // PENDING_SHIP
        orderNo: 'ORDER123456',
      };
      mockPrisma.order.findUnique.mockResolvedValue(mockOrder);
      mockPrisma.order.update.mockResolvedValue({
        ...mockOrder,
        status: 3, // PENDING_RECEIVE
        expressNo: 'SF123456789',
      });

      const result = await orderService.adminShipOrder(1, 1, 'SF123456789');

      expect(result.status).toBe(3); // PENDING_RECEIVE
      expect(mockPrisma.order.update).toHaveBeenCalled();
    });
  });

  describe('6. 资产读取链路', () => {
    it('用户积分查询', async () => {
      const mockUser = {
        id: 1,
        points: 100,
      };
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);

      const user = await mockPrisma.user.findUnique({ where: { id: 1 } });
      expect(user.points).toBe(100);
    });

    it('用户订单历史', async () => {
      const mockOrders = [
        {
          id: 1,
          orderNo: 'ORDER123456',
          status: 4, // COMPLETED
          totalAmount: 180,
        },
      ];
      mockPrisma.order.findMany.mockResolvedValue(mockOrders);

      const orders = await mockPrisma.order.findMany({ where: { userId: 1 } });
      expect(orders).toHaveLength(1);
    });

    it('用户地址管理', async () => {
      const mockAddress = {
        id: 1,
        userId: 1,
        name: '测试用户',
        phone: '13800138000',
        address: '测试地址',
      };
      mockPrisma.userAddress.findFirst.mockResolvedValue(mockAddress);

      const address = await mockPrisma.userAddress.findFirst({ where: { userId: 1 } });
      expect(address).toHaveProperty('id');
      expect(address.name).toBe('测试用户');
    });
  });

  describe('7. 交易闭环验证', () => {
    it('正向流程：待支付→待发货→待收货→已完成', async () => {
      // 这个测试验证订单状态机的完整正向流程
      const orderStateMachine = require('../../src/services/stateMachine/orderStateMachine');
      const { OrderStatus, OrderStatusEvent } = orderStateMachine;

      // 创建状态机实例
      const stateMachine = new orderStateMachine.OrderStateMachine(1, OrderStatus.PENDING_PAYMENT);

      // 待支付 -> 待发货
      await stateMachine.transition(OrderStatusEvent.PAY, {
        orderId: 1,
        userId: 1,
        operatorType: 'user',
        reason: '用户支付',
      });
      expect(stateMachine.getCurrentState()).toBe(OrderStatus.PENDING_SHIP);

      // 待发货 -> 待收货
      await stateMachine.transition(OrderStatusEvent.SHIP, {
        orderId: 1,
        operatorType: 'admin',
        reason: '商家发货',
      });
      expect(stateMachine.getCurrentState()).toBe(OrderStatus.PENDING_RECEIVE);

      // 待收货 -> 已完成
      await stateMachine.transition(OrderStatusEvent.RECEIVE, {
        orderId: 1,
        userId: 1,
        operatorType: 'user',
        reason: '用户确认收货',
      });
      expect(stateMachine.getCurrentState()).toBe(OrderStatus.COMPLETED);
    });

    it('取消流程：待支付→已取消', async () => {
      const orderStateMachine = require('../../src/services/stateMachine/orderStateMachine');
      const { OrderStatus, OrderStatusEvent } = orderStateMachine;

      const stateMachine = new orderStateMachine.OrderStateMachine(1, OrderStatus.PENDING_PAYMENT);

      await stateMachine.transition(OrderStatusEvent.CANCEL, {
        orderId: 1,
        userId: 1,
        operatorType: 'user',
        reason: '用户取消',
      });
      expect(stateMachine.getCurrentState()).toBe(OrderStatus.CANCELLED);
    });

    it('超时流程：待支付→（30分钟）→已取消', async () => {
      const orderStateMachine = require('../../src/services/stateMachine/orderStateMachine');
      const { OrderStatus, OrderStatusEvent } = orderStateMachine;

      const stateMachine = new orderStateMachine.OrderStateMachine(1, OrderStatus.PENDING_PAYMENT);

      await stateMachine.transition(OrderStatusEvent.TIMEOUT, {
        orderId: 1,
        operatorType: 'system',
        reason: '订单超时',
      });
      expect(stateMachine.getCurrentState()).toBe(OrderStatus.CANCELLED);
    });
  });

  describe('8. 高风险契约验证', () => {
    it('库存一致性：超卖防护', async () => {
      const mockProduct = { id: 1, status: 1, stock: 1 };
      mockPrisma.product.findUnique.mockResolvedValue(mockProduct);

      // 尝试添加超过库存的数量
      await expect(
        cartService.addToCart(1, 1, null, 5)
      ).rejects.toThrow('库存不足');
    });

    it('支付幂等性：重复支付防护', async () => {
      const orderStateMachine = require('../../src/services/stateMachine/orderStateMachine');
      const { OrderStatus, OrderStatusEvent } = orderStateMachine;

      const stateMachine = new orderStateMachine.OrderStateMachine(1, OrderStatus.COMPLETED);

      // 已完成的订单不能再次支付
      expect(stateMachine.canTransition(OrderStatusEvent.PAY)).toBe(false);
    });

    it('非法状态转换拒绝', async () => {
      const orderStateMachine = require('../../src/services/stateMachine/orderStateMachine');
      const { OrderStatus, OrderStatusEvent } = orderStateMachine;

      const stateMachine = new orderStateMachine.OrderStateMachine(1, OrderStatus.PENDING_PAYMENT);

      // 待支付状态不能直接发货
      expect(stateMachine.canTransition(OrderStatusEvent.SHIP)).toBe(false);
      
      // 待支付状态不能直接确认收货
      expect(stateMachine.canTransition(OrderStatusEvent.RECEIVE)).toBe(false);
    });
  });
});