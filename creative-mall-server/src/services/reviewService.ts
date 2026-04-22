import { PrismaClient, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

interface CreateReviewData {
  productId: number;
  userId: number;
  orderId?: number;
  rating: number;
  content?: string;
  isAnonymous: boolean;
  images: string[];
}

interface ReviewQuery {
  page: number;
  pageSize: number;
  sortBy?: 'newest' | 'rating' | 'oldest';
  hasImage?: boolean;
  rating?: number;
}

interface ReviewStatistics {
  total: number;
  averageRating: number;
  goodRate: number;
  ratingDistribution: {
    '5': number;
    '4': number;
    '3': number;
    '2': number;
    '1': number;
  };
}

export const reviewService = {
  /**
   * 创建评论
   */
  async createReview(data: CreateReviewData) {
    const { productId, userId, orderId, rating, content, isAnonymous, images } = data;

    // 检查商品是否存在
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      throw new Error('商品不存在');
    }

    // 创建评论
    const review = await prisma.review.create({
      data: {
        productId,
        userId,
        orderId,
        rating,
        content,
        isAnonymous,
        status: 1, // 正常状态
      },
    });

    // 创建评论图片
    if (images && images.length > 0) {
      await prisma.reviewImage.createMany({
        data: images.map((url, index) => ({
          reviewId: review.id,
          url,
          sort: index,
        })),
      });
    }

    // 更新商品评论统计
    await this.updateProductReviewStats(productId);

    // 返回创建的评论（包含图片）
    return await this.getReviewDetail(review.id);
  },

  /**
   * 获取商品评论列表
   */
  async getProductReviews(productId: number, query: ReviewQuery) {
    const { page, pageSize, sortBy = 'newest', hasImage, rating } = query;

    // 构建查询条件
    const where: Prisma.ReviewWhereInput = {
      productId,
      status: 1, // 只显示正常状态的评论
    };

    if (hasImage) {
      where.images = {
        some: {}, // 有图片的评论
      };
    }

    if (rating) {
      where.rating = rating;
    }

    // 构建排序
    let orderBy: Prisma.ReviewOrderByWithRelationInput = {};
    switch (sortBy) {
      case 'newest':
        orderBy = { createdAt: 'desc' };
        break;
      case 'oldest':
        orderBy = { createdAt: 'asc' };
        break;
      case 'rating':
        orderBy = { rating: 'desc' };
        break;
      default:
        orderBy = { createdAt: 'desc' };
    }

    // 查询评论列表
    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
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
      }),
      prisma.review.count({ where }),
    ]);

    // 获取评论统计
    const statistics = await this.getProductReviewStatistics(productId);

    return {
      list: reviews.map((review) => ({
        id: review.id,
        userId: review.userId,
        user: {
          nickname: review.isAnonymous ? '匿名用户' : review.user.nickname || '用户',
          avatar: review.user.avatar || '',
        },
        rating: review.rating,
        content: review.content,
        images: review.images.map((img) => img.url),
        isAnonymous: review.isAnonymous,
        createdAt: review.createdAt.toISOString(),
      })),
      pagination: {
        page,
        pageSize,
        total,
      },
      statistics,
    };
  },

  /**
   * 获取用户评论列表
   */
  async getUserReviews(userId: number, query: { page: number; pageSize: number }) {
    const { page, pageSize } = query;

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where: {
          userId,
          status: 1,
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          product: {
            select: {
              id: true,
              name: true,
              images: true,
              salePrice: true,
            },
          },
          images: {
            orderBy: { sort: 'asc' },
          },
        },
      }),
      prisma.review.count({
        where: {
          userId,
          status: 1,
        },
      }),
    ]);

    return {
      list: reviews.map((review) => {
        const productImages = JSON.parse(review.product.images || '[]');
        return {
          id: review.id,
          productId: review.productId,
          product: {
            name: review.product.name,
            image: productImages[0] || '',
            price: review.product.salePrice,
          },
          rating: review.rating,
          content: review.content,
          images: review.images.map((img) => img.url),
          createdAt: review.createdAt.toISOString(),
        };
      }),
      pagination: {
        page,
        pageSize,
        total,
      },
    };
  },

  /**
   * 获取评论详情
   */
  async getReviewDetail(reviewId: number) {
    const review = await prisma.review.findUnique({
      where: { id: reviewId },
      include: {
        user: {
          select: {
            id: true,
            nickname: true,
            avatar: true,
          },
        },
        product: {
          select: {
            id: true,
            name: true,
            images: true,
            salePrice: true,
          },
        },
        images: {
          orderBy: { sort: 'asc' },
        },
      },
    });

    if (!review) {
      return null;
    }

    const productImages = JSON.parse(review.product.images || '[]');

    return {
      id: review.id,
      productId: review.productId,
      userId: review.userId,
      user: {
        nickname: review.isAnonymous ? '匿名用户' : review.user.nickname || '用户',
        avatar: review.user.avatar || '',
      },
      rating: review.rating,
      content: review.content,
      images: review.images.map((img) => img.url),
      isAnonymous: review.isAnonymous,
      createdAt: review.createdAt.toISOString(),
      product: {
        name: review.product.name,
        image: productImages[0] || '',
        price: review.product.salePrice,
      },
    };
  },

  /**
   * 删除评论
   */
  async deleteReview(reviewId: number, userId: number, isAdmin: boolean = false) {
    // 检查评论是否存在
    const review = await prisma.review.findUnique({
      where: { id: reviewId },
    });

    if (!review) {
      return false;
    }

    // 检查权限：只有评论作者或管理员可以删除
    if (!isAdmin && review.userId !== userId) {
      throw new Error('权限不足');
    }

    // 删除评论（级联删除图片）
    await prisma.review.delete({
      where: { id: reviewId },
    });

    // 更新商品评论统计
    await this.updateProductReviewStats(review.productId);

    return true;
  },

  /**
   * 更新评论状态（管理员功能）
   */
  async updateReviewStatus(reviewId: number, status: number) {
    const review = await prisma.review.findUnique({
      where: { id: reviewId },
    });

    if (!review) {
      return false;
    }

    await prisma.review.update({
      where: { id: reviewId },
      data: { status },
    });

    // 如果状态变为隐藏，需要更新商品评论统计
    if (status === 0) {
      await this.updateProductReviewStats(review.productId);
    }

    return true;
  },

  /**
   * 获取商品评论统计
   */
  async getProductReviewStatistics(productId: number): Promise<ReviewStatistics> {
    // 获取所有正常状态的评论
    const reviews = await prisma.review.findMany({
      where: {
        productId,
        status: 1,
      },
      select: {
        rating: true,
      },
    });

    const total = reviews.length;
    if (total === 0) {
      return {
        total: 0,
        averageRating: 0,
        goodRate: 0,
        ratingDistribution: {
          '5': 0,
          '4': 0,
          '3': 0,
          '2': 0,
          '1': 0,
        },
      };
    }

    // 计算平均分
    const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
    const averageRating = Math.round((totalRating / total) * 10) / 10;

    // 计算好评率（4-5星为好评）
    const goodReviews = reviews.filter((review) => review.rating >= 4).length;
    const goodRate = Math.round((goodReviews / total) * 100);

    // 计算评分分布
    const ratingDistribution = {
      '5': 0,
      '4': 0,
      '3': 0,
      '2': 0,
      '1': 0,
    };

    reviews.forEach((review) => {
      const ratingKey = review.rating.toString() as keyof typeof ratingDistribution;
      ratingDistribution[ratingKey]++;
    });

    return {
      total,
      averageRating,
      goodRate,
      ratingDistribution,
    };
  },

  /**
   * 更新商品评论统计
   */
  async updateProductReviewStats(productId: number) {
    const statistics = await this.getProductReviewStatistics(productId);

    await prisma.product.update({
      where: { id: productId },
      data: {
        reviewCount: statistics.total,
        averageRating: statistics.averageRating,
        goodRate: statistics.goodRate,
      },
    });
  },

  /**
   * 获取评论列表（管理员功能）
   */
  async getReviewList(query: {
    page: number;
    pageSize: number;
    keyword?: string;
    productId?: number;
    userId?: number;
    status?: number;
  }) {
    const { page, pageSize, keyword, productId, userId, status } = query;

    const where: Prisma.ReviewWhereInput = {};

    if (keyword) {
      where.OR = [
        { content: { contains: keyword } },
        { user: { nickname: { contains: keyword } } },
      ];
    }

    if (productId) {
      where.productId = productId;
    }

    if (userId) {
      where.userId = userId;
    }

    if (status !== undefined) {
      where.status = status;
    }

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          user: {
            select: {
              id: true,
              nickname: true,
              avatar: true,
            },
          },
          product: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),
      prisma.review.count({ where }),
    ]);

    return {
      list: reviews.map((review) => ({
        id: review.id,
        productId: review.productId,
        product: {
          name: review.product.name,
        },
        userId: review.userId,
        user: {
          nickname: review.user.nickname || '用户',
          avatar: review.user.avatar || '',
        },
        rating: review.rating,
        content: review.content,
        status: review.status,
        createdAt: review.createdAt.toISOString(),
      })),
      pagination: {
        page,
        pageSize,
        total,
      },
    };
  },
};