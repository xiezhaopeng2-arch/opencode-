import Router from 'koa-router';
import { cardController } from '../controllers/cardController';
import { adminAuth } from '../middlewares/auth';

const router = new Router();

// GET /api/admin/cards - 获取卡券列表（管理员）
router.get('/', adminAuth, cardController.adminGetList);

// GET /api/admin/cards/stats - 获取卡券统计（放在 :id 之前避免路由冲突）
router.get('/stats', adminAuth, cardController.adminGetStats);

// GET /api/admin/cards/:id - 获取卡券详情（管理员）
router.get('/:id', adminAuth, cardController.adminGetDetail);

// PUT /api/admin/cards/:id/status - 更新卡券状态
router.put('/:id/status', adminAuth, cardController.adminUpdateStatus);

export default router;
