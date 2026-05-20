import { Context, Next } from 'koa';
import { verifyUserToken, verifyAdminToken } from '../utils/jwt';

export interface UserPayload {
  userId: number;
  type: 'user';
}

export interface AdminPayload {
  adminId: number;
  username: string;
  role: string;
  type: 'admin';
}

/**
 * 管理员鉴权中间件
 */
export async function adminAuth(ctx: Context, next: Next) {
  const token = ctx.headers.authorization?.replace('Bearer ', '');

  if (!token) {
    ctx.status = 401;
    ctx.body = { code: 401, message: '未登录', data: null };
    return;
  }

  try {
    const payload = verifyAdminToken(token);
    ctx.state.admin = { ...payload, type: 'admin' } as AdminPayload;
    await next();
  } catch {
    ctx.status = 401;
    ctx.body = { code: 401, message: '登录已过期', data: null };
  }
}

/**
 * 统一鉴权中间件（同时支持用户和管理员）
 * 通过 token 内容自动识别身份类型
 */
export async function auth(ctx: Context, next: Next) {
  const token = ctx.headers.authorization?.replace('Bearer ', '');

  if (!token) {
    ctx.status = 401;
    ctx.body = { code: 401, message: '未登录', data: null };
    return;
  }

  try {
    const payload = verifyAdminToken(token);
    ctx.state.admin = { ...payload, type: 'admin' } as AdminPayload;
    ctx.state.user = null;
    await next();
  } catch {
    try {
      const payload = verifyUserToken(token);
      ctx.state.user = { userId: payload.userId, type: 'user' } as UserPayload;
      ctx.state.admin = null;
      await next();
    } catch {
      ctx.status = 401;
      ctx.body = { code: 401, message: '登录已过期', data: null };
    }
  }
}

/**
 * 用户鉴权中间件（只支持用户 token）
 * 如果是管理员 token，返回 403
 */
export async function userAuth(ctx: Context, next: Next) {
  const token = ctx.headers.authorization?.replace('Bearer ', '');

  if (!token) {
    ctx.status = 401;
    ctx.body = { code: 401, message: '未登录', data: null };
    return;
  }

  try {
    // 先尝试验证为用户token
    const payload = verifyUserToken(token);
    ctx.state.user = { userId: payload.userId, type: 'user' } as UserPayload;
    ctx.state.admin = null;
    await next();
  } catch {
    try {
      // 再尝试验证为管理员token
      const _payload = verifyAdminToken(token);
      // 管理员 token 不允许访问用户接口
      ctx.status = 403;
      ctx.body = { code: 403, message: '需要用户权限', data: null };
      return;
    } catch {
      ctx.status = 401;
      ctx.body = { code: 401, message: '登录已过期', data: null };
    }
  }
}