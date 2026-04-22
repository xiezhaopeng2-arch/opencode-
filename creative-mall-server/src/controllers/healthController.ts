import { Context } from 'koa';
import { success } from '../utils/response';

export const healthController = {
  async check(ctx: Context) {
    success(ctx, {
      status: 'ok',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
    });
  },
};
