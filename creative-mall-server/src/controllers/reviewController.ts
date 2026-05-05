import { Context } from 'koa';
import { reviewService } from '../services/reviewService';
import { success, fail } from '../utils/response';
import path from 'path';
import fs from 'fs';

interface ReviewQuery {
  page?: number;
  pageSize?: number;
  sortBy?: 'newest' | 'rating' | 'oldest';
  hasImage?: string;
  rating?: number;
}

interface ReviewImageFile {
  file?: {
    filepath: string;
    originalFilename?: string;
    mimetype?: string;
    size: number;
  };
}

export const reviewController = {
  /**
   * POST /api/reviews
   * 提交评论
   */
  async createReview(ctx: Context) {
    const { productId, orderId, rating, content, isAnonymous, images } = ctx.request.body as {
      productId: number;
      orderId?: number;
      rating: number;
      content?: string;
      isAnonymous?: boolean;
      images?: string[];
    };

    // 参数验证
    if (!productId || !rating) {
      return fail(ctx, '缺少必要参数', 400);
    }

    if (rating < 1 || rating > 5) {
      return fail(ctx, '评分必须在1-5之间', 400);
    }

    if (content && content.length > 500) {
      return fail(ctx, '评论内容不能超过500字', 400);
    }

    if (images && images.length > 3) {
      return fail(ctx, '最多上传3张图片', 400);
    }

    try {
      const userId = ctx.state.user?.id; // 从JWT中获取用户ID
      if (!userId) {
        return fail(ctx, '用户未登录', 401);
      }

      const review = await reviewService.createReview({
        productId,
        userId,
        orderId,
        rating,
        content,
        isAnonymous: isAnonymous || false,
        images: images || [],
      });

      success(ctx, review, '评论提交成功');
    } catch (error) {
      const message = error instanceof Error ? error.message : '提交评论失败';
      fail(ctx, message, 500);
    }
  },

  /**
   * GET /api/products/:productId/reviews
   * 获取商品评论列表
   */
  async getProductReviews(ctx: Context) {
    const productId = parseInt(ctx.params.productId);
    const query = ctx.query as ReviewQuery;
    const { page = 1, pageSize = 10, sortBy = 'newest', hasImage, rating } = query;

    if (!productId) {
      return fail(ctx, '缺少商品ID', 400);
    }

    try {
      const result = await reviewService.getProductReviews(productId, {
        page: Number(page),
        pageSize: Number(pageSize),
        sortBy: sortBy as 'newest' | 'rating' | 'oldest',
        hasImage: hasImage === 'true' ? true : undefined,
        rating: rating ? Number(rating) : undefined,
      });

      success(ctx, result);
    } catch (error) {
      const message = error instanceof Error ? error.message : '获取评论列表失败';
      fail(ctx, message, 500);
    }
  },

  /**
   * GET /api/users/:userId/reviews
   * 获取用户评论列表
   */
  async getUserReviews(ctx: Context) {
    const userId = parseInt(ctx.params.userId);
    const { page = 1, pageSize = 10 } = ctx.query as {
      page?: number;
      pageSize?: number;
    };

    if (!userId) {
      return fail(ctx, '缺少用户ID', 400);
    }

    try {
      const result = await reviewService.getUserReviews(userId, {
        page: Number(page),
        pageSize: Number(pageSize),
      });

      success(ctx, result);
    } catch (error) {
      const message = error instanceof Error ? error.message : '获取用户评论失败';
      fail(ctx, message, 500);
    }
  },

  /**
   * GET /api/reviews/:id
   * 获取评论详情
   */
  async getReviewDetail(ctx: Context) {
    const reviewId = parseInt(ctx.params.id);

    if (!reviewId) {
      return fail(ctx, '缺少评论ID', 400);
    }

    try {
      const review = await reviewService.getReviewDetail(reviewId);
      if (!review) {
        return fail(ctx, '评论不存在', 404);
      }

      success(ctx, review);
    } catch (error) {
      const message = error instanceof Error ? error.message : '获取评论详情失败';
      fail(ctx, message, 500);
    }
  },

  /**
   * DELETE /api/reviews/:id
   * 删除评论
   */
  async deleteReview(ctx: Context) {
    const reviewId = parseInt(ctx.params.id);

    if (!reviewId) {
      return fail(ctx, '缺少评论ID', 400);
    }

    try {
      const userId = ctx.state.user?.id; // 从JWT中获取用户ID
      if (!userId) {
        return fail(ctx, '用户未登录', 401);
      }

      const isAdmin = ctx.state.user?.role === 'admin'; // 检查是否是管理员
      const result = await reviewService.deleteReview(reviewId, userId, isAdmin);

      if (!result) {
        return fail(ctx, '删除评论失败', 400);
      }

      success(ctx, { message: '删除成功' });
    } catch (error) {
      const message = error instanceof Error ? error.message : '删除评论失败';
      fail(ctx, message, 500);
    }
  },

  /**
   * PUT /api/reviews/:id/status
   * 更新评论状态（管理员功能）
   */
  async updateReviewStatus(ctx: Context) {
    const reviewId = parseInt(ctx.params.id);
    const { status } = ctx.request.body as { status: number };

    if (!reviewId || status === undefined) {
      return fail(ctx, '缺少必要参数', 400);
    }

    try {
      const isAdmin = ctx.state.user?.role === 'admin';
      if (!isAdmin) {
        return fail(ctx, '权限不足', 403);
      }

      const result = await reviewService.updateReviewStatus(reviewId, status);
      if (!result) {
        return fail(ctx, '更新评论状态失败', 400);
      }

      success(ctx, { message: '更新成功' });
    } catch (error) {
      const message = error instanceof Error ? error.message : '更新评论状态失败';
      fail(ctx, message, 500);
    }
  },

  /**
   * POST /api/upload/review-images
   * 上传评论图片
   */
  async uploadReviewImages(ctx: Context) {
    const user = ctx.state.user;
    
    try {
      const files = (ctx.request as unknown as { files: ReviewImageFile }).files;
      const file = files?.file;
      
      if (!file) {
        return fail(ctx, '请选择要上传的图片文件', 400);
      }

      // 处理单个文件或文件数组
      const uploadFile = Array.isArray(file) ? file[0] : file;
      
      // 验证文件类型
      const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedTypes.includes(uploadFile.mimetype || '')) {
        return fail(ctx, '只支持JPEG、PNG、GIF、WebP格式的图片', 400);
      }

      // 验证文件大小（最大5MB）
      const maxSize = 5 * 1024 * 1024;
      if (uploadFile.size > maxSize) {
        return fail(ctx, '图片文件大小不能超过5MB', 400);
      }

      // 生成唯一文件名
      const ext = path.extname(uploadFile.originalFilename || '.jpg');
      const filename = `review_${user?.id || 'guest'}_${Date.now()}${ext}`;
      
      // 确保上传目录存在
      const uploadDir = path.join(process.cwd(), 'uploads', 'reviews');
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }

      // 移动文件到上传目录
      const filePath = path.join(uploadDir, filename);
      const reader = fs.createReadStream(uploadFile.filepath);
      const writer = fs.createWriteStream(filePath);
      
      await new Promise<void>((resolve, reject) => {
        reader.pipe(writer);
        writer.on('finish', () => resolve());
        writer.on('error', reject);
      });

      // 生成访问URL
      const imageUrl = `/uploads/reviews/${filename}`;
      
      success(ctx, { url: imageUrl }, '图片上传成功');
    } catch (error) {
      const message = error instanceof Error ? error.message : '图片上传失败';
      fail(ctx, message, 500);
    }
  },
};