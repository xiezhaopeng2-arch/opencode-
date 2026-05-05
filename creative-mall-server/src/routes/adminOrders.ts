import Router from 'koa-router';
import { adminOrderController } from '../controllers/adminOrderController';
import { adminAuth } from '../middlewares/auth';

const router = new Router();

// 所有路由都需要管理员鉴权
router.use(adminAuth);

// POST /api/admin/orders/:id/ship - 发货订单
router.post('/:id/ship', adminOrderController.ship);

// POST /api/admin/orders/:id/cancel - 取消订单（管理员）
router.post('/:id/cancel', adminOrderController.cancel);

// POST /api/admin/orders/:id/refund - 审核退款
router.post('/:id/refund', adminOrderController.reviewRefund);

// GET /api/admin/orders - 获取所有订单列表
router.get('/', adminOrderController.getList);

// GET /api/admin/orders/:id - 获取订单详情
router.get('/:id', adminOrderController.getDetail);

export default router;