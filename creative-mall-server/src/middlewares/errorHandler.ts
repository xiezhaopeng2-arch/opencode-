import { Context, Next } from 'koa';

interface HttpError extends Error {
  status?: number;
}

export async function errorHandler(ctx: Context, next: Next) {
  try {
    await next();
  } catch (err: unknown) {
    const httpErr = err as HttpError;
    ctx.status = httpErr.status || 500;
    ctx.body = {
      code: ctx.status,
      message: httpErr.message || 'Internal Server Error',
      data: null,
    };
    
    if (ctx.status === 500) {
      console.error('Server Error:', err);
    }
  }
}
