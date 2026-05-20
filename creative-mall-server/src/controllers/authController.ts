import { Context } from 'koa';
import { authService } from '../services/authService';
import { success, fail } from '../utils/response';

export const authController = {
  /**
   * POST /api/auth/wx-login
   * 微信登录
   */
  async wxLogin(ctx: Context) {
    const { code } = ctx.request.body as { code: string };

    if (!code) {
      return fail(ctx, '缺少登录凭证', 400);
    }

    try {
      const { token, user } = await authService.wxLogin(code);

      success(ctx, {
        token,
        userInfo: {
          id: user.id,
          nickname: user.nickname,
          avatar: user.avatar,
          points: user.points,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : '登录失败';
      fail(ctx, message, 500);
    }
  },

  /**
   * POST /api/auth/email-login
   * 邮箱密码登录
   */
  async emailLogin(ctx: Context) {
    const rawBody = ctx.request.body;
    console.log('[AUTH] email-login raw body type:', typeof rawBody, 'value:', JSON.stringify(rawBody));
    const { email, password } = rawBody as { email: string; password: string };
    console.log('[AUTH] email-login parsed - email:', email, 'password:', password ? '(provided)' : '(missing)');

    if (!email || !password) {
      return fail(ctx, '邮箱和密码不能为空', 400);
    }

    try {
      const { token, user } = await authService.emailLogin(email, password);

      success(ctx, {
        token,
        userInfo: {
          id: user.id,
          nickname: user.nickname,
          avatar: user.avatar,
          points: user.points,
          email: user.email,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : '登录失败';
      fail(ctx, message, 400);
    }
  },

  /**
   * POST /api/auth/send-email-code
   * 发送邮箱验证码（注册用）
   */
  async sendEmailCode(ctx: Context) {
    const { email } = ctx.request.body as { email: string };

    if (!email) {
      return fail(ctx, '邮箱不能为空', 400);
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return fail(ctx, '请输入有效的邮箱地址', 400);
    }

    try {
      await authService.sendEmailVerificationCode(email, 'register');
      success(ctx, { message: '验证码已发送到邮箱' });
    } catch (error) {
      const message = error instanceof Error ? error.message : '发送失败';
      fail(ctx, message, 400);
    }
  },

  /**
   * POST /api/auth/email-register
   * 邮箱密码注册
   */
  async emailRegister(ctx: Context) {
    const { email, password, nickname, verificationCode } = ctx.request.body as {
      email: string;
      password: string;
      nickname?: string;
      verificationCode?: string;
    };

    if (!email || !password) {
      return fail(ctx, '邮箱和密码不能为空', 400);
    }

    // 密码强度验证
    if (password.length < 8) {
      return fail(ctx, '密码长度至少8位', 400);
    }

    if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
      return fail(ctx, '密码必须包含字母和数字', 400);
    }

    // 验证码验证（可选）
    if (verificationCode) {
      try {
        await authService.verifyEmailCode(email, verificationCode, 'register');
      } catch (error) {
        const message = error instanceof Error ? error.message : '验证码验证失败';
        return fail(ctx, message, 400);
      }
    }

    try {
      const { token, user } = await authService.emailRegister(email, password, nickname || '新用户');

      success(ctx, {
        token,
        userInfo: {
          id: user.id,
          nickname: user.nickname,
          avatar: user.avatar,
          points: user.points,
          email: user.email,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : '注册失败';
      fail(ctx, message, 400);
    }
  },

  /**
   * POST /api/auth/send-reset-code
   * 发送密码重置验证码到邮箱
   */
  async sendResetCode(ctx: Context) {
    const { email } = ctx.request.body as { email: string };

    if (!email) {
      return fail(ctx, '邮箱不能为空', 400);
    }

    // 验证邮箱格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return fail(ctx, '请输入有效的邮箱地址', 400);
    }

    // 检查用户是否存在
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return fail(ctx, '该邮箱未注册', 400);
    }

    try {
      await authService.sendResetCode(email);
      success(ctx, { message: '验证码已发送到邮箱' });
    } catch (error) {
      const message = error instanceof Error ? error.message : '发送失败';
      fail(ctx, message, 500);
    }
  },

  /**
   * POST /api/auth/reset-password
   * 重置密码（需要邮箱验证码）
   */
  async resetPassword(ctx: Context) {
    const { email, newPassword, verificationCode } = ctx.request.body as {
      email: string;
      newPassword: string;
      verificationCode: string;
    };

    if (!email || !newPassword || !verificationCode) {
      return fail(ctx, '邮箱、新密码和验证码不能为空', 400);
    }

    // 验证码校验
    try {
      await authService.verifyResetCode(email, verificationCode);
    } catch (error) {
      const message = error instanceof Error ? error.message : '验证码验证失败';
      return fail(ctx, message, 400);
    }

    // 密码强度验证
    if (newPassword.length < 8) {
      return fail(ctx, '密码长度至少8位', 400);
    }

    if (!/[a-zA-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      return fail(ctx, '密码必须包含字母和数字', 400);
    }

    try {
      await authService.resetPassword(email, newPassword);

      success(ctx, {
        message: '密码重置成功',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : '密码重置失败';
      fail(ctx, message, 400);
    }
  },
};
