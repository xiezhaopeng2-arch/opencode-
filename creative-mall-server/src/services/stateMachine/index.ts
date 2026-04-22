// 状态机相关类导出
export { OrderStateMachine } from './orderStateMachine';
export { OrderStateMachineManager } from './orderStateMachineManager';
export { OrderStateMachineService } from './orderStateMachineService';

// 枚举和接口导出
export {
  OrderStatus,
  OrderStatusEvent,
  STATUS_INFO,
  DEFAULT_TRANSITIONS
} from './orderStatusEnums';

// 类型导出
export type {
  StatusTransition,
  StatusTransitionHistory,
  StatusTransitionContext,
  StatusInfo
} from './orderStatusEnums';