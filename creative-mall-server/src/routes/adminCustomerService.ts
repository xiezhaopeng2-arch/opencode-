import Router from 'koa-router';
import { adminCustomerServiceController } from '../controllers/adminCustomerServiceController';
import { adminAuth } from '../middlewares/auth';

const router = new Router();

// 所有路由都需要管理员鉴权
router.use(adminAuth);

// GET /api/admin/customer-service/messages - 获取消息列表
router.get('/customer-service/messages', adminCustomerServiceController.getMessageList);

// POST /api/admin/customer-service/messages/:id/reply - 回复消息
router.post('/customer-service/messages/:id/reply', adminCustomerServiceController.replyMessage);

// PUT /api/admin/customer-service/messages/:id/status - 更新消息状态
router.put('/customer-service/messages/:id/status', adminCustomerServiceController.updateStatus);

// GET /api/admin/customer-service/statistics - 获取统计数据
router.get('/customer-service/statistics', adminCustomerServiceController.getStatistics);

export default router;
