import { Context } from 'koa';
import { customerService } from '../services/customerService';
import { success, fail } from '../utils/response';
import path from 'path';
import fs from 'fs';

export const customerServiceController = {
  /**
   * POST /api/customer-service/messages
   * 发送客服消息
   */
  async sendMessage(ctx: Context) {
    const { content, type = 'text', orderId } = ctx.request.body as {
      content: string;
      type?: string;
      orderId?: number;
    };

    if (!content || !content.trim()) {
      return fail(ctx, '消息内容不能为空', 400);
    }

    const validTypes = ['text', 'image'];
    if (!validTypes.includes(type)) {
      return fail(ctx, '消息类型无效', 400);
    }

    try {
      const userId = ctx.state.user?.userId;
      if (!userId) {
        return fail(ctx, '用户未登录', 401);
      }

      const message = await customerService.sendMessage({
        userId,
        content,
        type,
        orderId,
      });

      success(ctx, message, '消息发送成功');
    } catch (error) {
      const message = error instanceof Error ? error.message : '发送消息失败';
      fail(ctx, message, 500);
    }
  },

  /**
   * GET /api/customer-service/messages
   * 获取用户的消息列表
   */
  async getUserMessages(ctx: Context) {
    const { page = '1', pageSize = '20' } = ctx.query as {
      page?: string;
      pageSize?: string;
    };

    try {
      const userId = ctx.state.user?.userId;
      if (!userId) {
        return fail(ctx, '用户未登录', 401);
      }

      const result = await customerService.getUserMessages(userId, {
        page: parseInt(page),
        pageSize: parseInt(pageSize),
      });

      success(ctx, result);
    } catch (error) {
      const message = error instanceof Error ? error.message : '获取消息列表失败';
      fail(ctx, message, 500);
    }
  },

  /**
   * POST /api/customer-service/upload
   * 上传客服图片
   */
  async uploadImage(ctx: Context) {
    try {
      const files = (ctx.request as any).files;
      const file = files?.file;

      if (!file) {
        return fail(ctx, '请选择要上传的图片', 400);
      }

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

      const userId = ctx.state.user?.userId || 'guest';
      const ext = path.extname(uploadFile.originalFilename || '.jpg');
      const filename = `customer_service_${userId}_${Date.now()}${ext}`;

      // 确保上传目录存在
      const uploadDir = path.join(process.cwd(), 'uploads', 'customer-service');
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
      const imageUrl = `/uploads/customer-service/${filename}`;

      success(ctx, { url: imageUrl }, '图片上传成功');
    } catch (error) {
      const message = error instanceof Error ? error.message : '图片上传失败';
      fail(ctx, message, 500);
    }
  },
};
