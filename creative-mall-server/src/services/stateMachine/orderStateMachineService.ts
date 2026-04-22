import { PrismaClient } from '@prisma/client';
import { OrderStateMachineManager } from './orderStateMachineManager';
import { 
  OrderStatus, 
  OrderStatusEvent, 
  StatusTransitionContext,
  StatusTransitionHistory 
} from './orderStatusEnums';

const prisma = new PrismaClient();

export class OrderStateMachineService {
  private static instance: OrderStateMachineService;
  private stateMachineManager: OrderStateMachineManager;

  private constructor() {
    this.stateMachineManager = OrderStateMachineManager.getInstance();
  }

  /**
   * 获取单例实例
   */
  static getInstance(): OrderStateMachineService {
    if (!OrderStateMachineService.instance) {
      OrderStateMachineService.instance = new OrderStateMachineService();
    }
    return OrderStateMachineService.instance;
  }

  /**
   * 执行状态转换
   */
  async transitionOrderStatus(
    orderId: number, 
    event: OrderStatusEvent, 
    context: StatusTransitionContext
  ): Promise<{
    success: boolean;
    fromStatus: OrderStatus;
    toStatus: OrderStatus;
    message: string;
  }> {
    try {
      // 获取订单当前状态
      const order = await prisma.order.findUnique({
        where: { id: orderId }
      });

      if (!order) {
        throw new Error('订单不存在');
      }

      const currentStatus = order.status as OrderStatus;

      // 获取状态机实例
      const stateMachine = this.stateMachineManager.getOrCreateStateMachine(
        orderId, 
        currentStatus
      );

      // 验证是否可以执行转换
      if (!stateMachine.canTransition(event)) {
        const availableTransitions = stateMachine.getAvailableTransitions();
        const availableEvents = availableTransitions.map(t => this.stateMachineManager.getAllTransitions().find(trans => trans.event === event)?.event).filter(Boolean);
        throw new Error(`当前状态 ${currentStatus} 无法执行事件 ${event}。可用事件: ${availableEvents.join(', ')}`);
      }

      // 执行状态转换
      await stateMachine.transition(event, context);

      // 更新数据库中的订单状态
      const newStatus = stateMachine.getCurrentState();
      await prisma.order.update({
        where: { id: orderId },
        data: { 
          status: newStatus,
          lastStatusChange: new Date(),
          statusVersion: { increment: 1 }
        }
      });

      // 记录状态转换历史到数据库
      await this.recordStatusHistory(orderId, currentStatus, newStatus, event, context);

      return {
        success: true,
        fromStatus: currentStatus,
        toStatus: newStatus,
        message: `订单状态从 ${this.getStatusName(currentStatus)} 转换为 ${this.getStatusName(newStatus)}`
      };

    } catch (error) {
      console.error('状态转换失败:', error);
      throw error;
    }
  }

  /**
   * 获取订单状态历史
   */
  async getOrderStatusHistory(orderId: number): Promise<StatusTransitionHistory[]> {
    try {
      const history = await prisma.orderStatusHistory.findMany({
        where: { orderId },
        orderBy: { createdAt: 'desc' }
      });

      return history.map(h => ({
        id: h.id,
        orderId: h.orderId,
        fromStatus: h.fromStatus as OrderStatus,
        toStatus: h.toStatus as OrderStatus,
        event: h.event as OrderStatusEvent,
        operatorId: h.operatorId || undefined,
        operatorType: h.operatorType as 'user' | 'admin' | 'system',
        reason: h.reason || undefined,
        metadata: h.metadata ? JSON.parse(h.metadata) : undefined,
        createdAt: h.createdAt
      }));
    } catch (error) {
      console.error('获取状态历史失败:', error);
      return [];
    }
  }

  /**
   * 获取订单可用转换
   */
  async getAvailableTransitions(orderId: number): Promise<Array<{
    event: OrderStatusEvent;
    toStatus: OrderStatus;
    description?: string;
  }>> {
    try {
      const order = await prisma.order.findUnique({
        where: { id: orderId }
      });

      if (!order) {
        throw new Error('订单不存在');
      }

      const currentStatus = order.status as OrderStatus;
      const stateMachine = this.stateMachineManager.getOrCreateStateMachine(
        orderId, 
        currentStatus
      );

      const availableTransitions = stateMachine.getAvailableTransitions();
      
      return availableTransitions.map(t => ({
        event: t.event,
        toStatus: t.to,
        description: t.description
      }));
    } catch (error) {
      console.error('获取可用转换失败:', error);
      return [];
    }
  }

  /**
   * 验证状态转换
   */
  async validateTransition(
    orderId: number, 
    event: OrderStatusEvent
  ): Promise<{
    valid: boolean;
    currentStatus: OrderStatus;
    message: string;
  }> {
    try {
      const order = await prisma.order.findUnique({
        where: { id: orderId }
      });

      if (!order) {
        return {
          valid: false,
          currentStatus: OrderStatus.CANCELLED, // 默认值
          message: '订单不存在'
        };
      }

      const currentStatus = order.status as OrderStatus;
      const stateMachine = this.stateMachineManager.getOrCreateStateMachine(
        orderId, 
        currentStatus
      );

      const canTransition = stateMachine.canTransition(event);

      return {
        valid: canTransition,
        currentStatus,
        message: canTransition 
          ? '状态转换有效' 
          : `当前状态 ${this.getStatusName(currentStatus)} 无法执行事件 ${event}`
      };
    } catch (error) {
      console.error('验证状态转换失败:', error);
      return {
        valid: false,
        currentStatus: OrderStatus.CANCELLED,
        message: '验证失败'
      };
    }
  }

  /**
   * 获取状态流转图
   */
  getStateTransitionGraph(): Array<{
    from: OrderStatus;
    to: OrderStatus;
    event: OrderStatusEvent;
    description?: string;
  }> {
    return this.stateMachineManager.getStateTransitionGraph();
  }

  /**
   * 记录状态转换历史到数据库
   */
  private async recordStatusHistory(
    orderId: number,
    fromStatus: OrderStatus,
    toStatus: OrderStatus,
    event: OrderStatusEvent,
    context: StatusTransitionContext
  ): Promise<void> {
    try {
      await prisma.orderStatusHistory.create({
        data: {
          orderId,
          fromStatus,
          toStatus,
          event,
          operatorId: context.userId,
          operatorType: context.operatorType,
          reason: context.reason,
          metadata: context.metadata ? JSON.stringify(context.metadata) : null
        }
      });
    } catch (error) {
      console.error('记录状态历史失败:', error);
      // 不抛出错误，避免影响主流程
    }
  }

  /**
   * 获取状态名称
   */
  private getStatusName(status: OrderStatus): string {
    const statusNames: Record<OrderStatus, string> = {
      [OrderStatus.PENDING_PAYMENT]: '待支付',
      [OrderStatus.PENDING_SHIP]: '待发货',
      [OrderStatus.PENDING_RECEIVE]: '待收货',
      [OrderStatus.COMPLETED]: '已完成',
      [OrderStatus.CANCELLED]: '已取消',
      [OrderStatus.REFUNDING]: '退款中',
      [OrderStatus.REFUNDED]: '已退款'
    };
    return statusNames[status] || '未知状态';
  }

  /**
   * 清理状态机实例
   */
  clearStateMachine(orderId: number): void {
    this.stateMachineManager.removeStateMachine(orderId);
  }

  /**
   * 清理所有状态机实例
   */
  clearAllStateMachines(): void {
    this.stateMachineManager.clearAllStateMachines();
  }
}