import { Context } from 'koa';
import jwt from 'jsonwebtoken';
import { config } from '../config';

// 硬编码管理员账号（生产环境应存入数据库）
const ADMIN_ACCOUNTS = [
  { id: 1, username: 'admin', password: 'admin123', nickname: '超级管理员' },
];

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
      ctx.status = 400;
      ctx.body = { code: 400, message: '用户名和密码不能为空', data: null };
      return;
    }

    const admin = ADMIN_ACCOUNTS.find(
      (a) => a.username === username && a.password === password
    );

    if (!admin) {
      ctx.status = 401;
      ctx.body = { code: 401, message: '用户名或密码错误', data: null };
      return;
    }

    const payload: AdminPayload = {
      adminId: admin.id,
      username: admin.username,
      role: 'admin',
    };

    const token = jwt.sign(payload, config.jwtSecret, {
      expiresIn: config.jwtExpiresIn,
    } as jwt.SignOptions);

    ctx.body = {
      code: 0,
      message: '登录成功',
      data: {
        token,
        admin: {
          id: admin.id,
          username: admin.username,
          nickname: admin.nickname,
        },
      },
    };
  },

  /**
   * GET /api/admin/profile
   * 获取管理员信息
   */
  async getProfile(ctx: Context) {
    const user = ctx.state.user as AdminPayload;

    if (!user) {
      ctx.status = 401;
      ctx.body = { code: 401, message: '未登录', data: null };
      return;
    }

    const admin = ADMIN_ACCOUNTS.find((a) => a.id === user.adminId);

    if (!admin) {
      ctx.status = 404;
      ctx.body = { code: 404, message: '管理员不存在', data: null };
      return;
    }

    ctx.body = {
      code: 0,
      message: 'success',
      data: {
        id: admin.id,
        username: admin.username,
        nickname: admin.nickname,
      },
    };
  },
};
