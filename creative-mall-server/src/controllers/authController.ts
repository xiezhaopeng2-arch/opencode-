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
    const { email, password } = ctx.request.body as { email: string; password: string };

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

    try {
      // 如果有验证码，先验证
      if (verificationCode) {
        // 这里可以添加验证码验证逻辑
        // 目前简化处理，实际应该验证验证码
      }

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
   * POST /api/auth/reset-password
   * 重置密码（简化版，无需验证码）
   */
  async resetPassword(ctx: Context) {
    const { email, newPassword } = ctx.request.body as {
      email: string;
      newPassword: string;
    };

    if (!email || !newPassword) {
      return fail(ctx, '邮箱和新密码不能为空', 400);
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
