import { Context } from 'koa';

export function success(ctx: Context, data?: any, message = 'success') {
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
}
