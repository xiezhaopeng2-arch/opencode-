// 使用类型安全的 Prisma mock
import { createPrismaMock, clearAllMocks } from '../src/utils/mockPrisma';
import { MockPrismaClient } from '../src/types/prisma-mock';

const mockPrisma: MockPrismaClient = createPrismaMock();

jest.mock('../src/utils/prisma', () => ({
  prisma: mockPrisma,
}));

import { expect, describe, it, beforeEach, jest } from '@jest/globals';
import { productService } from '../src/services/productService';

describe('productService', () => {
  beforeEach(() => {
    clearAllMocks(mockPrisma);
  });

  describe('getProducts', () => {
    it('应该成功获取商品列表', async () => {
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
      mockPrisma.product.findMany.mockResolvedValue(mockProducts as any);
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

    it('应该支持按分类筛选', async () => {
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.product.count.mockResolvedValue(0);

      await productService.getProducts({
        page: 1,
        pageSize: 10,
        categoryId: 1,
      });

      expect(mockPrisma.product.findMany).toHaveBeenCalled();
    });

    it('应该支持按关键词搜索', async () => {
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.product.count.mockResolvedValue(0);

      await productService.getProducts({
        page: 1,
        pageSize: 10,
        keyword: '测试',
      });

      expect(mockPrisma.product.findMany).toHaveBeenCalled();
    });
  });

  describe('getProductById', () => {
    it('应该成功获取商品详情', async () => {
      const mockProduct = {
        id: 1,
        name: '测试商品',
        subtitle: '测试副标题',
        price: '100',
        salePrice: '90',
        stock: 10,
        sales: 5,
        images: '["http://example.com/image.jpg"]',
        content: '商品详情',
        tags: '["标签1", "标签2"]',
        categoryId: 1,
        category: { id: 1, name: '分类1' },
        skus: [],
      };
      mockPrisma.product.findUnique.mockResolvedValue(mockProduct);

      const result = await productService.getProductById(1);

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('name');
      expect(result).toHaveProperty('skus');
      expect(result).toHaveProperty('specs');
    });

    it('应该在商品不存在时返回null', async () => {
      mockPrisma.product.findUnique.mockResolvedValue(null);

      const result = await productService.getProductById(999);

      expect(result).toBeNull();
    });
  });

  describe('getSkuList', () => {
    it('应该成功获取SKU列表', async () => {
      const mockSkus = [
        {
          id: 1,
          name: 'SKU1',
          price: '100',
          stock: 10,
          image: 'http://example.com/sku.jpg',
          attributes: '{"颜色": "红色", "尺寸": "M"}',
        },
      ];
      mockPrisma.productSku.findMany.mockResolvedValue(mockSkus);

      const result = await productService.getSkuList(1);

      expect(result).toHaveLength(1);
      expect(result[0]).toHaveProperty('attributes');
    });
  });

  describe('getRecommendProducts', () => {
    it('应该成功获取推荐商品', async () => {
      const mockProducts = [
        {
          id: 1,
          name: '推荐商品',
          subtitle: '推荐副标题',
          price: '100',
          salePrice: '90',
          images: '["http://example.com/image.jpg"]',
          sales: 100,
        },
      ];
      mockPrisma.product.findMany.mockResolvedValue(mockProducts);

      const result = await productService.getRecommendProducts(5);

      expect(result).toHaveLength(1);
      expect(mockPrisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          take: 5,
          orderBy: { sales: 'desc' },
        })
      );
    });
  });
});