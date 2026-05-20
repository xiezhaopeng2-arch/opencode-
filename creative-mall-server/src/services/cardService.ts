import { prisma } from '../utils/prisma';
import { Prisma } from '@prisma/client';

export const cardService = {
  /**
   * 获取用户绑定的所有卡券
   */
  async getUserCards(userId: number) {
    const cards = await prisma.card.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    const totalBalance = cards
      .filter((c) => c.status === 'active')
      .reduce((sum, c) => sum + Number(c.balance), 0);

    return { cards, totalBalance };
  },

  /**
   * 获取卡券详情（含交易记录）
   */
  async getCardDetail(cardId: number, userId: number) {
    const card = await prisma.card.findFirst({
      where: { id: cardId, userId },
    });
    if (!card) return null;

    const transactions = await prisma.cardTransaction.findMany({
      where: { cardId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return { ...card, transactions };
  },

  /**
   * 绑定卡券——通过卡号+密码验证
   */
  async bindCard(userId: number, cardNo: string, pin?: string) {
    const card = await prisma.card.findUnique({ where: { cardNo } });
    if (!card) {
      throw new Error('卡券不存在');
    }
    if (card.userId) {
      throw new Error('该卡券已被绑定');
    }
    if (card.status !== 'active') {
      throw new Error(`卡券状态异常：${card.status}`);
    }
    if (card.expiryDate && new Date(card.expiryDate) < new Date()) {
      throw new Error('卡券已过期');
    }
    if (card.pin && card.pin !== pin) {
      throw new Error('卡密错误');
    }

    return prisma.card.update({
      where: { id: card.id },
      data: {
        userId,
        lastUsedAt: new Date(),
      },
    });
  },

  /**
   * 解绑卡券
   */
  async unbindCard(userId: number, cardId: number) {
    const card = await prisma.card.findFirst({
      where: { id: cardId, userId },
    });
    if (!card) {
      throw new Error('卡券不存在或不属于当前用户');
    }

    return prisma.card.update({
      where: { id: cardId },
      data: { userId: null },
    });
  },

  /**
   * 检查卡券有效性
   */
  async checkCardValidity(cardId: number, userId: number) {
    const card = await prisma.card.findFirst({
      where: { id: cardId, userId },
    });
    if (!card) {
      return { valid: false, message: '卡券不存在' };
    }
    if (card.status !== 'active') {
      return { valid: false, message: `卡券状态异常：${card.status}` };
    }
    if (card.expiryDate && new Date(card.expiryDate) < new Date()) {
      return { valid: false, message: '卡券已过期' };
    }
    if (Number(card.balance) <= 0) {
      return { valid: false, message: '卡券余额不足' };
    }
    return {
      valid: true,
      message: '卡券有效',
      balance: Number(card.balance),
      cardNo: card.cardNo,
    };
  },

  /**
   * 获取用户可用余额（所有 active 卡合计）
   */
  async getUserTotalBalance(userId: number): Promise<number> {
    const cards = await prisma.card.findMany({
      where: { userId, status: 'active' },
    });
    return cards.reduce((sum, c) => sum + Number(c.balance), 0);
  },

  // ==================== 管理员接口 ====================

  /**
   * 获取所有卡券列表（管理员）
   */
  async getAllCards(params: {
    page: number;
    pageSize: number;
    status?: string;
    cardNo?: string;
  }) {
    const { page, pageSize, status, cardNo } = params;
    const where: Prisma.CardWhereInput = {};
    if (status) where.status = status;
    if (cardNo) where.cardNo = { contains: cardNo };

    const [list, total] = await Promise.all([
      prisma.card.findMany({
        where,
        include: { user: { select: { id: true, nickname: true, phone: true } } },
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.card.count({ where }),
    ]);

    return {
      list,
      pagination: {
        page,
        pageSize,
        total,
        totalPage: Math.ceil(total / pageSize),
      },
    };
  },

  /**
   * 获取单个卡券详情（管理员）
   */
  async getCardDetailAdmin(cardId: number) {
    const card = await prisma.card.findUnique({
      where: { id: cardId },
      include: {
        user: { select: { id: true, nickname: true, phone: true } },
        transactions: { orderBy: { createdAt: 'desc' }, take: 50 },
      },
    });
    return card;
  },

  /**
   * 更新卡券状态（管理员）
   */
  async updateCardStatus(cardId: number, status: string) {
    const validStatuses = ['active', 'frozen', 'expired', 'cancelled'];
    if (!validStatuses.includes(status)) {
      throw new Error(`无效的卡券状态：${status}`);
    }

    return prisma.card.update({
      where: { id: cardId },
      data: { status },
    });
  },

  /**
   * 获取卡券统计（管理员）
   */
  async getCardStats() {
    const [totalCards, activeCards, frozenCards, expiredCards, totalBalance] =
      await Promise.all([
        prisma.card.count(),
        prisma.card.count({ where: { status: 'active' } }),
        prisma.card.count({ where: { status: 'frozen' } }),
        prisma.card.count({ where: { status: 'expired' } }),
        prisma.card.aggregate({
          _sum: { balance: true },
          where: { status: 'active' },
        }),
      ]);

    const boundCards = await prisma.card.count({
      where: { userId: { not: null } },
    });

    return {
      totalCards,
      activeCards,
      frozenCards,
      expiredCards,
      boundCards,
      unboundCards: totalCards - boundCards,
      totalBalance: totalBalance._sum.balance || 0,
    };
  },
};
