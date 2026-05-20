import { prisma } from '../utils/prisma';
import { OrderStateMachineService } from './stateMachine/orderStateMachineService';
import { OrderStatusEvent } from './stateMachine/orderStatusEnums';

export class AutoStatusTransitionService {
  private static instance: AutoStatusTransitionService;
  private stateMachineService: OrderStateMachineService;
  private isRunning = false;
  private intervalId: NodeJS.Timeout | null = null;

  private constructor() {
    this.stateMachineService = OrderStateMachineService.getInstance();
  }

  /**
   * 获取单例实例
   */
  static getInstance(): AutoStatusTransitionService {
    if (!AutoStatusTransitionService.instance) {
      AutoStatusTransitionService.instance = new AutoStatusTransitionService();
    }
    return AutoStatusTransitionService.instance;
  }

  /**
   * 启动自动化状态转换服务
   */
  start(intervalMs: number = 5 * 60 * 1000): void {
    if (this.isRunning) {
      console.log('自动化状态转换服务已在运行中');
      return;
    }

    console.log(`启动自动化状态转换服务，检查间隔: ${intervalMs}ms`);
    this.isRunning = true;

    // 立即执行一次
    void this.processAutoTransitions();

    // 设置定时任务
    this.intervalId = setInterval(() => {
      void this.processAutoTransitions();
    }, intervalMs);
  }

  /**
   * 停止自动化状态转换服务
   */
  stop(): void {
    if (!this.isRunning) {
      console.log('自动化状态转换服务未运行');
      return;
    }

    console.log('停止自动化状态转换服务');
    this.isRunning = false;

    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  /**
   * 处理自动化状态转换
   */
  async processAutoTransitions(): Promise<{
    timeoutProcessed: number;
    errors: string[];
  }> {
    const errors: string[] = [];
    let timeoutProcessed = 0;

    try {
      console.log('开始处理自动化状态转换...');

      // 1. 处理超时订单
      const timeoutResult = await this.processTimeoutOrders();
      timeoutProcessed = timeoutResult.processed;
      errors.push(...timeoutResult.errors);

      // 2. 可以添加其他自动化转换逻辑
      // 例如：物流状态同步、自动确认收货等

      console.log(`自动化状态转换处理完成: 超时订单 ${timeoutProcessed} 个，错误 ${errors.length} 个`);

    } catch (error: unknown) {
      console.error('处理自动化状态转换失败:', error);
      errors.push(error instanceof Error ? error.message : '未知错误');
    }

    return { timeoutProcessed, errors };
  }

  /**
   * 处理超时订单
   */
  private async processTimeoutOrders(): Promise<{
    processed: number;
    errors: string[];
  }> {
    const errors: string[] = [];
    let processed = 0;

    try {
      // 查找超时的待支付订单
      const timeoutOrders = await prisma.order.findMany({
        where: {
          status: 1, // 待支付
          timeoutAt: {
            lt: new Date() // 超时时间小于当前时间
          },
          timeoutStatus: 'pending' // 超时状态为pending
        },
        take: 100 // 限制每次处理的数量
      });

      console.log(`找到 ${timeoutOrders.length} 个超时订单`);

      for (const order of timeoutOrders) {
        try {
          // 使用状态机执行超时转换
          const result = await this.stateMachineService.transitionOrderStatus(
            order.id,
            OrderStatusEvent.TIMEOUT,
            {
              orderId: order.id,
              operatorType: 'system',
              reason: '订单超时自动取消',
              metadata: {
                timeoutAt: order.timeoutAt,
                originalStatus: order.status
              }
            }
          );

          if (result.success) {
            // 更新订单的超时状态
            await prisma.order.update({
              where: { id: order.id },
              data: {
                timeoutStatus: 'cancelled'
              }
            });

            processed++;
            console.log(`订单 ${order.orderNo} 超时自动取消成功`);
          }

        } catch (error: unknown) {
          const errorMsg = `处理订单 ${order.orderNo} 超时失败: ${error instanceof Error ? error.message : '未知错误'}`;
          console.error(errorMsg);
          errors.push(errorMsg);
        }
      }

    } catch (error: unknown) {
      console.error('查找超时订单失败:', error);
      errors.push(error instanceof Error ? error.message : '未知错误');
    }

    return { processed, errors };
  }

  /**
   * 手动触发超时处理（用于测试或紧急情况）
   */
  async triggerTimeoutProcessing(): Promise<{
    processed: number;
    errors: string[];
  }> {
    console.log('手动触发超时订单处理');
    return await this.processTimeoutOrders();
  }

  /**
   * 检查服务状态
   */
  getStatus(): {
    isRunning: boolean;
    hasInterval: boolean;
    nextRun?: Date;
  } {
    return {
      isRunning: this.isRunning,
      hasInterval: this.intervalId !== null
    };
  }

  /**
   * 获取超时配置
   */
  getTimeoutConfig(): {
    orderTimeoutMinutes: number;
    checkIntervalMinutes: number;
  } {
    return {
      orderTimeoutMinutes: 30, // 30分钟
      checkIntervalMinutes: 5  // 5分钟检查一次
    };
  }

  /**
   * 预计下次执行时间
   */
  getNextExecutionTime(): Date | null {
    if (!this.isRunning || !this.intervalId) {
      return null;
    }

    // 这里简化处理，实际应该记录上次执行时间
    const now = new Date();
    now.setMinutes(now.getMinutes() + 5);
    return now;
  }
}