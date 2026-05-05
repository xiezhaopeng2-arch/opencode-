import { Context } from 'koa';
import { success, fail } from '../utils/response';
import path from 'path';
import fs from 'fs';

interface ProductImageFile {
  file?: {
    filepath: string;
    originalFilename?: string;
    mimetype?: string;
    size: number;
  };
}

export const productUploadController = {
  /**
   * POST /api/upload/product-images
   * 上传商品图片
   */
  async uploadProductImages(ctx: Context) {
    try {
      const files = (ctx.request as unknown as { files: ProductImageFile }).files;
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
      const filename = `product_${Date.now()}${ext}`;
      
      // 确保上传目录存在
      const uploadDir = path.join(process.cwd(), 'uploads', 'products');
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
      const imageUrl = `/uploads/products/${filename}`;
      
      success(ctx, { url: imageUrl }, '图片上传成功');
    } catch (error) {
      const message = error instanceof Error ? error.message : '图片上传失败';
      fail(ctx, message, 500);
    }
  }
};