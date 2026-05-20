import { Prisma, Order } from '@prisma/client';
import { prisma } from '../utils/prisma';

// 超时状态常量
const TIMEOUT_STATUS = {
  PENDING: 'pending',
  PAID: 'paid',
  CANCELLED: 'cancelled',
} as const;

// 超时配置
const TIMEOUT_CONFIG = {
  // 订单超时时间（毫秒）
  ORDER_TIMEOUT: 30 * 60 * 1000, // 30分钟
  // 批量处理大小
  BATCH_SIZE: 100,
  // 重试次数
  RETRY_COUNT: 3,
  // 重试间隔（毫秒）
  RETRY_INTERVAL: 1000,
};

// 超时结果接口
interface TimeoutResult {
  checked: number;      // 检查的订单数
  cancelled: number;    // 取消的订单数
  failed: number;       // 失败的订单数
  details: TimeoutDetail[];
}

// 超时详情接口
interface TimeoutDetail {
  orderId: number;
  orderNo: string;
  success: boolean;
  error?: string;
  inventoryRestored: boolean;
  couponRestored: boolean;
}

// 超时日志接口
interface TimeoutLogData {
  orderId: number;
  orderNo: string;
  userId: number;
  timeoutAt: Date;
  cancelledAt: Date;
  reason: string;
  inventoryRestored: boolean;
  couponRestored: boolean;
  details?: string;
}

export const orderTimeoutService = {
  /**
   * 检查并处理超时订单
   */
  async checkTimeoutOrders(): Promise<TimeoutResult> {
    const result: TimeoutResult = {
      checked: 0,
      cancelled: 0,
      failed: 0,
      details: [],
    };

    try {
      // 计算超时时间点
      const now = new Date();
      const timeoutPoint = new Date(now.getTime() - TIMEOUT_CONFIG.ORDER_TIMEOUT);

      // 查询超时订单（分批处理）
      let skip = 0;
      let hasMore = true;

      while (hasMore) {
        const timeoutOrders = await prisma.order.findMany({
          where: {
            status: 1, // 待支付状态
            timeoutStatus: TIMEOUT_STATUS.PENDING,
            timeoutAt: {
              lt: timeoutPoint, // 超时时间小于当前时间点
            },
          },
          include: {
            items: {
              include: {
                product: true,
              },
            },
            coupon: true,
          },
          skip,
          take: TIMEOUT_CONFIG.BATCH_SIZE,
          orderBy: {
            timeoutAt: 'asc',
          },
        });

        if (timeoutOrders.length === 0) {
          hasMore = false;
          break;
        }

        result.checked += timeoutOrders.length;

        // 处理每个超时订单
        for (const order of timeoutOrders) {
          try {
            const detail = await this.cancelTimeoutOrder(order.id);
            result.details.push(detail);
            if (detail.success) {
              result.cancelled++;
            } else {
              result.failed++;
            }
          } catch (error) {
            result.failed++;
            result.details.push({
              orderId: order.id,
              orderNo: order.orderNo,
              success: false,
              error: error instanceof Error ? error.message : '未知错误',
              inventoryRestored: false,
              couponRestored: false,
            });
          }
        }

        skip += TIMEOUT_CONFIG.BATCH_SIZE;

        // 如果返回的数量小于批次大小，说明没有更多了
        if (timeoutOrders.length < TIMEOUT_CONFIG.BATCH_SIZE) {
          hasMore = false;
        }
      }

      console.log(`超时订单检查完成: 检查${result.checked}个，取消${result.cancelled}个，失败${result.failed}个`);
    } catch (error) {
      console.error('检查超时订单失败:', error);
      throw error;
    }

    return result;
  },

  /**
   * 取消单个超时订单
   */
  async cancelTimeoutOrder(orderId: number): Promise<TimeoutDetail> {
    const detail: TimeoutDetail = {
      orderId,
      orderNo: '',
      success: false,
      inventoryRestored: false,
      couponRestored: false,
    };

    try {
      // 使用事务确保数据一致性
      await prisma.$transaction(async (tx) => {
        // 1. 查询订单信息
        const order = await tx.order.findUnique({
          where: { id: orderId },
          include: {
            items: {
              include: {
                product: true,
              },
            },
            coupon: true,
          },
        });

        if (!order) {
          throw new Error(`订单不存在: ${orderId}`);
        }

        detail.orderNo = order.orderNo;

        // 2. 再次检查订单状态（防止并发处理）
        if (order.status !== 1 || order.timeoutStatus !== TIMEOUT_STATUS.PENDING) {
          throw new Error(`订单状态不正确: status=${order.status}, timeoutStatus=${order.timeoutStatus}`);
        }

        // 3. 恢复库存
        let inventoryRestored = false;
        try {
          await this.restoreInventoryWithTx(tx, order);
          inventoryRestored = true;
        } catch (error) {
          console.error(`恢复库存失败: orderId=${orderId}`, error);
          // 库存恢复失败不影响订单取消，但需要记录
        }

        // 4. 返还优惠券
        let couponRestored = false;
        try {
          if (order.couponId) {
            await this.restoreCouponWithTx(tx, order);
            couponRestored = true;
          }
        } catch (error) {
          console.error(`返还优惠券失败: orderId=${orderId}`, error);
          // 优惠券返还失败不影响订单取消，但需要记录
        }

        // 5. 更新订单状态
        await tx.order.update({
          where: { id: orderId },
          data: {
            status: 5, // 已取消状态
            timeoutStatus: TIMEOUT_STATUS.CANCELLED,
          },
        });

        // 6. 记录超时日志
        const logData: TimeoutLogData = {
          orderId: order.id,
          orderNo: order.orderNo,
          userId: order.userId,
          timeoutAt: order.timeoutAt || order.createdAt,
          cancelledAt: new Date(),
          reason: '超时自动取消',
          inventoryRestored,
          couponRestored,
          details: JSON.stringify({
            totalAmount: order.totalAmount,
            payAmount: order.payAmount,
            itemCount: order.items.length,
            hasCoupon: !!order.couponId,
          }),
        };

        await tx.orderTimeoutLog.create({
          data: logData,
        });

        detail.success = true;
        detail.inventoryRestored = inventoryRestored;
        detail.couponRestored = couponRestored;
      });
    } catch (error) {
      detail.success = false;
      detail.error = error instanceof Error ? error.message : '未知错误';
      console.error(`取消超时订单失败: orderId=${orderId}`, error);
    }

    return detail;
  },

  /**
   * 恢复库存（带事务）
   */
  async restoreInventoryWithTx(tx: Prisma.TransactionClient, order: Order & { items: Array<{ skuId: number | null; productId: number; quantity: number }> }): Promise<void> {
    for (const item of order.items) {
      if (item.skuId) {
        // 恢复SKU库存
        await tx.productSku.update({
          where: { id: item.skuId },
          data: {
            stock: {
              increment: item.quantity,
            },
          },
        });
      } else {
        // 恢复商品库存
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: {
              increment: item.quantity,
            },
          },
        });
      }
    }
  },

  /**
   * 返还优惠券（带事务）
   */
  async restoreCouponWithTx(tx: Prisma.TransactionClient, order: Order): Promise<void> {
    if (!order.couponId) return;

    // 查找用户优惠券记录
    const userCoupon = await tx.userCoupon.findFirst({
      where: {
        userId: order.userId,
        couponId: order.couponId,
        orderId: order.id,
        status: 'used',
      },
    });

    if (!userCoupon) {
      throw new Error(`未找到用户优惠券记录: userId=${order.userId}, couponId=${order.couponId}`);
    }

    // 更新用户优惠券状态为未使用
    await tx.userCoupon.update({
      where: { id: userCoupon.id },
      data: {
        status: 'unused',
        usedTime: null,
        orderId: null,
      },
    });

    // 更新优惠券使用次数
    await tx.coupon.update({
      where: { id: order.couponId },
      data: {
        usedCount: {
          decrement: 1,
        },
      },
    });
  },

  /**
   * 恢复库存（不带事务，用于外部调用）
   */
  async restoreInventory(orderId: number): Promise<void> {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
      },
    });

    if (!order) {
      throw new Error(`订单不存在: ${orderId}`);
    }

    await this.restoreInventoryWithTx(prisma, order);
  },

  /**
   * 返还优惠券（不带事务，用于外部调用）
   */
  async restoreCoupon(orderId: number): Promise<void> {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new Error(`订单不存在: ${orderId}`);
    }

    if (!order.couponId) {
      return; // 没有使用优惠券
    }

    await this.restoreCouponWithTx(prisma, order);
  },

  /**
   * 获取超时统计信息
   */
  async getTimeoutStats(startDate?: Date, endDate?: Date) {
    const where: Prisma.OrderTimeoutLogWhereInput = {};

    if (startDate || endDate) {
      where.cancelledAt = {};
      if (startDate) {
        where.cancelledAt.gte = startDate;
      }
      if (endDate) {
        where.cancelledAt.lte = endDate;
      }
    }

    const [total, inventoryRestored, couponRestored] = await Promise.all([
      prisma.orderTimeoutLog.count({ where }),
      prisma.orderTimeoutLog.count({
        where: { ...where, inventoryRestored: true },
      }),
      prisma.orderTimeoutLog.count({
        where: { ...where, couponRestored: true },
      }),
    ]);

    return {
      total,
      inventoryRestored,
      couponRestored,
      inventoryRestoreRate: total > 0 ? (inventoryRestored / total) * 100 : 0,
      couponRestoreRate: total > 0 ? (couponRestored / total) * 100 : 0,
    };
  },

  /**
   * 获取超时日志列表
   */
  async getTimeoutLogs(page: number = 1, pageSize: number = 20) {
    const [list, total] = await Promise.all([
      prisma.orderTimeoutLog.findMany({
        orderBy: { cancelledAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.orderTimeoutLog.count(),
    ]);

    return {
      list,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  },

  /**
   * 手动触发超时检查（用于管理接口）
   */
  async manualTimeoutCheck() {
    console.log('手动触发超时订单检查...');
    return await this.checkTimeoutOrders();
  },

  /**
   * 更新订单超时时间（用于订单创建时）
   */
  async updateOrderTimeout(orderId: number): Promise<void> {
    const timeoutAt = new Date(Date.now() + TIMEOUT_CONFIG.ORDER_TIMEOUT);

    await prisma.order.update({
      where: { id: orderId },
      data: {
        timeoutAt,
        timeoutStatus: TIMEOUT_STATUS.PENDING,
      },
    });
  },

  /**
   * 更新订单超时状态为已支付（用于支付成功时）
   */
  async updateOrderTimeoutStatus(orderId: number, status: string): Promise<void> {
    await prisma.order.update({
      where: { id: orderId },
      data: {
        timeoutStatus: status,
      },
    });
  },
};