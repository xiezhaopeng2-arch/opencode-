import { Context } from 'koa';

export function success(ctx: Context, data?: unknown, message = 'success') {
  ctx.body = {
    code: 0,
    message,
    data,
  };
}

export function fail(ctx: Context, message: string, status = 400) {
  ctx.status = status;
  ctx.body = {
    code: status,
    message,
    data: null,
  };

  // 500 错误需要记录日志，便于排查
  if (status === 500) {
    console.error(`[500 Error] ${ctx.method} ${ctx.url}: ${message}`);
  }
}
