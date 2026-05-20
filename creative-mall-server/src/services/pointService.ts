import { Prisma } from '@prisma/client';
import { prisma } from '../utils/prisma';

// 积分单笔订单上限
const MAX_POINTS_PER_ORDER = 1000;

export interface PointsRecordQuery {
  page: number;
  pageSize: number;
  changeType?: string;
  keyword?: string;
}

export const pointService = {
  /**
   * 获取用户积分余额
   */
  async getBalance(userId: number): Promise<number> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { points: true },
    });
    return user?.points ?? 0;
  },

  /**
   * 获取积分流水（分页）
   */
  async getRecords(userId: number, query: PointsRecordQuery) {
    const where: Prisma.PointsRecordWhereInput = { userId };
    if (query.changeType) {
      where.changeType = query.changeType;
    }
    // 关键词搜索：匹配 remark 字段
    if (query.keyword) {
      where.remark = { contains: query.keyword };
    }

    const [list, total] = await Promise.all([
      prisma.pointsRecord.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      prisma.pointsRecord.count({ where }),
    ]);

    return {
      list: list.map((r) => ({
        id: r.id,
        type: r.type,
        points: r.points,
        changeType: r.changeType,
        orderId: r.orderId,
        remark: r.remark,
        createdAt: r.createdAt.toISOString(),
      })),
      pagination: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages: Math.ceil(total / query.pageSize),
      },
    };
  },

  /**
   * 发放积分（订单完成时调用）
   * 与流水记录在同一事务中执行
   */
  async awardPoints(
    userId: number,
    orderId: number,
    payAmount: number,
    orderNo: string,
  ): Promise<void> {
    // 1元=1积分，向下取整
    let points = Math.floor(payAmount);

    // 单笔上限
    if (points > MAX_POINTS_PER_ORDER) {
      points = MAX_POINTS_PER_ORDER;
    }

    // 零积分不发放
    if (points <= 0) {
      return;
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: { points: { increment: points } },
      }),
      prisma.pointsRecord.create({
        data: {
          userId,
          type: 1, // 1=获取
          points,
          changeType: 'order',
          orderId,
          remark: `订单${orderNo}完成奖励`,
        },
      }),
    ]);
  },

  /**
   * 扣减积分（V1.5预留：积分兑换/抵扣时调用）
   */
  async deductPoints(
    userId: number,
    points: number,
    changeType: string,
    remark: string,
    orderId?: number,
  ): Promise<void> {
    if (points <= 0) {
      return;
    }

    const balance = await this.getBalance(userId);
    if (balance < points) {
      throw new Error('积分余额不足');
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: { points: { decrement: points } },
      }),
      prisma.pointsRecord.create({
        data: {
          userId,
          type: 2, // 2=消耗
          points,
          changeType,
          orderId: orderId ?? null,
          remark,
        },
      }),
    ]);
  },

  /**
   * 积分兑换优惠券
   */
  async exchangeCoupon(
    userId: number,
    couponId: number,
  ): Promise<{
    success: boolean;
    message: string;
    userCouponId?: number;
  }> {
    // 1. 查询优惠券信息
    const coupon = await prisma.coupon.findUnique({
      where: { id: couponId },
    });

    if (!coupon) {
      return { success: false, message: '优惠券不存在' };
    }

    // 2. 检查优惠券是否可兑换
    if (!coupon.isExchangeable) {
      return { success: false, message: '该优惠券不可兑换' };
    }

    // 3. 检查优惠券状态
    const now = new Date();
    const startTime = new Date(coupon.startTime);
    const endTime = new Date(coupon.endTime);
    if (coupon.status !== 'active' || now < startTime || now > endTime) {
      return { success: false, message: '优惠券已过期或未生效' };
    }

    // 4. 检查兑换数量限制
    if (coupon.exchangeLimit > 0 && coupon.exchangedCount >= coupon.exchangeLimit) {
      return { success: false, message: '优惠券兑换数量已达到上限' };
    }

    // 5. 检查用户积分余额
    const balance = await this.getBalance(userId);
    if (balance < coupon.pointsRequired) {
      return { success: false, message: '积分余额不足' };
    }

    // 6. 使用事务执行兑换操作
    try {
      const result = await prisma.$transaction(async (tx) => {
        // 扣减用户积分
        await tx.user.update({
          where: { id: userId },
          data: { points: { decrement: coupon.pointsRequired } },
        });

        // 创建积分流水记录
        await tx.pointsRecord.create({
          data: {
            userId,
            type: 2, // 2=消耗
            points: coupon.pointsRequired,
            changeType: 'exchange',
            remark: `兑换优惠券：${coupon.name}`,
          },
        });

        // 更新优惠券兑换数量
        await tx.coupon.update({
          where: { id: couponId },
          data: { exchangedCount: { increment: 1 } },
        });

        // 生成优惠券码
        const _couponCode = `CPN${Date.now()}${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

        // 创建用户优惠券
        const userCoupon = await tx.userCoupon.create({
          data: {
            userId,
            couponId,
            status: 'unused',
            acquiredTime: new Date(),
          },
        });

        // 创建积分兑换记录
        await tx.pointsExchangeRecord.create({
          data: {
            userId,
            couponId,
            points: coupon.pointsRequired,
            status: 'success',
            remark: `兑换优惠券：${coupon.name}`,
          },
        });

        return { userCouponId: userCoupon.id };
      });

      return {
        success: true,
        message: '兑换成功',
        userCouponId: result.userCouponId,
      };
    } catch (error) {
      console.error('积分兑换优惠券失败:', error);
      return { success: false, message: '兑换失败，请稍后重试' };
    }
  },

  /**
   * 获取可兑换的优惠券列表
   */
  async getExchangeableCoupons(): Promise<{
    list: Array<{
      id: number;
      name: string;
      discountType: string;
      discountValue: number;
      minAmount: number;
      pointsRequired: number;
      exchangeLimit: number;
      exchangedCount: number;
      startTime: string;
      endTime: string;
    }>;
  }> {
    const now = new Date();
    
    const coupons = await prisma.coupon.findMany({
      where: {
        isExchangeable: true,
        status: 'active',
        startTime: { lte: now },
        endTime: { gte: now },
        OR: [
          { exchangeLimit: 0 }, // 无限兑换
          { exchangedCount: { lt: prisma.coupon.fields.exchangeLimit } }, // 未达到上限
        ],
      },
      orderBy: { pointsRequired: 'asc' },
    });

    return {
      list: coupons.map((coupon) => ({
        id: coupon.id,
        name: coupon.name,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        minAmount: coupon.minAmount,
        pointsRequired: coupon.pointsRequired,
        exchangeLimit: coupon.exchangeLimit,
        exchangedCount: coupon.exchangedCount,
        startTime: coupon.startTime.toISOString(),
        endTime: coupon.endTime.toISOString(),
      })),
    };
  },

  /**
   * 获取用户积分兑换记录
   */
  async getExchangeRecords(
    userId: number,
    query: { page: number; pageSize: number },
  ): Promise<{
    list: Array<{
      id: number;
      couponId: number;
      couponName: string;
      points: number;
      status: string;
      createdAt: string;
    }>;
    pagination: {
      page: number;
      pageSize: number;
      total: number;
      totalPages: number;
    };
  }> {
    const where = { userId };

    const [list, total] = await Promise.all([
      prisma.pointsExchangeRecord.findMany({
        where,
        include: {
          coupon: {
            select: { name: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      prisma.pointsExchangeRecord.count({ where }),
    ]);

    return {
      list: list.map((record) => ({
        id: record.id,
        couponId: record.couponId,
        couponName: record.coupon.name,
        points: record.points,
        status: record.status,
        createdAt: record.createdAt.toISOString(),
      })),
      pagination: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages: Math.ceil(total / query.pageSize),
      },
    };
  },

  /**
   * 获取所有用户积分流水（管理员）
   */
  async getAllRecords(query: { page: number; pageSize: number; changeType?: string; userId?: number }) {
    const where: Prisma.PointsRecordWhereInput = {};
    if (query.changeType) {
      where.changeType = query.changeType;
    }
    if (query.userId) {
      where.userId = query.userId;
    }

    const [list, total] = await Promise.all([
      prisma.pointsRecord.findMany({
        where,
        include: {
          user: {
            select: { nickname: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      prisma.pointsRecord.count({ where }),
    ]);

    return {
      list: list.map((r) => ({
        id: r.id,
        userId: r.userId,
        userNickname: r.user.nickname || '用户',
        type: r.type,
        points: r.points,
        changeType: r.changeType,
        orderId: r.orderId,
        remark: r.remark,
        createdAt: r.createdAt.toISOString(),
      })),
      pagination: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages: Math.ceil(total / query.pageSize),
      },
    };
  },

  /**
   * 手动发放积分（管理员）
   */
  async grantPoints(data: { userId: number; points: number; changeType: string; description: string }) {
    const user = await prisma.user.findUnique({ where: { id: data.userId } });
    if (!user) {
      throw new Error('用户不存在');
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: data.userId },
        data: { points: { increment: data.points } },
      }),
      prisma.pointsRecord.create({
        data: {
          userId: data.userId,
          type: 1,
          points: data.points,
          changeType: data.changeType,
          remark: data.description || '管理员手动发放',
        },
      }),
    ]);
  },

  /**
   * 获取积分统计（管理员）
   */
  async getStats(params: { startDate?: string; endDate?: string }) {
    const where: Prisma.PointsRecordWhereInput = {};
    if (params.startDate || params.endDate) {
      where.createdAt = {};
      if (params.startDate) where.createdAt.gte = new Date(params.startDate);
      if (params.endDate) where.createdAt.lte = new Date(params.endDate);
    }

    const [totalIssued, totalConsumed] = await Promise.all([
      prisma.pointsRecord.aggregate({
        where: { ...where, type: 1 },
        _sum: { points: true },
      }),
      prisma.pointsRecord.aggregate({
        where: { ...where, type: 2 },
        _sum: { points: true },
      }),
    ]);

    return {
      totalIssued: totalIssued._sum.points || 0,
      totalConsumed: totalConsumed._sum.points || 0,
    };
  },
};
