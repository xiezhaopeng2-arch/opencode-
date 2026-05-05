import { PrismaClient } from '@prisma/client';

// Prisma mock 类型定义
// 为 Jest mock 提供完整的类型支持

// Prisma 模型方法的 mock 类型
type MockMethod<T extends (...args: any[]) => any> = jest.MockedFunction<T>;

// Prisma Client 的 mock 类型
export type MockPrismaClient = {
  [K in keyof PrismaClient]: PrismaClient[K] extends (...args: any[]) => any
    ? MockMethod<PrismaClient[K]>
    : PrismaClient[K] extends object
    ? {
        [P in keyof PrismaClient[K]]: PrismaClient[K][P] extends (...args: any[]) => any
          ? MockMethod<PrismaClient[K][P]>
          : PrismaClient[K][P];
      }
    : never;
};

// 创建类型安全的 mock Prisma 对象
export function createMockPrisma(): MockPrismaClient {
  return {
    // 这里需要根据实际的 Prisma schema 生成
    // 目前提供基础结构
  } as MockPrismaClient;
}

// 类型守卫：检查对象是否为有效的 mock
export function isMockFunction(fn: any): fn is jest.MockedFunction<any> {
  return typeof fn === 'function' && 'mock' in fn;
}

// 类型守卫：检查对象是否为有效的 mock 对象
export function isMockObject(obj: any): obj is Record<string, jest.MockedFunction<any>> {
  if (typeof obj !== 'object' || obj === null) return false;
  
  return Object.values(obj).every(value => 
    typeof value === 'function' && 'mock' in value
  );
}

// 扩展 Jest 类型定义
declare global {
  namespace jest {
    interface MockedFunction<T extends (...args: any[]) => any> {
      mockResolvedValueOnce(value: Awaited<ReturnType<T>>): this;
      mockResolvedValue(value: Awaited<ReturnType<T>>): this;
      mockRejectedValueOnce(value: any): this;
      mockRejectedValue(value: any): this;
    }
  }
}