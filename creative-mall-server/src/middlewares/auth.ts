import { Context, Next } from 'koa';
import jwt from 'jsonwebtoken';
import { config } from '../config';

export interface AuthPayload {
  userId: number;
}

// 预留：JWT 鉴权中间件
export async function auth(ctx: Context, next: Next) {
  const token = ctx.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    ctx.status = 401;
    ctx.body = { code: 401, message: '未登录', data: null };
    return;
  }
  
  try {
    const payload = jwt.verify(token, config.jwtSecret) as AuthPayload;
    ctx.state.user = payload;
    await next();
  } catch {
    ctx.status = 401;
    ctx.body = { code: 401, message: '登录已过期', data: null };
  }
}
