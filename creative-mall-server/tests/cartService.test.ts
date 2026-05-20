// 在 jest.mock 工厂函数内部创建 mock
jest.mock('../src/utils/prisma', () => ({
  prisma: {
    product: {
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
    cart: {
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
      updateMany: jest.fn(),
      deleteMany: jest.fn(),
    },
  },
}));

// 获取 mock 实例
const { prisma: mockPrisma } = require('../src/utils/prisma');

import { expect, describe, it, beforeEach, jest } from '@jest/globals';
import { cartService } from '../src/services/cartService';

describe('cartService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('addToCart', () => {
    it('应该成功添加商品到购物车', async () => {
      const mockProduct = { id: 1, status: 1, stock: 10 };
      mockPrisma.product.findUnique.mockResolvedValue(mockProduct as any);
      mockPrisma.cart.findFirst.mockResolvedValue(null);
      mockPrisma.cart.create.mockResolvedValue({ id: 1, userId: 1, productId: 1, quantity: 2 } as any);

      const result = await cartService.addToCart(1, 1, null, 2);

      expect(result).toHaveProperty('id');
      expect(mockPrisma.cart.create).toHaveBeenCalled();
    });

    it('应该在商品不存在时抛出错误', async () => {
      mockPrisma.product.findUnique.mockResolvedValue(null);

      await expect(
        cartService.addToCart(1, 1, null, 2)
      ).rejects.toThrow('商品不存在或已下架');
    });

    it('应该在商品下架时抛出错误', async () => {
      const mockProduct = { id: 1, status: 0, stock: 10 };
      mockPrisma.product.findUnique.mockResolvedValue(mockProduct);

      await expect(
        cartService.addToCart(1, 1, null, 2)
      ).rejects.toThrow('商品不存在或已下架');
    });

    it('应该在库存不足时抛出错误', async () => {
      const mockProduct = { id: 1, status: 1, stock: 0 };
      mockPrisma.product.findUnique.mockResolvedValue(mockProduct);

      await expect(
        cartService.addToCart(1, 1, null, 2)
      ).rejects.toThrow('库存不足');
    });

    it('应该更新已存在的购物车项', async () => {
      const mockProduct = { id: 1, status: 1, stock: 10 };
      const existingCart = { id: 1, userId: 1, productId: 1, quantity: 1 };
      mockPrisma.product.findUnique.mockResolvedValue(mockProduct);
      mockPrisma.cart.findFirst.mockResolvedValue(existingCart);
      mockPrisma.cart.update.mockResolvedValue({ ...existingCart, quantity: 3 });

      const result = await cartService.addToCart(1, 1, null, 2);

      expect(result).toHaveProperty('id');
      expect(mockPrisma.cart.update).toHaveBeenCalled();
    });
  });

  describe('getCart', () => {
    it('应该成功获取购物车列表', async () => {
      const mockCartItems = [
        {
          id: 1,
          productId: 1,
          skuId: null,
          quantity: 2,
          selected: true,
          product: { id: 1, name: '测试商品', images: '["http://example.com/image.jpg"]', status: 1, stock: 10, salePrice: '100' },
          sku: null,
        },
      ];
      mockPrisma.cart.findMany.mockResolvedValue(mockCartItems);

      const result = await cartService.getCart(1);

      expect(result).toHaveProperty('items');
      expect(result).toHaveProperty('totalAmount');
      expect(result).toHaveProperty('totalCount');
      expect(result.items).toHaveLength(1);
    });

    it('应该返回空购物车', async () => {
      mockPrisma.cart.findMany.mockResolvedValue([]);

      const result = await cartService.getCart(1);

      expect(result.items).toHaveLength(0);
      expect(result.totalAmount).toBe('0.00');
      expect(result.totalCount).toBe(0);
    });
  });

  describe('updateQuantity', () => {
    it('应该成功更新商品数量', async () => {
      mockPrisma.cart.update.mockResolvedValue({ id: 1, quantity: 5 });

      const result = await cartService.updateQuantity(1, 1, 5);

      expect(result).toHaveProperty('id');
      expect(mockPrisma.cart.update).toHaveBeenCalled();
    });

    it('应该在数量为0时删除购物车项', async () => {
      mockPrisma.cart.delete.mockResolvedValue({});

      const result = await cartService.updateQuantity(1, 1, 0);

      expect(result).toBeNull();
      expect(mockPrisma.cart.delete).toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('应该成功删除购物车项', async () => {
      mockPrisma.cart.delete.mockResolvedValue({});

      await cartService.remove(1, 1);

      expect(mockPrisma.cart.delete).toHaveBeenCalled();
    });
  });

  describe('toggleSelect', () => {
    it('应该成功切换选中状态', async () => {
      mockPrisma.cart.update.mockResolvedValue({ id: 1, selected: false });

      const result = await cartService.toggleSelect(1, 1, false);

      expect(result).toHaveProperty('id');
      expect(mockPrisma.cart.update).toHaveBeenCalled();
    });
  });

  describe('selectAll', () => {
    it('应该成功全选', async () => {
      mockPrisma.cart.updateMany.mockResolvedValue({ count: 5 });

      const result = await cartService.selectAll(1, true);

      expect(result).toHaveProperty('count');
      expect(mockPrisma.cart.updateMany).toHaveBeenCalled();
    });
  });

  describe('clearSelected', () => {
    it('应该成功清空选中商品', async () => {
      mockPrisma.cart.deleteMany.mockResolvedValue({ count: 3 });

      const result = await cartService.clearSelected(1);

      expect(result).toHaveProperty('count');
      expect(mockPrisma.cart.deleteMany).toHaveBeenCalled();
    });
  });
});
