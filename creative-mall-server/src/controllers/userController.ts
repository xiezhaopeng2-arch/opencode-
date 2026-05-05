import { Context } from 'koa';
import { userService, CreateAddressData } from '../services/userService';
import { success, fail } from '../utils/response';
import { UserPayload } from '../middlewares/auth';
import path from 'path';
import fs from 'fs';

export const userController = {
  /**
   * GET /api/user/profile
   * 获取用户信息
   */
  async getProfile(ctx: Context) {
    const user = ctx.state.user as UserPayload;
    
    try {
      const profile = await userService.getProfile(user.userId);
      
      if (!profile) {
        return fail(ctx, '用户不存在', 404);
      }

      success(ctx, {
        id: profile.id,
        openid: profile.openid,
        phone: profile.phone,
        nickname: profile.nickname,
        avatar: profile.avatar,
        gender: profile.gender,
        birthday: profile.birthday,
        email: profile.email,
        points: profile.points,
        balance: profile.balance.toString(),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : '获取用户信息失败';
      fail(ctx, message, 500);
    }
  },

  /**
   * PUT /api/user/profile
   * 更新用户信息
   */
  async updateProfile(ctx: Context) {
    const user = ctx.state.user as UserPayload;
    const data = ctx.request.body as { 
      nickname?: string; 
      avatar?: string; 
      gender?: number;
      birthday?: string;
      email?: string;
    };

    try {
      const updated = await userService.updateProfile(user.userId, data);

      success(ctx, {
        id: updated.id,
        openid: updated.openid,
        phone: updated.phone,
        nickname: updated.nickname,
        avatar: updated.avatar,
        gender: updated.gender,
        birthday: updated.birthday,
        email: updated.email,
        points: updated.points,
        balance: updated.balance.toString(),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : '更新用户信息失败';
      fail(ctx, message, 500);
    }
  },

  /**
   * GET /api/user/addresses
   * 获取地址列表
   */
  async getAddresses(ctx: Context) {
    const user = ctx.state.user as UserPayload;

    try {
      const addresses = await userService.getAddresses(user.userId);

      success(ctx, addresses.map(addr => ({
        id: addr.id,
        consignee: addr.consignee,
        phone: addr.phone,
        province: addr.province,
        city: addr.city,
        district: addr.district,
        address: addr.address,
        isDefault: addr.isDefault,
      })));
    } catch (error) {
      const message = error instanceof Error ? error.message : '获取地址列表失败';
      fail(ctx, message, 500);
    }
  },

  /**
   * POST /api/user/addresses
   * 新增地址
   */
  async createAddress(ctx: Context) {
    const user = ctx.state.user as UserPayload;
    const data = ctx.request.body as CreateAddressData;

    // 验证必填字段
    if (!data.consignee || !data.phone || !data.province || !data.city || !data.district || !data.address) {
      return fail(ctx, '请填写完整的地址信息', 400);
    }

    try {
      const address = await userService.createAddress(user.userId, data);

      success(ctx, {
        id: address.id,
        consignee: address.consignee,
        phone: address.phone,
        province: address.province,
        city: address.city,
        district: address.district,
        address: address.address,
        isDefault: address.isDefault,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : '创建地址失败';
      fail(ctx, message, 500);
    }
  },

  /**
   * PUT /api/user/addresses/:id
   * 更新地址
   */
  async updateAddress(ctx: Context) {
    const user = ctx.state.user as UserPayload;
    const addressId = parseInt(ctx.params.id, 10);
    const data = ctx.request.body as CreateAddressData;

    if (isNaN(addressId)) {
      return fail(ctx, '无效的地址ID', 400);
    }

    // 验证必填字段
    if (!data.consignee || !data.phone || !data.province || !data.city || !data.district || !data.address) {
      return fail(ctx, '请填写完整的地址信息', 400);
    }

    try {
      // 验证地址归属
      const existing = await userService.getAddress(user.userId, addressId);
      if (!existing) {
        return fail(ctx, '地址不存在', 404);
      }

      const address = await userService.updateAddress(user.userId, addressId, data);

      success(ctx, {
        id: address.id,
        consignee: address.consignee,
        phone: address.phone,
        province: address.province,
        city: address.city,
        district: address.district,
        address: address.address,
        isDefault: address.isDefault,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : '更新地址失败';
      fail(ctx, message, 500);
    }
  },

  /**
   * DELETE /api/user/addresses/:id
   * 删除地址
   */
  async deleteAddress(ctx: Context) {
    const user = ctx.state.user as UserPayload;
    const addressId = parseInt(ctx.params.id, 10);

    if (isNaN(addressId)) {
      return fail(ctx, '无效的地址ID', 400);
    }

    try {
      await userService.deleteAddress(user.userId, addressId);
      success(ctx, null, '删除成功');
    } catch (error) {
      const message = error instanceof Error ? error.message : '删除地址失败';
      fail(ctx, message, 500);
    }
  },

  /**
   * POST /api/user/avatar
   * 上传用户头像
   */
  async uploadAvatar(ctx: Context) {
    const user = ctx.state.user as UserPayload;
    
    try {
      const files = (ctx.request as any).files;
      const file = files?.avatar;
      
      if (!file) {
        return fail(ctx, '请选择要上传的头像文件', 400);
      }

      // 处理单个文件或文件数组
      const uploadFile = Array.isArray(file) ? file[0] : file;
      
      // 验证文件类型
      const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedTypes.includes(uploadFile.mimetype || '')) {
        return fail(ctx, '只支持JPEG、PNG、GIF、WebP格式的图片', 400);
      }

      // 验证文件大小（最大2MB）
      const maxSize = 2 * 1024 * 1024;
      if (uploadFile.size > maxSize) {
        return fail(ctx, '头像文件大小不能超过2MB', 400);
      }

      // 生成唯一文件名
      const ext = path.extname(uploadFile.originalFilename || '.jpg');
      const filename = `avatar_${user.userId}_${Date.now()}${ext}`;
      
      // 确保上传目录存在
      const uploadDir = path.join(process.cwd(), 'uploads', 'avatars');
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
      const avatarUrl = `/uploads/avatars/${filename}`;
      
      // 更新用户头像
      await userService.updateProfile(user.userId, { avatar: avatarUrl });

      success(ctx, { avatarUrl }, '头像上传成功');
    } catch (error) {
      const message = error instanceof Error ? error.message : '头像上传失败';
      fail(ctx, message, 500);
    }
  },

  /**
   * GET /api/user/profile/completeness
   * 获取用户资料完整性
   */
  async getProfileCompleteness(ctx: Context) {
    const user = ctx.state.user as UserPayload;
    
    try {
      const result = await userService.getProfileCompleteness(user.userId);
      success(ctx, result);
    } catch (error) {
      const message = error instanceof Error ? error.message : '获取资料完整性失败';
      fail(ctx, message, 500);
    }
  },
};
