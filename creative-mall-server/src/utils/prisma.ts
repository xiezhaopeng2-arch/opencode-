import { PrismaClient } from '@prisma/client';

// PrismaClient 单例模式
// 避免在开发环境热重载时创建多个实例
declare global {
  // eslint-disable-next-line no-var -- Prisma 单例需要 var 以支持热重载
  var prisma: PrismaClient | undefined;
}

export const prisma = global.prisma || new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  global.prisma = prisma;
}
