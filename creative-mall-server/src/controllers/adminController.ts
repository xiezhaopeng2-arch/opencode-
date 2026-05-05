import { Context } from 'koa';
import bcrypt from 'bcrypt';
import { prisma } from '../utils/prisma';
import { generateAdminToken, verifyToken } from '../utils/jwt';
import { success, fail } from '../utils/response';

export interface AdminPayload {
  adminId: number;
  username: string;
  role: string;
}

export const adminController = {
  /**
   * POST /api/admin/login
   * 管理员登录
   */
  async login(ctx: Context) {
    const { username, password } = ctx.request.body as { username: string; password: string };

    if (!username || !password) {
      return fail(ctx, '用户名和密码不能为空', 400);
    }

    try {
      const admin = await prisma.admin.findUnique({
        where: { username },
      });

      if (!admin) {
        return fail(ctx, '用户名或密码错误', 401);
      }

      if (admin.status === 0) {
        return fail(ctx, '账号已被禁用', 401);
      }

      const passwordValid = await bcrypt.compare(password, admin.password);
      if (!passwordValid) {
        return fail(ctx, '用户名或密码错误', 401);
      }

      const token = generateAdminToken({
        adminId: admin.id,
        username: admin.username,
        role: admin.role,
      });

      success(ctx, {
        token,
        admin: {
          id: admin.id,
          username: admin.username,
          nickname: admin.nickname,
          role: admin.role,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : '登录失败';
      fail(ctx, message, 500);
    }
  },

  /**
   * GET /api/admin/profile
   * 获取管理员信息
   */
  async getProfile(ctx: Context) {
    const payload = ctx.state.user as AdminPayload;

    if (!payload || !payload.adminId) {
      return fail(ctx, '未登录', 401);
    }

    try {
      const admin = await prisma.admin.findUnique({
        where: { id: payload.adminId },
      });

      if (!admin) {
        return fail(ctx, '管理员不存在', 404);
      }

      success(ctx, {
        id: admin.id,
        username: admin.username,
        nickname: admin.nickname,
        role: admin.role,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : '获取管理员信息失败';
      fail(ctx, message, 500);
    }
  },
};