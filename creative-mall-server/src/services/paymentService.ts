import { Prisma } from '@prisma/client';
import { prisma } from '../utils/prisma';
import { PaymentStatus } from '@prisma/client';
import { payService } from './payService';

// 支付状态管理服务
export const paymentService = {
  /**
   * 获取支付状态
   */
  async getPaymentStatus(orderId: number) {
    try {
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: { payment: true },
      });

      if (!order) {
        throw new Error('订单不存在');
      }

      return {
        orderId: order.id,
        orderNo: order.orderNo,
        paymentStatus: order.paymentStatus,
        payment: order.payment,
      };
    } catch (error) {
      console.error('获取支付状态失败:', error);
      throw error;
    }
  },

  /**
   * 检查支付超时
   */
  async checkPaymentTimeout(orderId: number) {
    try {
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: { payment: true },
      });

      if (!order || !order.payment) {
        return false;
      }

      // 检查是否超时
      if (order.payment.expireTime && order.payment.expireTime < new Date()) {
        // 支付已超时
        await prisma.payment.update({
          where: { id: order.payment.id },
          data: {
            status: PaymentStatus.EXPIRED,
          },
        });

        await prisma.order.update({
          where: { id: order.id },
          data: {
            paymentStatus: PaymentStatus.EXPIRED,
            status: 5, // 5表示已取消
          },
        });

        return true;
      }

      return false;
    } catch (error) {
      console.error('检查支付超时失败:', error);
      throw error;
    }
  },

  /**
   * 获取支付超时时间
   */
  async getPaymentExpireTime(orderId: number) {
    try {
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: { payment: true },
      });

      if (!order || !order.payment) {
        return null;
      }

      return order.payment.expireTime;
    } catch (error) {
      console.error('获取支付超时时间失败:', error);
      throw error;
    }
  },

  /**
   * 获取支付倒计时（秒）
   */
  async getPaymentCountdown(orderId: number) {
    try {
      const expireTime = await this.getPaymentExpireTime(orderId);
      
      if (!expireTime) {
        return 0;
      }

      const now = new Date();
      const diff = Math.max(0, Math.floor((expireTime.getTime() - now.getTime()) / 1000));
      
      return diff;
    } catch (error) {
      console.error('获取支付倒计时失败:', error);
      throw error;
    }
  },

  /**
   * 更新支付状态
   */
  async updatePaymentStatus(orderId: number, status: PaymentStatus) {
    try {
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: { payment: true },
      });

      if (!order || !order.payment) {
        throw new Error('订单或支付记录不存在');
      }

      // 更新支付记录状态
      await prisma.payment.update({
        where: { id: order.payment.id },
        data: {
          status,
          payTime: status === PaymentStatus.SUCCESS ? new Date() : undefined,
        },
      });

      // 更新订单支付状态
      await prisma.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: status,
          payTime: status === PaymentStatus.SUCCESS ? new Date() : undefined,
          status: status === PaymentStatus.SUCCESS ? 2 : order.status, // 2表示待发货
        },
      });

      return true;
    } catch (error) {
      console.error('更新支付状态失败:', error);
      throw error;
    }
  },

  /**
   * 记录支付日志
   */
  async logPayment(orderId: number, action: string, data: unknown) {
    try {
      // 这里可以添加支付日志记录逻辑
      // 可以创建一个支付日志表来记录支付操作
      console.log(`支付日志 - 订单${orderId}: ${action}`, data);
      
      return true;
    } catch (error) {
      console.error('记录支付日志失败:', error);
      throw error;
    }
  },

  /**
   * 同步支付状态
   */
  async syncPaymentStatus(orderId: number) {
    try {
      // 从微信支付查询最新状态
      const result = await payService.queryPaymentStatus(orderId);
      
      return result;
    } catch (error) {
      console.error('同步支付状态失败:', error);
      throw error;
    }
  },

  /**
   * 处理所有超时支付
   */
  async handleAllTimeoutPayments() {
    try {
      const count = await payService.handlePaymentTimeout();
      
      return count;
    } catch (error) {
      console.error('处理超时支付失败:', error);
      throw error;
    }
  },

  /**
   * 获取支付统计信息
   */
  async getPaymentStats(startDate?: Date, endDate?: Date) {
    try {
      const where: Prisma.PaymentWhereInput = {};
      
      if (startDate || endDate) {
        where.createdAt = {};
        if (startDate) where.createdAt.gte = startDate;
        if (endDate) where.createdAt.lte = endDate;
      }

      const stats = await prisma.payment.groupBy({
        by: ['status'],
        where,
        _count: {
          id: true,
        },
        _sum: {
          totalAmount: true,
        },
      });

      const result: {
        total: number;
        totalAmount: number;
        pending: number;
        processing: number;
        success: number;
        failed: number;
        expired: number;
        refunded: number;
        successAmount: number;
      } = {
        total: 0,
        totalAmount: 0,
        pending: 0,
        processing: 0,
        success: 0,
        failed: 0,
        expired: 0,
        refunded: 0,
        successAmount: 0,
      };

      for (const stat of stats) {
        result.total += stat._count.id;
        result.totalAmount += stat._sum.totalAmount || 0;
        
        switch (stat.status) {
          case PaymentStatus.PENDING:
            result.pending = stat._count.id;
            break;
          case PaymentStatus.PROCESSING:
            result.processing = stat._count.id;
            break;
          case PaymentStatus.SUCCESS:
            result.success = stat._count.id;
            result.successAmount = stat._sum.totalAmount || 0;
            break;
          case PaymentStatus.FAILED:
            result.failed = stat._count.id;
            break;
          case PaymentStatus.EXPIRED:
            result.expired = stat._count.id;
            break;
          case PaymentStatus.REFUNDED:
            result.refunded = stat._count.id;
            break;
        }
      }

      return result;
    } catch (error) {
      console.error('获取支付统计信息失败:', error);
      throw error;
    }
  },
};