import { PrismaClient } from '@prisma/client';

// PrismaClient 单例模式
// 避免在开发环境热重载时创建多个实例
declare global {
  var prisma: PrismaClient | undefined;
}

export const prisma = global.prisma || new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  global.prisma = prisma;
}
