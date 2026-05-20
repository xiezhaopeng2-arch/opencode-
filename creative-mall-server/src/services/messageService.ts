import { Prisma } from '@prisma/client';
import { prisma } from '../utils/prisma';

export interface MessageQuery {
  page: number;
  pageSize: number;
  type?: string;
  isRead?: boolean;
}

export const messageService = {
  /**
   * 获取用户消息列表（分页）
   */
  async getList(userId: number, query: MessageQuery) {
    const where: Prisma.UserMessageWhereInput = {
      userId,
      isDeleted: false,
    };

    if (query.type) {
      where.type = query.type;
    }
    if (query.isRead !== undefined) {
      where.isRead = query.isRead;
    }

    const [list, total] = await Promise.all([
      prisma.userMessage.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      prisma.userMessage.count({ where }),
    ]);

    // 获取未读数量
    const unreadCount = await prisma.userMessage.count({
      where: { userId, isRead: false, isDeleted: false },
    });

    return {
      list: list.map((m) => ({
        id: m.id,
        title: m.title,
        content: m.content,
        type: m.type,
        isRead: m.isRead,
        createdAt: m.createdAt.toISOString(),
      })),
      unreadCount,
      pagination: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages: Math.ceil(total / query.pageSize),
      },
    };
  },

  /**
   * 获取消息详情
   */
  async getDetail(userId: number, messageId: number) {
    const message = await prisma.userMessage.findFirst({
      where: { id: messageId, userId, isDeleted: false },
    });

    if (!message) {
      throw new Error('消息不存在');
    }

    // 自动标记为已读
    if (!message.isRead) {
      await prisma.userMessage.update({
        where: { id: messageId },
        data: { isRead: true },
      });
    }

    return {
      id: message.id,
      title: message.title,
      content: message.content,
      type: message.type,
      isRead: true,
      createdAt: message.createdAt.toISOString(),
    };
  },

  /**
   * 标记消息为已读
   */
  async markRead(userId: number, messageId: number) {
    const message = await prisma.userMessage.findFirst({
      where: { id: messageId, userId },
    });

    if (!message) {
      throw new Error('消息不存在');
    }

    await prisma.userMessage.update({
      where: { id: messageId },
      data: { isRead: true },
    });

    return { success: true, message: '已标记为已读' };
  },

  /**
   * 标记所有消息为已读
   */
  async markAllRead(userId: number) {
    await prisma.userMessage.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });

    return { success: true, message: '全部已读' };
  },

  /**
   * 删除消息（软删除）
   */
  async remove(userId: number, messageId: number) {
    await prisma.userMessage.updateMany({
      where: { id: messageId, userId },
      data: { isDeleted: true },
    });

    return { success: true, message: '消息已删除' };
  },

  /**
   * 获取未读消息数量
   */
  async getUnreadCount(userId: number) {
    const count = await prisma.userMessage.count({
      where: { userId, isRead: false, isDeleted: false },
    });
    return { count };
  },

  /**
   * 创建系统消息（管理员/系统调用）
   */
  async create(data: {
    userId: number;
    title: string;
    content: string;
    type?: string;
  }) {
    const message = await prisma.userMessage.create({
      data: {
        userId: data.userId,
        title: data.title,
        content: data.content,
        type: data.type || 'system',
      },
    });
    return message;
  },
};
