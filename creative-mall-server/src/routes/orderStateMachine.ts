import Router from 'koa-router';
import { orderStateMachineController } from '../controllers/orderStateMachineController';
import { userAuth, auth, adminAuth } from '../middlewares/auth';

const router = new Router();

// 用户状态转换接口
router.post('/:id/transition', userAuth, orderStateMachineController.transition);

// 获取订单状态历史
router.get('/:id/status-history', userAuth, orderStateMachineController.getStatusHistory);

// 获取订单可用转换
router.get('/:id/available-transitions', userAuth, orderStateMachineController.getAvailableTransitions);

// 验证状态转换
router.get('/:id/validate-transition', auth, orderStateMachineController.validateTransition);

// 获取状态流转图（不需要认证）
router.get('/state-transition-graph', orderStateMachineController.getStateTransitionGraph);

// 管理员状态转换接口（需要管理员权限）
router.post('/:id/admin-transition', adminAuth, orderStateMachineController.adminTransition);

export default router;