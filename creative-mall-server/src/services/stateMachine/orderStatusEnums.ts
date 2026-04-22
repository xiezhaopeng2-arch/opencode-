// 订单状态枚举
export enum OrderStatus {
  PENDING_PAYMENT = 1,  // 待支付
  PENDING_SHIP = 2,     // 待发货
  PENDING_RECEIVE = 3,  // 待收货
  COMPLETED = 4,        // 已完成
  CANCELLED = 5,        // 已取消
  REFUNDING = 6,        // 退款中
  REFUNDED = 7          // 已退款
}

// 订单状态事件枚举
export enum OrderStatusEvent {
  PAY = 'pay',           // 支付
  SHIP = 'ship',         // 发货
  RECEIVE = 'receive',   // 收货
  CANCEL = 'cancel',     // 取消
  APPLY_REFUND = 'apply_refund', // 申请退款
  APPROVE_REFUND = 'approve_refund', // 批准退款
  REJECT_REFUND = 'reject_refund',   // 拒绝退款
  TIMEOUT = 'timeout'    // 超时
}

// 状态转换规则接口
export interface StatusTransition {
  from: OrderStatus;
  to: OrderStatus;
  event: OrderStatusEvent;
  condition?: () => boolean | Promise<boolean>;
  action?: () => Promise<void>;
  description?: string;
}

// 状态转换历史接口
export interface StatusTransitionHistory {
  id: number;
  orderId: number;
  fromStatus: OrderStatus;
  toStatus: OrderStatus;
  event: OrderStatusEvent;
  operatorId?: number;
  operatorType: 'user' | 'admin' | 'system';
  reason?: string;
  metadata?: Record<string, any>;
  createdAt: Date;
}

// 状态转换上下文接口
export interface StatusTransitionContext {
  orderId: number;
  userId?: number;
  operatorType: 'user' | 'admin' | 'system';
  reason?: string;
  metadata?: Record<string, any>;
}

// 状态信息接口
export interface StatusInfo {
  status: OrderStatus;
  name: string;
  description: string;
  color: string;
  icon: string;
}

// 状态信息映射
export const STATUS_INFO: Record<OrderStatus, StatusInfo> = {
  [OrderStatus.PENDING_PAYMENT]: {
    status: OrderStatus.PENDING_PAYMENT,
    name: '待支付',
    description: '订单已创建，等待用户支付',
    color: '#E6A23C',
    icon: 'clock'
  },
  [OrderStatus.PENDING_SHIP]: {
    status: OrderStatus.PENDING_SHIP,
    name: '待发货',
    description: '支付成功，等待商家发货',
    color: '#409EFF',
    icon: 'box'
  },
  [OrderStatus.PENDING_RECEIVE]: {
    status: OrderStatus.PENDING_RECEIVE,
    name: '待收货',
    description: '已发货，等待用户确认收货',
    color: '#67C23A',
    icon: 'truck'
  },
  [OrderStatus.COMPLETED]: {
    status: OrderStatus.COMPLETED,
    name: '已完成',
    description: '用户已确认收货，订单完成',
    color: '#67C23A',
    icon: 'check'
  },
  [OrderStatus.CANCELLED]: {
    status: OrderStatus.CANCELLED,
    name: '已取消',
    description: '订单已取消',
    color: '#909399',
    icon: 'close'
  },
  [OrderStatus.REFUNDING]: {
    status: OrderStatus.REFUNDING,
    name: '退款中',
    description: '退款申请已提交，等待处理',
    color: '#E6A23C',
    icon: 'refresh'
  },
  [OrderStatus.REFUNDED]: {
    status: OrderStatus.REFUNDED,
    name: '已退款',
    description: '退款已完成',
    color: '#909399',
    icon: 'money'
  }
};

// 默认状态转换规则
export const DEFAULT_TRANSITIONS: StatusTransition[] = [
  // 待支付 -> 待发货（支付成功）
  {
    from: OrderStatus.PENDING_PAYMENT,
    to: OrderStatus.PENDING_SHIP,
    event: OrderStatusEvent.PAY,
    description: '支付成功'
  },
  
  // 待发货 -> 待收货（发货）
  {
    from: OrderStatus.PENDING_SHIP,
    to: OrderStatus.PENDING_RECEIVE,
    event: OrderStatusEvent.SHIP,
    description: '商家发货'
  },
  
  // 待收货 -> 已完成（确认收货）
  {
    from: OrderStatus.PENDING_RECEIVE,
    to: OrderStatus.COMPLETED,
    event: OrderStatusEvent.RECEIVE,
    description: '用户确认收货'
  },
  
  // 待支付 -> 已取消（取消）
  {
    from: OrderStatus.PENDING_PAYMENT,
    to: OrderStatus.CANCELLED,
    event: OrderStatusEvent.CANCEL,
    description: '用户取消订单'
  },
  
  // 待支付 -> 已取消（超时）
  {
    from: OrderStatus.PENDING_PAYMENT,
    to: OrderStatus.CANCELLED,
    event: OrderStatusEvent.TIMEOUT,
    description: '订单超时自动取消'
  },
  
  // 待发货 -> 退款中（申请退款）
  {
    from: OrderStatus.PENDING_SHIP,
    to: OrderStatus.REFUNDING,
    event: OrderStatusEvent.APPLY_REFUND,
    description: '用户申请退款'
  },
  
  // 待收货 -> 退款中（申请退款）
  {
    from: OrderStatus.PENDING_RECEIVE,
    to: OrderStatus.REFUNDING,
    event: OrderStatusEvent.APPLY_REFUND,
    description: '用户申请退款'
  },
  
  // 退款中 -> 已退款（批准退款）
  {
    from: OrderStatus.REFUNDING,
    to: OrderStatus.REFUNDED,
    event: OrderStatusEvent.APPROVE_REFUND,
    description: '商家批准退款'
  },
  
  // 退款中 -> 待发货（拒绝退款）
  {
    from: OrderStatus.REFUNDING,
    to: OrderStatus.PENDING_SHIP,
    event: OrderStatusEvent.REJECT_REFUND,
    description: '商家拒绝退款'
  }
];