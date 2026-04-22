import Router from 'koa-router';
import { orderTimeoutController } from '../controllers/orderTimeoutController';
import { auth } from '../middlewares/auth';

const router = new Router({
  prefix: '/api/admin/orders/timeout',
});

// 所有管理接口都需要管理员权限（暂时使用普通用户权限，后续可以添加管理员权限验证）
router.use(auth);

// 手动触发超时订单检查
router.post('/check', orderTimeoutController.manualCheck);

// 获取超时统计信息
router.get('/stats', orderTimeoutController.getStats);

// 获取超时日志列表
router.get('/logs', orderTimeoutController.getLogs);

// 获取单个订单的超时信息
router.get('/info/:id', orderTimeoutController.getOrderTimeoutInfo);

// 批量取消超时订单
router.post('/batch-cancel', orderTimeoutController.batchCancelTimeoutOrders);

export default router;