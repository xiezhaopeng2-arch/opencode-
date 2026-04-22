import Router from 'koa-router';
import { adminOrderController } from '../controllers/adminOrderController';
import { auth } from '../middlewares/auth';

const router = new Router();

// 所有路由都需要鉴权
router.use(auth);

// POST /api/admin/orders/:id/ship - 发货订单
router.post('/:id/ship', adminOrderController.ship);

// POST /api/admin/orders/:id/cancel - 取消订单（管理员）
router.post('/:id/cancel', adminOrderController.cancel);

// GET /api/admin/orders - 获取所有订单列表
router.get('/', adminOrderController.getList);

// GET /api/admin/orders/:id - 获取订单详情
router.get('/:id', adminOrderController.getDetail);

export default router;