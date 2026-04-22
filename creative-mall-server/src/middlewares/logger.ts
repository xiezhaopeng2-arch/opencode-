import { Context, Next } from 'koa';

// 请求日志中间件
export async function requestLogger(ctx: Context, next: Next) {
  const start = Date.now();
  
  await next();
  
  const duration = Date.now() - start;
  console.log(`[${new Date().toISOString()}] ${ctx.method} ${ctx.url} - ${ctx.status} - ${duration}ms`);
}
