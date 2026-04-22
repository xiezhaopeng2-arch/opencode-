import { reviewService } from '../src/services/reviewService';

// 模拟 Prisma Client
jest.mock('@prisma/client', () => {
  const mockPrisma = {
    product: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    review: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      count: jest.fn(),
      delete: jest.fn(),
      update: jest.fn(),
    },
    reviewImage: {
      createMany: jest.fn(),
    },
  };
  return { PrismaClient: jest.fn(() => mockPrisma) };
});

describe('reviewService', () => {
  let mockPrisma: any;

  beforeEach(() => {
    jest.clearAllMocks();
    mockPrisma = new (require('@prisma/client').PrismaClient)();
  });

  describe('createReview', () => {
    it('应该成功创建评论', async () => {
      // 模拟数据
      const reviewData = {
        productId: 1,
        userId: 1,
        orderId: 1,
        rating: 5,
        content: '非常好的商品！',
        isAnonymous: false,
        images: ['http://example.com/image1.jpg', 'http://example.com/image2.jpg'],
      };

      const mockProduct = {
        id: 1,
        name: '测试商品',
      };

      const mockReview = {
        id: 1,
        ...reviewData,
        status: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // 模拟函数返回
      mockPrisma.product.findUnique.mockResolvedValue(mockProduct);
      mockPrisma.review.create.mockResolvedValue(mockReview);
      mockPrisma.reviewImage.createMany.mockResolvedValue({ count: 2 });
      mockPrisma.review.findUnique.mockResolvedValue({
        ...mockReview,
        user: { id: 1, nickname: '测试用户', avatar: '' },
        product: { id: 1, name: '测试商品', images: '[]', salePrice: 100 },
        images: [
          { id: 1, url: 'http://example.com/image1.jpg', sort: 0 },
          { id: 2, url: 'http://example.com/image2.jpg', sort: 1 },
        ],
      });
      mockPrisma.review.findMany.mockResolvedValue([]);

      // 执行测试
      const result = await reviewService.createReview(reviewData);

      // 验证结果
      expect(mockPrisma.product.findUnique).toHaveBeenCalledWith({
        where: { id: reviewData.productId },
      });
      expect(mockPrisma.review.create).toHaveBeenCalledWith({
        data: {
          productId: reviewData.productId,
          userId: reviewData.userId,
          orderId: reviewData.orderId,
          rating: reviewData.rating,
          content: reviewData.content,
          isAnonymous: reviewData.isAnonymous,
          status: 1,
        },
      });
      expect(mockPrisma.reviewImage.createMany).toHaveBeenCalledWith({
        data: reviewData.images.map((url, index) => ({
          reviewId: mockReview.id,
          url,
          sort: index,
        })),
      });
      expect(result).toBeDefined();
      if (result) {
        expect(result.id).toBe(mockReview.id);
      }
    });

    it('应该在商品不存在时抛出错误', async () => {
      const reviewData = {
        productId: 999,
        userId: 1,
        rating: 5,
        content: '测试评论',
        isAnonymous: false,
        images: [],
      };

      mockPrisma.product.findUnique.mockResolvedValue(null);

      await expect(reviewService.createReview(reviewData)).rejects.toThrow('商品不存在');
    });
  });

  describe('getProductReviews', () => {
    it('应该成功获取商品评论列表', async () => {
      const productId = 1;
      const query = {
        page: 1,
        pageSize: 10,
        sortBy: 'newest' as const,
      };

      const mockReviews = [
        {
          id: 1,
          productId,
          userId: 1,
          rating: 5,
          content: '非常好的商品！',
          isAnonymous: false,
          createdAt: new Date(),
          user: { id: 1, nickname: '测试用户', avatar: '' },
          images: [{ id: 1, url: 'http://example.com/image1.jpg', sort: 0 }],
        },
        {
          id: 2,
          productId,
          userId: 2,
          rating: 4,
          content: '商品不错',
          isAnonymous: true,
          createdAt: new Date(),
          user: { id: 2, nickname: '用户2', avatar: '' },
          images: [],
        },
      ];

      mockPrisma.review.findMany.mockResolvedValue(mockReviews);
      mockPrisma.review.count.mockResolvedValue(2);

      // 执行测试
      const result = await reviewService.getProductReviews(productId, query);

      // 验证结果
      expect(mockPrisma.review.findMany).toHaveBeenCalledWith({
        where: {
          productId,
          status: 1,
        },
        orderBy: { createdAt: 'desc' },
        skip: 0,
        take: 10,
        include: {
          user: {
            select: {
              id: true,
              nickname: true,
              avatar: true,
            },
          },
          images: {
            orderBy: { sort: 'asc' },
          },
        },
      });
      expect(result.list).toHaveLength(2);
      expect(result.pagination.total).toBe(2);
    });
  });

  describe('deleteReview', () => {
    it('应该成功删除评论', async () => {
      const reviewId = 1;
      const userId = 1;
      const isAdmin = false;

      const mockReview = {
        id: reviewId,
        productId: 1,
        userId,
        rating: 5,
        content: '测试评论',
        status: 1,
      };

      mockPrisma.review.findUnique.mockResolvedValue(mockReview);
      mockPrisma.review.delete.mockResolvedValue(mockReview);

      // 执行测试
      const result = await reviewService.deleteReview(reviewId, userId, isAdmin);

      // 验证结果
      expect(mockPrisma.review.findUnique).toHaveBeenCalledWith({
        where: { id: reviewId },
      });
      expect(mockPrisma.review.delete).toHaveBeenCalledWith({
        where: { id: reviewId },
      });
      expect(result).toBe(true);
    });

    it('应该在非作者和非管理员时抛出权限错误', async () => {
      const reviewId = 1;
      const userId = 2; // 不是评论作者
      const isAdmin = false;

      const mockReview = {
        id: reviewId,
        productId: 1,
        userId: 1, // 评论作者是用户1
        rating: 5,
        content: '测试评论',
        status: 1,
      };

      mockPrisma.review.findUnique.mockResolvedValue(mockReview);

      await expect(reviewService.deleteReview(reviewId, userId, isAdmin)).rejects.toThrow('权限不足');
    });
  });

  describe('getProductReviewStatistics', () => {
    it('应该成功获取商品评论统计', async () => {
      const productId = 1;

      const mockReviews = [
        { rating: 5 },
        { rating: 4 },
        { rating: 5 },
        { rating: 3 },
        { rating: 4 },
      ];

      mockPrisma.review.findMany.mockResolvedValue(mockReviews);

      // 执行测试
      const result = await reviewService.getProductReviewStatistics(productId);

      // 验证结果
      expect(mockPrisma.review.findMany).toHaveBeenCalledWith({
        where: {
          productId,
          status: 1,
        },
        select: {
          rating: true,
        },
      });
      expect(result.total).toBe(5);
      expect(result.averageRating).toBe(4.2); // (5+4+5+3+4)/5 = 4.2
      expect(result.goodRate).toBe(80); // 4个4-5星评论，4/5=80%
      expect(result.ratingDistribution['5']).toBe(2);
      expect(result.ratingDistribution['4']).toBe(2);
      expect(result.ratingDistribution['3']).toBe(1);
      expect(result.ratingDistribution['2']).toBe(0);
      expect(result.ratingDistribution['1']).toBe(0);
    });

    it('应该在没有评论时返回零统计', async () => {
      const productId = 1;

      mockPrisma.review.findMany.mockResolvedValue([]);

      // 执行测试
      const result = await reviewService.getProductReviewStatistics(productId);

      // 验证结果
      expect(result.total).toBe(0);
      expect(result.averageRating).toBe(0);
      expect(result.goodRate).toBe(0);
      expect(result.ratingDistribution['5']).toBe(0);
    });
  });
});