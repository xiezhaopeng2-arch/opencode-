import { Prisma } from '@prisma/client';
import { prisma } from '../utils/prisma';
import { OrderStatus, OrderStatusEvent } from './stateMachine/orderStatusEnums';

export interface StatusHistoryQuery {
  orderId?: number;
  startDate?: Date;
  endDate?: Date;
  fromStatus?: OrderStatus;
  toStatus?: OrderStatus;
  event?: OrderStatusEvent;
  operatorType?: 'user' | 'admin' | 'system';
  page?: number;
  pageSize?: number;
}

export interface StatusHistoryStats {
  totalTransitions: number;
  transitionsByEvent: Record<string, number>;
  transitionsByOperatorType: Record<string, number>;
  averageTransitionTime: number;
  mostCommonTransitions: Array<{
    fromStatus: OrderStatus;
    toStatus: OrderStatus;
    count: number;
  }>;
}

export class OrderStatusHistoryService {
  private static instance: OrderStatusHistoryService;

  private constructor() {}

  /**
   * 获取单例实例
   */
  static getInstance(): OrderStatusHistoryService {
    if (!OrderStatusHistoryService.instance) {
      OrderStatusHistoryService.instance = new OrderStatusHistoryService();
    }
    return OrderStatusHistoryService.instance;
  }

  /**
   * 查询状态历史记录
   */
  async queryStatusHistory(query: StatusHistoryQuery) {
    try {
      const where: Prisma.OrderStatusHistoryWhereInput = {};

      if (query.orderId) {
        where.orderId = query.orderId;
      }

      if (query.startDate || query.endDate) {
        where.createdAt = {};
        if (query.startDate) {
          where.createdAt.gte = query.startDate;
        }
        if (query.endDate) {
          where.createdAt.lte = query.endDate;
        }
      }

      if (query.fromStatus !== undefined) {
        where.fromStatus = query.fromStatus;
      }

      if (query.toStatus !== undefined) {
        where.toStatus = query.toStatus;
      }

      if (query.event) {
        where.event = query.event;
      }

      if (query.operatorType) {
        where.operatorType = query.operatorType;
      }

      const page = query.page || 1;
      const pageSize = query.pageSize || 20;

      const [list, total] = await Promise.all([
        prisma.orderStatusHistory.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip: (page - 1) * pageSize,
          take: pageSize,
          include: {
            order: {
              select: {
                orderNo: true,
                userId: true,
                status: true
              }
            }
          }
        }),
        prisma.orderStatusHistory.count({ where })
      ]);

      return {
        list: list.map(h => ({
          id: h.id,
          orderId: h.orderId,
          orderNo: h.order.orderNo,
          userId: h.order.userId,
          orderStatus: h.order.status,
          fromStatus: h.fromStatus,
          toStatus: h.toStatus,
          event: h.event,
          operatorId: h.operatorId,
          operatorType: h.operatorType,
          reason: h.reason,
          metadata: h.metadata ? JSON.parse(h.metadata) : null,
          createdAt: h.createdAt
        })),
        pagination: {
          page,
          pageSize,
          total,
          totalPages: Math.ceil(total / pageSize)
        }
      };
    } catch (error) {
      console.error('查询状态历史失败:', error);
      throw error;
    }
  }

  /**
   * 获取状态历史统计
   */
  async getStatusHistoryStats(query: StatusHistoryQuery): Promise<StatusHistoryStats> {
    try {
      const where: Prisma.OrderStatusHistoryWhereInput = {};

      if (query.orderId) {
        where.orderId = query.orderId;
      }

      if (query.startDate || query.endDate) {
        where.createdAt = {};
        if (query.startDate) {
          where.createdAt.gte = query.startDate;
        }
        if (query.endDate) {
          where.createdAt.lte = query.endDate;
        }
      }

      const history = await prisma.orderStatusHistory.findMany({
        where,
        orderBy: { createdAt: 'asc' }
      });

      // 计算统计信息
      const transitionsByEvent: Record<string, number> = {};
      const transitionsByOperatorType: Record<string, number> = {};
      const transitionsByKey: Record<string, number> = {};

      let totalTransitionTime = 0;
      let transitionCount = 0;

      for (let i = 0; i < history.length; i++) {
        const record = history[i];

        // 统计事件类型
        transitionsByEvent[record.event] = (transitionsByEvent[record.event] || 0) + 1;

        // 统计操作人类型
        transitionsByOperatorType[record.operatorType] = 
          (transitionsByOperatorType[record.operatorType] || 0) + 1;

        // 统计转换组合
        const key = `${record.fromStatus}->${record.toStatus}`;
        transitionsByKey[key] = (transitionsByKey[key] || 0) + 1;

        // 计算转换时间（如果有前一条记录）
        if (i > 0) {
          const prevRecord = history[i - 1];
          if (prevRecord.orderId === record.orderId) {
            const timeDiff = record.createdAt.getTime() - prevRecord.createdAt.getTime();
            totalTransitionTime += timeDiff;
            transitionCount++;
          }
        }
      }

      // 获取最常见的转换
      const mostCommonTransitions = Object.entries(transitionsByKey)
        .map(([key, count]) => {
          const [fromStatus, toStatus] = key.split('->').map(Number);
          return { fromStatus: fromStatus as OrderStatus, toStatus: toStatus as OrderStatus, count };
        })
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      return {
        totalTransitions: history.length,
        transitionsByEvent,
        transitionsByOperatorType,
        averageTransitionTime: transitionCount > 0 ? totalTransitionTime / transitionCount : 0,
        mostCommonTransitions
      };
    } catch (error) {
      console.error('获取状态历史统计失败:', error);
      throw error;
    }
  }

  /**
   * 获取订单状态时间线
   */
  async getOrderStatusTimeline(orderId: number) {
    try {
      const history = await prisma.orderStatusHistory.findMany({
        where: { orderId },
        orderBy: { createdAt: 'asc' }
      });

      const timeline = history.map(h => ({
        id: h.id,
        fromStatus: h.fromStatus,
        toStatus: h.toStatus,
        event: h.event,
        operatorId: h.operatorId,
        operatorType: h.operatorType,
        reason: h.reason,
        createdAt: h.createdAt,
        metadata: h.metadata ? JSON.parse(h.metadata) : null
      }));

      return {
        orderId,
        timeline,
        totalSteps: timeline.length
      };
    } catch (error) {
      console.error('获取订单状态时间线失败:', error);
      throw error;
    }
  }

  /**
   * 导出状态历史报告
   */
  async exportStatusHistoryReport(query: StatusHistoryQuery, format: 'json' | 'csv' = 'json') {
    try {
      const where: Prisma.OrderStatusHistoryWhereInput = {};

      if (query.orderId) {
        where.orderId = query.orderId;
      }

      if (query.startDate || query.endDate) {
        where.createdAt = {};
        if (query.startDate) {
          where.createdAt.gte = query.startDate;
        }
        if (query.endDate) {
          where.createdAt.lte = query.endDate;
        }
      }

      const history = await prisma.orderStatusHistory.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: {
          order: {
            select: {
              orderNo: true,
              userId: true,
              status: true,
              createdAt: true
            }
          }
        }
      });

      const reportData = history.map(h => ({
        订单ID: h.orderId,
        订单号: h.order.orderNo,
        用户ID: h.order.userId,
        原状态: h.fromStatus,
        目标状态: h.toStatus,
        事件: h.event,
        操作人ID: h.operatorId,
        操作人类型: h.operatorType,
        原因: h.reason,
        转换时间: h.createdAt,
        订单创建时间: h.order.createdAt
      }));

      if (format === 'csv') {
        // 这里可以添加CSV导出逻辑
        return reportData;
      }

      return reportData;
    } catch (error) {
      console.error('导出状态历史报告失败:', error);
      throw error;
    }
  }

  /**
   * 清理旧的状态历史记录
   */
  async cleanupOldStatusHistory(daysToKeep: number = 365): Promise<number> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

      const result = await prisma.orderStatusHistory.deleteMany({
        where: {
          createdAt: {
            lt: cutoffDate
          }
        }
      });

      console.log(`清理了 ${result.count} 条旧的状态历史记录`);
      return result.count;
    } catch (error) {
      console.error('清理状态历史记录失败:', error);
      throw error;
    }
  }
}