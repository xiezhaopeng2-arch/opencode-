import { PrismaClient } from '@prisma/client';
import { MockPrismaClient, createTypedMockPrisma, clearTypedMocks, resetTypedMocks, PartialModel } from '../types/prisma-mock';

// Prisma mock 工具函数
// 提供类型安全的 mock 创建和管理

// 创建类型安全的 Prisma mock
export function createPrismaMock(): MockPrismaClient {
  return createTypedMockPrisma();
}

// 清理所有 mock
export function clearAllMocks(mockPrisma: MockPrismaClient): void {
  clearTypedMocks(mockPrisma);
}

// 重置所有 mock
export function resetAllMocks(mockPrisma: MockPrismaClient): void {
  resetTypedMocks(mockPrisma);
}

// 类型守卫：检查是否为有效的 mock 函数
export function isMockedFunction(fn: any): fn is jest.MockedFunction<any> {
  return typeof fn === 'function' && 'mock' in fn;
}

// 类型守卫：检查是否为有效的 mock 对象
export function isMockedObject(obj: any): obj is Record<string, jest.MockedFunction<any>> {
  if (typeof obj !== 'object' || obj === null) return false;
  
  return Object.values(obj).every(value => 
    typeof value === 'function' && 'mock' in value
  );
}

// 导出 PartialModel 类型，用于测试中的 mock 返回值
export { PartialModel };