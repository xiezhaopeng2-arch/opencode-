import { User } from '@prisma/client';
import { prisma } from '../utils/prisma';
import { getWxSession } from '../utils/wechat';
import { generateUserToken, verifyUserToken, verifyAdminToken } from '../utils/jwt';
import bcrypt from 'bcryptjs';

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

// 验证码存储（生产环境应使用 Redis）
const verificationCodes = new Map<string, { code: string; expiresAt: number }>();

// 登录失败尝试记录（生产环境应使用 Redis）
const loginAttempts = new Map<string, { count: number; lockedUntil: number }>();

// 验证码有效期（分钟）
const CODE_EXPIRY_MINUTES = 5;
// 登录锁定阈值
const LOGIN_MAX_ATTEMPTS = 5;
// 登录锁定时间（分钟）
const LOGIN_LOCKOUT_MINUTES = 15;

function generateResetCode(): string {
  return Math.random().toString().substring(2, 8).padStart(6, '0');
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
   * 邮箱密码登录（带暴力破解防护）
   * @param email 邮箱
   * @param password 密码
   * @returns 包含 JWT token 和用户信息
   */
  async emailLogin(email: string, password: string): Promise<EmailLoginResult> {
    console.log('[AUTH service] emailLogin called with email:', email);
    // 检查登录锁定
    const attempts = loginAttempts.get(email);
    if (attempts && attempts.lockedUntil > Date.now()) {
      const remainingMinutes = Math.ceil((attempts.lockedUntil - Date.now()) / 60000);
      console.log('[AUTH service] account locked, remaining minutes:', remainingMinutes);
      throw new Error(`登录失败次数过多，请 ${remainingMinutes} 分钟后再试`);
    }

    const user = await prisma.user.findUnique({ where: { email } });
    console.log('[AUTH service] user lookup result:', user ? `found (id=${user.id})` : 'not found');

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
      // 记录失败尝试
      const currentAttempts = loginAttempts.get(email) || { count: 0, lockedUntil: 0 };
      currentAttempts.count += 1;

      if (currentAttempts.count >= LOGIN_MAX_ATTEMPTS) {
        currentAttempts.lockedUntil = Date.now() + LOGIN_LOCKOUT_MINUTES * 60 * 1000;
        loginAttempts.set(email, currentAttempts);
        throw new Error(`登录失败次数过多，账户已锁定 ${LOGIN_LOCKOUT_MINUTES} 分钟`);
      }

      loginAttempts.set(email, currentAttempts);
      const remainingAttempts = LOGIN_MAX_ATTEMPTS - currentAttempts.count;
      throw new Error(`密码错误，剩余 ${remainingAttempts} 次尝试机会`);
    }

    // 登录成功，清除失败记录
    loginAttempts.delete(email);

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
   * 发送邮箱验证码
   * @param email 邮箱
   * @param purpose 用途：'register' | 'reset-password'
   */
  async sendEmailVerificationCode(email: string, purpose: 'register' | 'reset-password' = 'register'): Promise<void> {
    const existingUser = await prisma.user.findUnique({ where: { email } });

    if (purpose === 'register' && existingUser) {
      throw new Error('该邮箱已被注册');
    }

    if (purpose === 'reset-password' && !existingUser) {
      throw new Error('该邮箱未注册');
    }

    const code = generateResetCode();
    const expiresAt = Date.now() + CODE_EXPIRY_MINUTES * 60 * 1000;

    verificationCodes.set(email, { code, expiresAt });

    console.log(`[邮箱验证码] 发送到 ${email}: ${code} (用途: ${purpose})`);

    // TODO: 实现真实的邮件发送
    // await sendEmail(email, '您的验证码', `您的验证码是: ${code}，${CODE_EXPIRY_MINUTES}分钟内有效`);
  },

  /**
   * 验证邮箱验证码
   * @param email 邮箱
   * @param code 验证码
   * @param purpose 用途
   */
  async verifyEmailCode(email: string, code: string, _purpose: 'register' | 'reset-password' = 'register'): Promise<void> {
    const stored = verificationCodes.get(email);

    if (!stored) {
      throw new Error('请先获取验证码');
    }

    if (Date.now() > stored.expiresAt) {
      verificationCodes.delete(email);
      throw new Error('验证码已过期，请重新获取');
    }

    if (stored.code !== code) {
      throw new Error('验证码错误');
    }

    // 验证成功后删除验证码
    verificationCodes.delete(email);
  },

  /**
   * 验证密码重置验证码
   * @param email 邮箱
   * @param code 验证码
   */
  async verifyResetCode(email: string, code: string): Promise<void> {
    const stored = verificationCodes.get(email);

    if (!stored) {
      throw new Error('请先获取验证码');
    }

    if (Date.now() > stored.expiresAt) {
      verificationCodes.delete(email);
      throw new Error('验证码已过期，请重新获取');
    }

    if (stored.code !== code) {
      throw new Error('验证码错误');
    }

    // 验证成功后删除验证码
    verificationCodes.delete(email);
  },

  /**
   * 发送重置密码验证码
   * @param email 用户邮箱
   */
  async sendResetCode(email: string): Promise<void> {
    const code = generateResetCode();
    const expiresAt = Date.now() + CODE_EXPIRY_MINUTES * 60 * 1000;
    verificationCodes.set(email, { code, expiresAt });
    // TODO: 实际项目中应调用邮件服务发送验证码
    console.log(`[DEV] 重置验证码: ${email} -> ${code}`);
  },



  /**
   * 验证用户 token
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

  /**
   * 重置密码
   * @param email 邮箱
   * @param newPassword 新密码
   */
  async resetPassword(email: string, newPassword: string): Promise<void> {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new Error('该邮箱未注册');
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { email },
      data: { passwordHash },
    });
  },
};