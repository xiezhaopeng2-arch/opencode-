import { Prisma } from '@prisma/client';
import { prisma } from '../utils/prisma';
import { generateRefundNo } from '../utils/refundNo';

export const refundService = {
  /**
   * 创建退款记录
   */
  async createRefundRecord(params: {
    orderId: number;
    payAmount: number;
    refundAmount: number;
    refundReason: string;
    refundDesc?: string;
    applyType?: string;
  }) {
    // 1. 验证订单存在且状态正确
    const order = await prisma.order.findUnique({
      where: { id: params.orderId },
      include: { payment: true },
    });

    if (!order) {
      throw new Error('订单不存在');
    }

    if (!order.payment) {
      throw new Error('订单支付记录不存在');
    }

    // 2. 检查是否已有进行中的退款申请
    const existingRefund = await prisma.refundRecord.findFirst({
      where: {
        orderId: params.orderId,
        status: { in: ['pending', 'approved'] },
      },
    });

    if (existingRefund) {
      throw new Error('该订单已有进行中的退款申请');
    }

    // 3. 验证退款金额不超过实付金额
    if (params.refundAmount <= 0) {
      throw new Error('退款金额必须大于0');
    }

    if (params.refundAmount > Number(order.payment.totalAmount)) {
      throw new Error(`退款金额不能超过实付金额（${order.payment.totalAmount}元）`);
    }

    const refundNo = generateRefundNo();
    return prisma.refundRecord.create({
      data: {
        orderId: params.orderId,
        refundNo,
        payAmount: params.payAmount,
        refundAmount: params.refundAmount,
        applyType: params.applyType || 'full',
        refundReason: params.refundReason,
        refundDesc: params.refundDesc || '',
        status: 'pending',
      },
    });
  },

  /**
   * 查询退款记录（按订单ID）
   */
  async getRefundByOrderId(orderId: number) {
    return prisma.refundRecord.findFirst({
      where: { orderId },
      orderBy: { createdAt: 'desc' },
    });
  },

  /**
   * 查询退款状态（用户端）
   */
  async getRefundStatus(orderId: number) {
    const record = await prisma.refundRecord.findFirst({
      where: { orderId },
      orderBy: { createdAt: 'desc' },
      include: { order: { select: { orderNo: true, status: true, payAmount: true } } },
    });
    if (!record) return null;

    const statusMap: Record<string, string> = {
      pending: '待审核',
      approved: '已同意',
      rejected: '已拒绝',
    };

    return {
      orderId: record.orderId,
      orderNo: record.order.orderNo,
      refundNo: record.refundNo,
      refundAmount: record.refundAmount.toString(),
      payAmount: record.payAmount.toString(),
      refundReason: record.refundReason,
      refundDesc: record.refundDesc,
      status: record.status,
      statusText: statusMap[record.status] || '未知',
      applyTime: record.createdAt.toISOString(),
      auditTime: record.auditTime?.toISOString() || null,
      auditRemark: record.auditRemark || null,
      refundTime: record.refundTime?.toISOString() || null,
    };
  },

  /**
   * 查询退款详情（用户端 + 商家端共用）
   */
  async getRefundDetail(orderId: number) {
    const record = await prisma.refundRecord.findFirst({
      where: { orderId },
      orderBy: { createdAt: 'desc' },
      include: {
        order: {
          select: {
            id: true,
            orderNo: true,
            status: true,
            totalAmount: true,
            payAmount: true,
            receiver: true,
            phone: true,
            createdAt: true,
            payTime: true,
            user: { select: { id: true, nickname: true, avatar: true } },
            items: {
              select: {
                productName: true,
                skuName: true,
                image: true,
                price: true,
                quantity: true,
              },
            },
          },
        },
      },
    });
    if (!record) return null;

    return {
      orderId: record.orderId,
      orderNo: record.order.orderNo,
      refundNo: record.refundNo,
      refundAmount: record.refundAmount.toString(),
      payAmount: record.payAmount.toString(),
      refundReason: record.refundReason,
      refundDesc: record.refundDesc,
      applyType: record.applyType,
      status: record.status,
      auditTime: record.auditTime?.toISOString() || null,
      auditRemark: record.auditRemark || null,
      refundTime: record.refundTime?.toISOString() || null,
      refundChannel: record.refundChannel || null,
      applyTime: record.createdAt.toISOString(),
      order: {
        status: record.order.status,
        totalAmount: record.order.totalAmount.toString(),
        receiver: record.order.receiver,
        phone: record.order.phone,
        createdAt: record.order.createdAt.toISOString(),
        payTime: record.order.payTime?.toISOString() || null,
        user: record.order.user,
        items: record.order.items,
      },
    };
  },

  /**
   * 更新退款记录为已批准
   */
  async approveRefundRecord(orderId: number, auditUserId: number, auditRemark?: string) {
    const record = await prisma.refundRecord.findFirst({
      where: { orderId, status: 'pending' },
      orderBy: { createdAt: 'desc' },
    });
    if (!record) throw new Error('退款记录不存在或已处理');

    return prisma.refundRecord.update({
      where: { id: record.id },
      data: {
        status: 'approved',
        auditUserId,
        auditTime: new Date(),
        auditRemark: auditRemark || '',
      },
    });
  },

  /**
   * 更新退款记录为已拒绝
   */
  async rejectRefundRecord(orderId: number, auditUserId: number, reason: string) {
    const record = await prisma.refundRecord.findFirst({
      where: { orderId, status: 'pending' },
      orderBy: { createdAt: 'desc' },
    });
    if (!record) throw new Error('退款记录不存在或已处理');

    return prisma.refundRecord.update({
      where: { id: record.id },
      data: {
        status: 'rejected',
        auditUserId,
        auditTime: new Date(),
        auditRemark: reason,
      },
    });
  },

  /**
   * 更新退款记录为退款成功
   */
  async completeRefundRecord(orderId: number, refundChannel?: string) {
    const record = await prisma.refundRecord.findFirst({
      where: { orderId, status: 'approved' },
      orderBy: { createdAt: 'desc' },
    });
    if (!record) return null;

    return prisma.refundRecord.update({
      where: { id: record.id },
      data: {
        refundTime: new Date(),
        refundChannel: refundChannel || 'wechat_pay',
      },
    });
  },

  /**
   * 管理员：获取退款列表
   */
  async getRefundList(params: {
    status?: string;
    page: number;
    pageSize: number;
    orderNo?: string;
  }) {
    const where: Prisma.RefundRecordWhereInput = {};
    if (params.status) where.status = params.status;
    if (params.orderNo) {
      where.order = { orderNo: { contains: params.orderNo } };
    }

    const [list, total] = await Promise.all([
      prisma.refundRecord.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
        include: {
          order: {
            select: {
              id: true,
              orderNo: true,
              status: true,
              totalAmount: true,
              payAmount: true,
              createdAt: true,
              payTime: true,
              user: { select: { id: true, nickname: true, avatar: true } },
            },
          },
        },
      }),
      prisma.refundRecord.count({ where }),
    ]);

    const statusTextMap: Record<string, string> = {
      pending: '待审核',
      approved: '已同意',
      rejected: '已拒绝',
    };

    return {
      list: list.map((r) => ({
        id: r.id,
        orderId: r.orderId,
        orderNo: r.order.orderNo,
        refundNo: r.refundNo,
        refundAmount: r.refundAmount.toString(),
        payAmount: r.payAmount.toString(),
        refundReason: r.refundReason,
        refundDesc: r.refundDesc,
        applyType: r.applyType,
        status: r.status,
        statusText: statusTextMap[r.status] || r.status,
        applyTime: r.createdAt.toISOString(),
        auditTime: r.auditTime?.toISOString() || null,
        auditRemark: r.auditRemark || null,
        refundTime: r.refundTime?.toISOString() || null,
        refundChannel: r.refundChannel || null,
        order: {
          orderNo: r.order.orderNo,
          status: r.order.status,
          totalAmount: r.order.totalAmount.toString(),
          payAmount: r.order.payAmount.toString(),
          createdAt: r.order.createdAt.toISOString(),
          payTime: r.order.payTime?.toISOString() || null,
          user: r.order.user,
        },
      })),
      pagination: {
        page: params.page,
        pageSize: params.pageSize,
        total,
        totalPage: Math.ceil(total / params.pageSize),
      },
    };
  },

  /**
   * 管理员：获取退款统计
   */
  async getRefundStats() {
    const [totalCount, pendingCount, approvedCount, rejectedCount] = await Promise.all([
      prisma.refundRecord.count(),
      prisma.refundRecord.count({ where: { status: 'pending' } }),
      prisma.refundRecord.count({ where: { status: 'approved' } }),
      prisma.refundRecord.count({ where: { status: 'rejected' } }),
    ]);

    // 今日退款统计
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayEnd = new Date(today);
    todayEnd.setHours(23, 59, 59, 999);

    const todayRecords = await prisma.refundRecord.findMany({
      where: {
        createdAt: { gte: today, lte: todayEnd },
        status: 'approved',
      },
      select: { refundAmount: true },
    });

    const todayRefundAmount = todayRecords.reduce(
      (sum, r) => sum + Number(r.refundAmount),
      0
    );

    return {
      totalCount,
      pendingCount,
      approvedCount,
      rejectedCount,
      todayRefundCount: todayRecords.length,
      todayRefundAmount: todayRefundAmount.toFixed(2),
    };
  },
};
