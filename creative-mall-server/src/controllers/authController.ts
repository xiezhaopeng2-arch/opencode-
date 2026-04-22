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
};
