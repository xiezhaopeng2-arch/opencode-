// 使用类型安全的 Prisma mock
import { createPrismaMock, clearAllMocks } from '../src/utils/mockPrisma';
import { MockPrismaClient } from '../src/types/prisma-mock';

// 创建 mock 对象
let mockPrisma: MockPrismaClient;

jest.mock('../src/utils/prisma', () => {
  mockPrisma = createPrismaMock();
  return {
    prisma: mockPrisma,
  };
});

import { OrderStateMachine, OrderStateMachineManager, OrderStatus, OrderStatusEvent } from '../src/services/stateMachine';

describe('OrderStateMachine', () => {
  let stateMachine: OrderStateMachine;

  beforeEach(() => {
    stateMachine = new OrderStateMachine(1, OrderStatus.PENDING_PAYMENT);
  });

  describe('状态转换', () => {
    it('应该能从待支付转换到待发货（支付事件）', async () => {
      const context = {
        orderId: 1,
        userId: 1,
        operatorType: 'user' as const,
        reason: '用户支付'
      };

      const result = await stateMachine.transition(OrderStatusEvent.PAY, context);
      
      expect(result).toBe(true);
      expect(stateMachine.getCurrentState()).toBe(OrderStatus.PENDING_SHIP);
    });

    it('应该能从待发货转换到待收货（发货事件）', async () => {
      // 先转换到待发货
      stateMachine = new OrderStateMachine(1, OrderStatus.PENDING_SHIP);
      const context = {
        orderId: 1,
        operatorType: 'admin' as const,
        reason: '商家发货'
      };

      const result = await stateMachine.transition(OrderStatusEvent.SHIP, context);
      
      expect(result).toBe(true);
      expect(stateMachine.getCurrentState()).toBe(OrderStatus.PENDING_RECEIVE);
    });

    it('应该能从待收货转换到已完成（收货事件）', async () => {
      stateMachine = new OrderStateMachine(1, OrderStatus.PENDING_RECEIVE);
      const context = {
        orderId: 1,
        userId: 1,
        operatorType: 'user' as const,
        reason: '用户确认收货'
      };

      const result = await stateMachine.transition(OrderStatusEvent.RECEIVE, context);
      
      expect(result).toBe(true);
      expect(stateMachine.getCurrentState()).toBe(OrderStatus.COMPLETED);
    });

    it('应该能从待支付转换到已取消（取消事件）', async () => {
      const context = {
        orderId: 1,
        userId: 1,
        operatorType: 'user' as const,
        reason: '用户取消'
      };

      const result = await stateMachine.transition(OrderStatusEvent.CANCEL, context);
      
      expect(result).toBe(true);
      expect(stateMachine.getCurrentState()).toBe(OrderStatus.CANCELLED);
    });

    it('应该能从待支付转换到已取消（超时事件）', async () => {
      const context = {
        orderId: 1,
        operatorType: 'system' as const,
        reason: '订单超时'
      };

      const result = await stateMachine.transition(OrderStatusEvent.TIMEOUT, context);
      
      expect(result).toBe(true);
      expect(stateMachine.getCurrentState()).toBe(OrderStatus.CANCELLED);
    });

    it('应该能从待发货转换到退款中（申请退款事件）', async () => {
      stateMachine = new OrderStateMachine(1, OrderStatus.PENDING_SHIP);
      const context = {
        orderId: 1,
        userId: 1,
        operatorType: 'user' as const,
        reason: '用户申请退款'
      };

      const result = await stateMachine.transition(OrderStatusEvent.APPLY_REFUND, context);
      
      expect(result).toBe(true);
      expect(stateMachine.getCurrentState()).toBe(OrderStatus.REFUNDING);
    });

    it('应该能从退款中转换到已退款（批准退款事件）', async () => {
      stateMachine = new OrderStateMachine(1, OrderStatus.REFUNDING);
      const context = {
        orderId: 1,
        operatorType: 'admin' as const,
        reason: '商家批准退款'
      };

      const result = await stateMachine.transition(OrderStatusEvent.APPROVE_REFUND, context);
      
      expect(result).toBe(true);
      expect(stateMachine.getCurrentState()).toBe(OrderStatus.REFUNDED);
    });

    it('应该能从退款中转换到待发货（拒绝退款事件）', async () => {
      stateMachine = new OrderStateMachine(1, OrderStatus.REFUNDING);
      const context = {
        orderId: 1,
        operatorType: 'admin' as const,
        reason: '商家拒绝退款'
      };

      const result = await stateMachine.transition(OrderStatusEvent.REJECT_REFUND, context);
      
      expect(result).toBe(true);
      expect(stateMachine.getCurrentState()).toBe(OrderStatus.PENDING_SHIP);
    });
  });

  describe('状态验证', () => {
    it('应该能验证有效的状态转换', () => {
      expect(stateMachine.canTransition(OrderStatusEvent.PAY)).toBe(true);
      expect(stateMachine.canTransition(OrderStatusEvent.CANCEL)).toBe(true);
      expect(stateMachine.canTransition(OrderStatusEvent.TIMEOUT)).toBe(true);
    });

    it('应该能拒绝无效的状态转换', () => {
      expect(stateMachine.canTransition(OrderStatusEvent.SHIP)).toBe(false);
      expect(stateMachine.canTransition(OrderStatusEvent.RECEIVE)).toBe(false);
      expect(stateMachine.canTransition(OrderStatusEvent.APPLY_REFUND)).toBe(false);
    });

    it('应该能获取可用转换列表', () => {
      const transitions = stateMachine.getAvailableTransitions();
      
      expect(transitions.length).toBe(3); // PAY, CANCEL, TIMEOUT
      expect(transitions.map(t => t.event)).toContain(OrderStatusEvent.PAY);
      expect(transitions.map(t => t.event)).toContain(OrderStatusEvent.CANCEL);
      expect(transitions.map(t => t.event)).toContain(OrderStatusEvent.TIMEOUT);
    });
  });

  describe('状态历史', () => {
    it('应该记录状态转换历史', async () => {
      const context = {
        orderId: 1,
        userId: 1,
        operatorType: 'user' as const,
        reason: '用户支付'
      };

      await stateMachine.transition(OrderStatusEvent.PAY, context);
      
      const history = stateMachine.getHistory();
      expect(history.length).toBe(1);
      expect(history[0].fromStatus).toBe(OrderStatus.PENDING_PAYMENT);
      expect(history[0].toStatus).toBe(OrderStatus.PENDING_SHIP);
      expect(history[0].event).toBe(OrderStatusEvent.PAY);
      expect(history[0].operatorType).toBe('user');
    });

    it('应该记录多次状态转换历史', async () => {
      const context1 = {
        orderId: 1,
        userId: 1,
        operatorType: 'user' as const,
        reason: '用户支付'
      };

      const context2 = {
        orderId: 1,
        operatorType: 'admin' as const,
        reason: '商家发货'
      };

      // 第一次转换：待支付 -> 待发货
      await stateMachine.transition(OrderStatusEvent.PAY, context1);
      
      // 第二次转换：待发货 -> 待收货（使用同一个状态机实例）
      await stateMachine.transition(OrderStatusEvent.SHIP, context2);
      
      const history = stateMachine.getHistory();
      expect(history.length).toBe(2);
      expect(history[0].fromStatus).toBe(OrderStatus.PENDING_PAYMENT);
      expect(history[0].toStatus).toBe(OrderStatus.PENDING_SHIP);
      expect(history[1].fromStatus).toBe(OrderStatus.PENDING_SHIP);
      expect(history[1].toStatus).toBe(OrderStatus.PENDING_RECEIVE);
    });
  });

  describe('状态信息', () => {
    it('应该能获取当前状态信息', () => {
      const statusInfo = stateMachine.getCurrentStatusInfo();
      
      expect(statusInfo.status).toBe(OrderStatus.PENDING_PAYMENT);
      expect(statusInfo.name).toBe('待支付');
      expect(statusInfo.color).toBe('#E6A23C');
    });

    it('应该能获取状态名称', () => {
      expect(stateMachine.getStatusName(OrderStatus.PENDING_PAYMENT)).toBe('待支付');
      expect(stateMachine.getStatusName(OrderStatus.PENDING_SHIP)).toBe('待发货');
      expect(stateMachine.getStatusName(OrderStatus.COMPLETED)).toBe('已完成');
    });

    it('应该能获取事件名称', () => {
      expect(stateMachine.getEventName(OrderStatusEvent.PAY)).toBe('支付');
      expect(stateMachine.getEventName(OrderStatusEvent.SHIP)).toBe('发货');
      expect(stateMachine.getEventName(OrderStatusEvent.RECEIVE)).toBe('收货');
    });
  });

  describe('错误处理', () => {
    it('应该抛出错误当尝试无效转换', async () => {
      const context = {
        orderId: 1,
        userId: 1,
        operatorType: 'user' as const,
        reason: '测试'
      };

      await expect(stateMachine.transition(OrderStatusEvent.SHIP, context))
        .rejects.toThrow('无法从状态 1 执行事件 ship');
    });

    it('应该抛出错误当尝试无效事件', async () => {
      const context = {
        orderId: 1,
        userId: 1,
        operatorType: 'user' as const,
        reason: '测试'
      };

      await expect(stateMachine.transition(OrderStatusEvent.RECEIVE, context))
        .rejects.toThrow('无法从状态 1 执行事件 receive');
    });
  });
});

describe('OrderStateMachineManager', () => {
  let manager: OrderStateMachineManager;

  beforeEach(() => {
    manager = OrderStateMachineManager.getInstance();
    manager.reset();
  });

  describe('状态机实例管理', () => {
    it('应该能获取状态机实例', () => {
      const stateMachine = manager.getStateMachine(1, OrderStatus.PENDING_PAYMENT);
      
      expect(stateMachine).toBeDefined();
      expect(stateMachine.getOrderId()).toBe(1);
      expect(stateMachine.getCurrentState()).toBe(OrderStatus.PENDING_PAYMENT);
    });

    it('应该为同一订单返回相同的状态机实例', () => {
      const stateMachine1 = manager.getStateMachine(1, OrderStatus.PENDING_PAYMENT);
      const stateMachine2 = manager.getStateMachine(1, OrderStatus.PENDING_PAYMENT);
      
      expect(stateMachine1).toBe(stateMachine2);
    });

    it('应该能移除状态机实例', () => {
      manager.getStateMachine(1, OrderStatus.PENDING_PAYMENT);
      expect(manager.hasStateMachine(1)).toBe(true);
      
      manager.removeStateMachine(1);
      expect(manager.hasStateMachine(1)).toBe(false);
    });

    it('应该能获取状态机实例数量', () => {
      expect(manager.getStateMachineCount()).toBe(0);
      
      manager.getStateMachine(1, OrderStatus.PENDING_PAYMENT);
      expect(manager.getStateMachineCount()).toBe(1);
      
      manager.getStateMachine(2, OrderStatus.PENDING_PAYMENT);
      expect(manager.getStateMachineCount()).toBe(2);
    });
  });

  describe('状态转换规则', () => {
    it('应该能获取所有转换规则', () => {
      const transitions = manager.getAllTransitions();
      
      expect(transitions.length).toBeGreaterThan(0);
      expect(transitions.some(t => t.event === OrderStatusEvent.PAY)).toBe(true);
      expect(transitions.some(t => t.event === OrderStatusEvent.SHIP)).toBe(true);
    });

    it('应该能验证状态转换', () => {
      expect(manager.validateTransition(OrderStatus.PENDING_PAYMENT, OrderStatusEvent.PAY)).toBe(true);
      expect(manager.validateTransition(OrderStatus.PENDING_PAYMENT, OrderStatusEvent.SHIP)).toBe(false);
    });

    it('应该能获取指定状态的转换', () => {
      const transitions = manager.getTransitionsFromStatus(OrderStatus.PENDING_PAYMENT);
      
      expect(transitions.length).toBe(3); // PAY, CANCEL, TIMEOUT
      expect(transitions.every(t => t.from === OrderStatus.PENDING_PAYMENT)).toBe(true);
    });

    it('应该能获取指定事件的转换', () => {
      const transitions = manager.getTransitionsByEvent(OrderStatusEvent.PAY);
      
      expect(transitions.length).toBe(1);
      expect(transitions[0].event).toBe(OrderStatusEvent.PAY);
      expect(transitions[0].from).toBe(OrderStatus.PENDING_PAYMENT);
      expect(transitions[0].to).toBe(OrderStatus.PENDING_SHIP);
    });
  });

  describe('状态流转图', () => {
    it('应该能获取状态流转图', () => {
      const graph = manager.getStateTransitionGraph();
      
      expect(graph.length).toBeGreaterThan(0);
      expect(graph[0]).toHaveProperty('from');
      expect(graph[0]).toHaveProperty('to');
      expect(graph[0]).toHaveProperty('event');
    });
  });
});