import { Context } from 'koa';
import { success, fail } from '../utils/response';
import { prisma } from '../utils/prisma';
import { redisClient } from '../utils/redis';

export const healthController = {
  async check(ctx: Context) {
    try {
      // 检查数据库连接
      let dbStatus = 'disconnected';
      try {
        await prisma.$queryRaw`SELECT 1`;
        dbStatus = 'connected';
      } catch (err) {
        dbStatus = 'error';
      }

      // 检查 Redis 连接
      let redisStatus = 'disconnected';
      try {
        await redisClient.ping();
        redisStatus = 'connected';
      } catch (err) {
        redisStatus = 'error';
      }

      // 判断整体状态
      const isHealthy = dbStatus === 'connected' && redisStatus === 'connected';
      const status = isHealthy ? 'ok' : 'degraded';

      const healthData = {
        status,
        timestamp: new Date().toISOString(),
        version: '1.0.0',
        services: {
          database: dbStatus,
          redis: redisStatus,
        },
        uptime: process.uptime(),
        memory: process.memoryUsage(),
      };

      if (isHealthy) {
        success(ctx, healthData);
      } else {
        fail(ctx, 'Service degraded', 503);
      }
    } catch (err) {
      fail(ctx, 'Health check failed', 500);
    }
  },
};
