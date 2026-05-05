import { User } from '@prisma/client';
import { prisma } from '../utils/prisma';
import { getWxSession } from '../utils/wechat';
import { generateUserToken, generateAdminToken, verifyUserToken, verifyAdminToken } from '../utils/jwt';
import bcrypt from 'bcrypt';

export interface WxLoginResult {
  token: string;
  user: User;
}

export interface EmailLoginResult {
  token: string;
  user: User;
}

export interface TokenType {
  type: 'user' | 'admin';
  id: number;
}

export const authService = {
  /**
   * 微信登录
   * @param code 微信登录 code
   * @returns 包含 JWT token 和用户信息
   */
  async wxLogin(code: string): Promise<WxLoginResult> {
    const wxSession = await getWxSession(code);
    const { openid, unionid } = wxSession;

    let user = await prisma.user.findUnique({ where: { openid } });

    if (!user) {
      user = await prisma.user.create({
        data: {
          openid,
          unionid: unionid || null,
          nickname: '新用户',
          points: 0,
          gender: 0,
          status: 1,
        },
      });
    }

    if (user.status === 0) {
      throw new Error('用户已被禁用');
    }

    const token = generateUserToken({ userId: user.id });

    return { token, user };
  },

  /**
   * 邮箱密码登录
   * @param email 邮箱
   * @param password 密码
   * @returns 包含 JWT token 和用户信息
   */
  async emailLogin(email: string, password: string): Promise<EmailLoginResult> {
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      throw new Error('用户不存在');
    }

    if (user.status === 0) {
      throw new Error('用户已被禁用');
    }

    if (!user.passwordHash) {
      throw new Error('该账户未设置密码，请使用微信登录');
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      throw new Error('密码错误');
    }

    const token = generateUserToken({ userId: user.id });

    return { token, user };
  },

  /**
   * 邮箱密码注册
   * @param email 邮箱
   * @param password 密码
   * @param nickname 昵称
   * @returns 包含 JWT token 和用户信息
   */
  async emailRegister(email: string, password: string, nickname: string): Promise<EmailLoginResult> {
    // 检查邮箱是否已被使用
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      throw new Error('该邮箱已被注册');
    }

    // 加密密码
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // 创建新用户
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        nickname: nickname || '新用户',
        points: 0,
        gender: 0,
        status: 1,
        loginType: 'email',
        emailVerified: false,
      },
    });

    const token = generateUserToken({ userId: user.id });

    return { token, user };
  },

  /**
   * 重置密码（简化版，无需验证码）
   * @param email 邮箱
   * @param newPassword 新密码
   * @returns 是否成功
   */
  async resetPassword(email: string, newPassword: string): Promise<boolean> {
    // 查找用户
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new Error('用户不存在');
    }

    // 加密新密码
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(newPassword, saltRounds);

    // 更新用户密码
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    return true;
  },

  /**
   * 验证用户 token
   * @param token JWT token
   */
  verifyUser(token: string): { userId: number } {
    return verifyUserToken(token);
  },

  /**
   * 验证管理员 token
   * @param token JWT token
   */
  verifyAdmin(token: string): { adminId: number; username: string; role: string } {
    return verifyAdminToken(token);
  },
};