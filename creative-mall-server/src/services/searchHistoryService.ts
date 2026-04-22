import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const searchHistoryService = {
  async saveSearchHistory(data: { userId: number; keyword: string }) {
    const { userId, keyword } = data;

    // 创建搜索历史纪录
    await prisma.searchHistory.create({
      data: {
        userId,
        keyword,
      },
    });
  },
};