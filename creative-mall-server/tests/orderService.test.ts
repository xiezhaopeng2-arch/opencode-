import {
  OrderStatus,
  OrderStatusEvent,
  DEFAULT_TRANSITIONS,
  STATUS_INFO
} from '../src/services/stateMachine/orderStatusEnums';
import { createPrismaMock, clearAllMocks } from '../src/utils/mockPrisma';
import { MockPrismaClient } from '../src/types/prisma-mock';

// 使用类型安全的 Prisma mock
const mockPrisma: MockPrismaClient = createPrismaMock();

// 设置默认的 mock 返回值
mockPrisma.$transaction.mockImplementation((fn: any) => fn());

jest.mock('../src/utils/prisma', () => ({
  prisma: mockPrisma,
}));

const ORDER_STATUS = {
  PENDING_PAYMENT: 1,
  PENDING_SHIP: 2,
  PENDING_RECEIVE: 3,
  COMPLETED: 4,
  CANCELLED: 5,
  REFUNDING: 6,
  REFUNDED: 7,
} as const;

describe('订单状态机校验', () => {
  describe('validateStateTransition', () => {
    const validateStateTransition = (fromStatus: number, event: OrderStatusEvent): boolean => {
      return DEFAULT_TRANSITIONS.some(
        t => t.from === fromStatus && t.event === event
      );
    };

    it('待支付状态可以支付', () => {
      expect(validateStateTransition(ORDER_STATUS.PENDING_PAYMENT, OrderStatusEvent.PAY)).toBe(true);
    });

    it('待支付状态可以取消', () => {
      expect(validateStateTransition(ORDER_STATUS.PENDING_PAYMENT, OrderStatusEvent.CANCEL)).toBe(true);
    });

    it('待支付状态可以超时取消', () => {
      expect(validateStateTransition(ORDER_STATUS.PENDING_PAYMENT, OrderStatusEvent.TIMEOUT)).toBe(true);
    });

    it('待支付状态不能直接发货', () => {
      expect(validateStateTransition(ORDER_STATUS.PENDING_PAYMENT, OrderStatusEvent.SHIP)).toBe(false);
    });

    it('待支付状态不能直接确认收货', () => {
      expect(validateStateTransition(ORDER_STATUS.PENDING_PAYMENT, OrderStatusEvent.RECEIVE)).toBe(false);
    });

    it('待发货状态可以发货', () => {
      expect(validateStateTransition(ORDER_STATUS.PENDING_SHIP, OrderStatusEvent.SHIP)).toBe(true);
    });

    it('待发货状态可以申请退款', () => {
      expect(validateStateTransition(ORDER_STATUS.PENDING_SHIP, OrderStatusEvent.APPLY_REFUND)).toBe(true);
    });

    it('待收货状态可以确认收货', () => {
      expect(validateStateTransition(ORDER_STATUS.PENDING_RECEIVE, OrderStatusEvent.RECEIVE)).toBe(true);
    });

    it('待收货状态可以申请退款', () => {
      expect(validateStateTransition(ORDER_STATUS.PENDING_RECEIVE, OrderStatusEvent.APPLY_REFUND)).toBe(true);
    });

    it('已完成状态不能取消', () => {
      expect(validateStateTransition(ORDER_STATUS.COMPLETED, OrderStatusEvent.CANCEL)).toBe(false);
    });

    it('已取消状态不能任何操作', () => {
      expect(validateStateTransition(ORDER_STATUS.CANCELLED, OrderStatusEvent.PAY)).toBe(false);
      expect(validateStateTransition(ORDER_STATUS.CANCELLED, OrderStatusEvent.SHIP)).toBe(false);
    });

    it('退款中状态可以批准退款', () => {
      expect(validateStateTransition(ORDER_STATUS.REFUNDING, OrderStatusEvent.APPROVE_REFUND)).toBe(true);
    });

    it('退款中状态可以拒绝退款', () => {
      expect(validateStateTransition(ORDER_STATUS.REFUNDING, OrderStatusEvent.REJECT_REFUND)).toBe(true);
    });
  });

  describe('STATUS_INFO', () => {
    it('应该包含所有订单状态的信息', () => {
      expect(STATUS_INFO[OrderStatus.PENDING_PAYMENT]).toBeDefined();
      expect(STATUS_INFO[OrderStatus.PENDING_SHIP]).toBeDefined();
      expect(STATUS_INFO[OrderStatus.PENDING_RECEIVE]).toBeDefined();
      expect(STATUS_INFO[OrderStatus.COMPLETED]).toBeDefined();
      expect(STATUS_INFO[OrderStatus.CANCELLED]).toBeDefined();
      expect(STATUS_INFO[OrderStatus.REFUNDING]).toBeDefined();
      expect(STATUS_INFO[OrderStatus.REFUNDED]).toBeDefined();
    });

    it('每个状态应该有正确的名称', () => {
      expect(STATUS_INFO[OrderStatus.PENDING_PAYMENT].name).toBe('待支付');
      expect(STATUS_INFO[OrderStatus.PENDING_SHIP].name).toBe('待发货');
      expect(STATUS_INFO[OrderStatus.PENDING_RECEIVE].name).toBe('待收货');
      expect(STATUS_INFO[OrderStatus.COMPLETED].name).toBe('已完成');
      expect(STATUS_INFO[OrderStatus.CANCELLED].name).toBe('已取消');
      expect(STATUS_INFO[OrderStatus.REFUNDING].name).toBe('退款中');
      expect(STATUS_INFO[OrderStatus.REFUNDED].name).toBe('已退款');
    });
  });

  describe('DEFAULT_TRANSITIONS', () => {
    it('应该定义完整的状态流转图', () => {
      expect(DEFAULT_TRANSITIONS.length).toBeGreaterThan(0);
    });

    it('每个转换应该有 from、to、event 属性', () => {
      DEFAULT_TRANSITIONS.forEach(t => {
        expect(t.from).toBeDefined();
        expect(t.to).toBeDefined();
        expect(t.event).toBeDefined();
      });
    });

    it('待支付 -> 待发货（支付）', () => {
      const transition = DEFAULT_TRANSITIONS.find(
        t => t.from === OrderStatus.PENDING_PAYMENT && t.event === OrderStatusEvent.PAY
      );
      expect(transition?.to).toBe(OrderStatus.PENDING_SHIP);
    });

    it('待发货 -> 待收货（发货）', () => {
      const transition = DEFAULT_TRANSITIONS.find(
        t => t.from === OrderStatus.PENDING_SHIP && t.event === OrderStatusEvent.SHIP
      );
      expect(transition?.to).toBe(OrderStatus.PENDING_RECEIVE);
    });

    it('待收货 -> 已完成（收货）', () => {
      const transition = DEFAULT_TRANSITIONS.find(
        t => t.from === OrderStatus.PENDING_RECEIVE && t.event === OrderStatusEvent.RECEIVE
      );
      expect(transition?.to).toBe(OrderStatus.COMPLETED);
    });
  });
});

describe('订单状态常量', () => {
  it('订单状态值应该正确', () => {
    expect(ORDER_STATUS.PENDING_PAYMENT).toBe(1);
    expect(ORDER_STATUS.PENDING_SHIP).toBe(2);
    expect(ORDER_STATUS.PENDING_RECEIVE).toBe(3);
    expect(ORDER_STATUS.COMPLETED).toBe(4);
    expect(ORDER_STATUS.CANCELLED).toBe(5);
    expect(ORDER_STATUS.REFUNDING).toBe(6);
    expect(ORDER_STATUS.REFUNDED).toBe(7);
  });
});

describe('订单生命周期完整流程', () => {
  it('正常订单流程: 待支付 -> 待发货 -> 待收货 -> 已完成', () => {
    // 步骤1: 支付 (待支付 -> 待发货)
    let currentStatus = OrderStatus.PENDING_PAYMENT;
    let transition = DEFAULT_TRANSITIONS.find(
      t => t.from === currentStatus && t.event === OrderStatusEvent.PAY
    );
    expect(transition).toBeDefined();
    currentStatus = transition!.to;
    expect(currentStatus).toBe(OrderStatus.PENDING_SHIP);

    // 步骤2: 发货 (待发货 -> 待收货)
    transition = DEFAULT_TRANSITIONS.find(
      t => t.from === currentStatus && t.event === OrderStatusEvent.SHIP
    );
    expect(transition).toBeDefined();
    currentStatus = transition!.to;
    expect(currentStatus).toBe(OrderStatus.PENDING_RECEIVE);

    // 步骤3: 确认收货 (待收货 -> 已完成)
    transition = DEFAULT_TRANSITIONS.find(
      t => t.from === currentStatus && t.event === OrderStatusEvent.RECEIVE
    );
    expect(transition).toBeDefined();
    currentStatus = transition!.to;
    expect(currentStatus).toBe(OrderStatus.COMPLETED);
  });

  it('退款流程: 待发货 -> 退款中 -> 已退款', () => {
    // 步骤1: 申请退款 (待发货 -> 退款中)
    let currentStatus = OrderStatus.PENDING_SHIP;
    let transition = DEFAULT_TRANSITIONS.find(
      t => t.from === currentStatus && t.event === OrderStatusEvent.APPLY_REFUND
    );
    expect(transition).toBeDefined();
    currentStatus = transition!.to;
    expect(currentStatus).toBe(OrderStatus.REFUNDING);

    // 步骤2: 批准退款 (退款中 -> 已退款)
    transition = DEFAULT_TRANSITIONS.find(
      t => t.from === currentStatus && t.event === OrderStatusEvent.APPROVE_REFUND
    );
    expect(transition).toBeDefined();
    currentStatus = transition!.to;
    expect(currentStatus).toBe(OrderStatus.REFUNDED);
  });

  it('取消流程: 待支付 -> 已取消', () => {
    let currentStatus = OrderStatus.PENDING_PAYMENT;
    let transition = DEFAULT_TRANSITIONS.find(
      t => t.from === currentStatus && t.event === OrderStatusEvent.CANCEL
    );
    expect(transition).toBeDefined();
    currentStatus = transition!.to;
    expect(currentStatus).toBe(OrderStatus.CANCELLED);
  });

  it('超时取消流程: 待支付 -> 已取消', () => {
    let currentStatus = OrderStatus.PENDING_PAYMENT;
    let transition = DEFAULT_TRANSITIONS.find(
      t => t.from === currentStatus && t.event === OrderStatusEvent.TIMEOUT
    );
    expect(transition).toBeDefined();
    currentStatus = transition!.to;
    expect(currentStatus).toBe(OrderStatus.CANCELLED);
  });
});