import { 
  OrderStatus, 
  OrderStatusEvent, 
  StatusTransition, 
  StatusTransitionContext,
  StatusTransitionHistory,
  DEFAULT_TRANSITIONS,
  STATUS_INFO
} from './orderStatusEnums';

export class OrderStateMachine {
  private currentState: OrderStatus;
  private orderId: number;
  private transitions: StatusTransition[];
  private history: StatusTransitionHistory[] = [];

  constructor(orderId: number, initialState: OrderStatus, customTransitions?: StatusTransition[]) {
    this.orderId = orderId;
    this.currentState = initialState;
    this.transitions = customTransitions || DEFAULT_TRANSITIONS;
  }

  /**
   * 执行状态转换
   */
  async transition(event: OrderStatusEvent, context: StatusTransitionContext): Promise<boolean> {
    // 查找可用的转换规则
    const transition = this.findTransition(event);
    if (!transition) {
      throw new Error(`无法从状态 ${this.currentState} 执行事件 ${event}`);
    }

    // 验证转换条件
    if (transition.condition) {
      const canTransition = await transition.condition();
      if (!canTransition) {
        throw new Error(`状态转换条件不满足: ${transition.description}`);
      }
    }

    // 执行转换动作
    if (transition.action) {
      await transition.action();
    }

    // 记录转换历史
    const historyRecord: StatusTransitionHistory = {
      id: Date.now(), // 临时ID，实际应该由数据库生成
      orderId: this.orderId,
      fromStatus: this.currentState,
      toStatus: transition.to,
      event: event,
      operatorId: context.userId,
      operatorType: context.operatorType,
      reason: context.reason,
      metadata: context.metadata,
      createdAt: new Date()
    };

    this.history.push(historyRecord);

    // 更新当前状态
    this.currentState = transition.to;

    return true;
  }

  /**
   * 验证是否可以执行指定事件
   */
  canTransition(event: OrderStatusEvent): boolean {
    return this.findTransition(event) !== undefined;
  }

  /**
   * 获取当前状态
   */
  getCurrentState(): OrderStatus {
    return this.currentState;
  }

  /**
   * 获取当前状态信息
   */
  getCurrentStatusInfo() {
    return STATUS_INFO[this.currentState];
  }

  /**
   * 获取可用转换列表
   */
  getAvailableTransitions(): StatusTransition[] {
    return this.transitions.filter(t => t.from === this.currentState);
  }

  /**
   * 获取状态历史
   */
  getHistory(): StatusTransitionHistory[] {
    return [...this.history];
  }

  /**
   * 获取订单ID
   */
  getOrderId(): number {
    return this.orderId;
  }

  /**
   * 查找转换规则
   */
  private findTransition(event: OrderStatusEvent): StatusTransition | undefined {
    return this.transitions.find(
      t => t.from === this.currentState && t.event === event
    );
  }

  /**
   * 重置状态机（用于测试或特殊场景）
   */
  reset(newState: OrderStatus): void {
    this.currentState = newState;
    this.history = [];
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
    return this.transitions.map(t => ({
      from: t.from,
      to: t.to,
      event: t.event,
      description: t.description
    }));
  }

  /**
   * 验证状态转换是否有效
   */
  isValidTransition(from: OrderStatus, event: OrderStatusEvent): boolean {
    return this.transitions.some(
      t => t.from === from && t.event === event
    );
  }

  /**
   * 获取状态名称
   */
  getStatusName(status: OrderStatus): string {
    return STATUS_INFO[status]?.name || '未知状态';
  }

  /**
   * 获取事件名称
   */
  getEventName(event: OrderStatusEvent): string {
    const eventNames: Record<OrderStatusEvent, string> = {
      [OrderStatusEvent.PAY]: '支付',
      [OrderStatusEvent.SHIP]: '发货',
      [OrderStatusEvent.RECEIVE]: '收货',
      [OrderStatusEvent.CANCEL]: '取消',
      [OrderStatusEvent.APPLY_REFUND]: '申请退款',
      [OrderStatusEvent.APPROVE_REFUND]: '批准退款',
      [OrderStatusEvent.REJECT_REFUND]: '拒绝退款',
      [OrderStatusEvent.TIMEOUT]: '超时'
    };
    return eventNames[event] || '未知事件';
  }
}