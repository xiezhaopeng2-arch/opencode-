import { Prisma } from '@prisma/client';
import { prisma } from '../utils/prisma';

interface SendMessageData {
  userId: number;
  content: string;
  type: string;
  orderId?: number;
}

interface MessageQuery {
  page: number;
  pageSize: number;
  status?: string;
  keyword?: string;
  userId?: number;
}

export const customerService = {
  /**
   * 用户发送客服消息
   */
  async sendMessage(data: SendMessageData) {
    const { userId, content, type, orderId } = data;

    if (!content || !content.trim()) {
      throw new Error('消息内容不能为空');
    }

    const message = await prisma.customerServiceMessage.create({
      data: {
        userId,
        content,
        type: type || 'text',
        orderId: orderId || null,
        status: 'pending',
      },
    });

    return {
      id: message.id,
      content: message.content,
      type: message.type,
      status: message.status,
      createdAt: message.createdAt.toISOString(),
    };
  },

  /**
   * 获取用户的消息列表
   */
  async getUserMessages(userId: number, query: { page: number; pageSize: number }) {
    const { page, pageSize } = query;

    const where = { userId };

    const [messages, total] = await Promise.all([
      prisma.customerServiceMessage.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.customerServiceMessage.count({ where }),
    ]);

    return {
      list: messages.map((msg) => ({
        id: msg.id,
        userId: msg.userId,
        content: msg.content,
        type: msg.type,
        status: msg.status,
        replyContent: msg.replyContent,
        replyTime: msg.replyTime?.toISOString() || null,
        createdAt: msg.createdAt.toISOString(),
      })),
      pagination: {
        page,
        pageSize,
        total,
      },
    };
  },

  /**
   * 管理员获取所有消息列表
   */
  async getMessageList(query: MessageQuery) {
    const { page, pageSize, status, keyword, userId } = query;

    const where: Prisma.CustomerServiceMessageWhereInput = {};

    if (status) {
      where.status = status;
    }

    if (userId) {
      where.userId = userId;
    }

    if (keyword) {
      // 先通过昵称找用户ID
      const matchingUsers = await prisma.user.findMany({
        where: { nickname: { contains: keyword } },
        select: { id: true },
      });
      const matchingUserIds = matchingUsers.map(u => u.id);

      where.OR = [
        { content: { contains: keyword } },
        { userId: { in: matchingUserIds.length > 0 ? matchingUserIds : [-1] } },
      ];
    }

    const [messages, total] = await Promise.all([
      prisma.customerServiceMessage.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.customerServiceMessage.count({ where }),
    ]);

    // 批量获取用户信息
    const userIds = [...new Set(messages.map(m => m.userId))];
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, nickname: true, avatar: true },
    });
    const userMap = new Map(users.map(u => [u.id, u]));

    return {
      list: messages.map((msg) => {
        const user = userMap.get(msg.userId);
        return {
          id: msg.id,
          userId: msg.userId,
          user: {
            nickname: user?.nickname || '用户',
            avatar: user?.avatar || '',
          },
          orderId: msg.orderId,
          content: msg.content,
          type: msg.type,
          status: msg.status,
          replyContent: msg.replyContent,
          replyTime: msg.replyTime?.toISOString() || null,
          replyUserId: msg.replyUserId,
          createdAt: msg.createdAt.toISOString(),
        };
      }),
      pagination: {
        page,
        pageSize,
        total,
      },
    };
  },

  /**
   * 管理员回复消息
   */
  async replyMessage(messageId: number, replyContent: string, adminId: number) {
    const message = await prisma.customerServiceMessage.findUnique({
      where: { id: messageId },
    });

    if (!message) {
      throw new Error('消息不存在');
    }

    if (!replyContent || !replyContent.trim()) {
      throw new Error('回复内容不能为空');
    }

    const updated = await prisma.customerServiceMessage.update({
      where: { id: messageId },
      data: {
        replyContent,
        replyTime: new Date(),
        replyUserId: adminId,
        status: 'replied',
      },
    });

    return {
      id: updated.id,
      userId: updated.userId,
      content: updated.content,
      type: updated.type,
      status: updated.status,
      replyContent: updated.replyContent,
      replyTime: updated.replyTime?.toISOString() || null,
      createdAt: updated.createdAt.toISOString(),
    };
  },

  /**
   * 更新消息状态
   */
  async updateMessageStatus(messageId: number, status: string) {
    const message = await prisma.customerServiceMessage.findUnique({
      where: { id: messageId },
    });

    if (!message) {
      throw new Error('消息不存在');
    }

    const validStatuses = ['pending', 'replied', 'read'];
    if (!validStatuses.includes(status)) {
      throw new Error('无效的状态');
    }

    const updated = await prisma.customerServiceMessage.update({
      where: { id: messageId },
      data: { status },
    });

    return {
      id: updated.id,
      status: updated.status,
    };
  },

  /**
   * 获取客服消息统计
   */
  async getStatistics() {
    const [total, pending, replied, read] = await Promise.all([
      prisma.customerServiceMessage.count(),
      prisma.customerServiceMessage.count({ where: { status: 'pending' } }),
      prisma.customerServiceMessage.count({ where: { status: 'replied' } }),
      prisma.customerServiceMessage.count({ where: { status: 'read' } }),
    ]);

    return {
      total,
      pending,
      replied,
      read,
    };
  },
};
