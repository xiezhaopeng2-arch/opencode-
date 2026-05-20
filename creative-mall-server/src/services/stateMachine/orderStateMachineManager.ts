import { OrderStateMachine } from './orderStateMachine';
import { 
  OrderStatus, 
  OrderStatusEvent, 
  StatusTransition, 
  DEFAULT_TRANSITIONS 
} from './orderStatusEnums';

export class OrderStateMachineManager {
  private static instance: OrderStateMachineManager;
  private stateMachines: Map<number, OrderStateMachine> = new Map();
  private transitions: StatusTransition[] = [...DEFAULT_TRANSITIONS];

  private constructor() {}

  /**
   * 获取单例实例
   */
  static getInstance(): OrderStateMachineManager {
    if (!OrderStateMachineManager.instance) {
      OrderStateMachineManager.instance = new OrderStateMachineManager();
    }
    return OrderStateMachineManager.instance;
  }

  /**
   * 获取状态机实例
   */
  getStateMachine(orderId: number, initialState: OrderStatus): OrderStateMachine {
    if (!this.stateMachines.has(orderId)) {
      const stateMachine = new OrderStateMachine(orderId, initialState, this.transitions);
      this.stateMachines.set(orderId, stateMachine);
    }
    return this.stateMachines.get(orderId);
  }

  /**
   * 获取或创建状态机实例
   */
  getOrCreateStateMachine(orderId: number, initialState: OrderStatus): OrderStateMachine {
    return this.getStateMachine(orderId, initialState);
  }

  /**
   * 移除状态机实例
   */
  removeStateMachine(orderId: number): boolean {
    return this.stateMachines.delete(orderId);
  }

  /**
   * 注册状态转换规则
   */
  registerTransition(transition: StatusTransition): void {
    // 检查是否已存在相同的转换规则
    const existingIndex = this.transitions.findIndex(
      t => t.from === transition.from && t.event === transition.event
    );
    
    if (existingIndex >= 0) {
      // 替换现有规则
      this.transitions[existingIndex] = transition;
    } else {
      // 添加新规则
      this.transitions.push(transition);
    }

    // 更新所有现有状态机的转换规则
    this.stateMachines.forEach(_stateMachine => {
      // 这里需要重新初始化状态机的转换规则
      // 由于状态机内部的转换规则是私有的，我们需要重新创建状态机
      // 在实际应用中，可能需要更复杂的机制来更新转换规则
    });
  }

  /**
   * 批量注册状态转换规则
   */
  registerTransitions(transitions: StatusTransition[]): void {
    transitions.forEach(transition => this.registerTransition(transition));
  }

  /**
   * 获取所有可用转换规则
   */
  getAllTransitions(): StatusTransition[] {
    return [...this.transitions];
  }

  /**
   * 验证状态转换是否有效
   */
  validateTransition(from: OrderStatus, event: OrderStatusEvent): boolean {
    return this.transitions.some(
      t => t.from === from && t.event === event
    );
  }

  /**
   * 获取指定状态的所有可能转换
   */
  getTransitionsFromStatus(status: OrderStatus): StatusTransition[] {
    return this.transitions.filter(t => t.from === status);
  }

  /**
   * 获取指定事件的所有可能转换
   */
  getTransitionsByEvent(event: OrderStatusEvent): StatusTransition[] {
    return this.transitions.filter(t => t.event === event);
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
   * 清理所有状态机实例
   */
  clearAllStateMachines(): void {
    this.stateMachines.clear();
  }

  /**
   * 获取状态机实例数量
   */
  getStateMachineCount(): number {
    return this.stateMachines.size;
  }

  /**
   * 检查状态机实例是否存在
   */
  hasStateMachine(orderId: number): boolean {
    return this.stateMachines.has(orderId);
  }

  /**
   * 获取所有状态机实例的订单ID
   */
  getAllOrderIds(): number[] {
    return Array.from(this.stateMachines.keys());
  }

  /**
   * 重置管理器（用于测试）
   */
  reset(): void {
    this.stateMachines.clear();
    this.transitions = [...DEFAULT_TRANSITIONS];
  }
}