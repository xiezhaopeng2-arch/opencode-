import { Context, Next } from 'koa';
import { config } from '../config';

// 简单的内存存储用于速率限制
const requestMap = new Map<string, { count: number; resetTime: number }>();

// 清理过期记录的函数
function cleanupExpired() {
  const now = Date.now();
  for (const [key, data] of requestMap.entries()) {
    if (now > data.resetTime) {
      requestMap.delete(key);
    }
  }
}

// 速率限制中间件
export async function rateLimit(ctx: Context, next: Next) {
  // 每分钟清理一次过期记录
  if (Math.random() < 0.01) { // 1%的概率执行清理
    cleanupExpired();
  }

  const ip = ctx.headers['x-forwarded-for'] || ctx.ip || ctx.request.ip;
  const endpoint = ctx.path;
  const key = `${ip}:${endpoint}`;

  const now = Date.now();
  const windowMs = 60 * 1000; // 1分钟窗口
  const maxRequests = 30; // 每分钟最大请求数

  const data = requestMap.get(key) || { count: 0, resetTime: now + windowMs };
  
  // 如果窗口已过期，重置计数
  if (now > data.resetTime) {
    data.count = 0;
    data.resetTime = now + windowMs;
  }

  data.count++;

  // 检查是否超过限制
  if (data.count > maxRequests) {
    ctx.status = 429;
    ctx.body = {
      code: 429,
      message: '请求过于频繁，请稍后再试',
      data: null
    };
    return;
  }

  // 更新映射
  requestMap.set(key, data);

  await next();
}