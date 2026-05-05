import Router from 'koa-router';
import { adminPointController } from '../controllers/adminPointController';
import { adminAuth } from '../middlewares/auth';

const router = new Router();

// 所有路由都需要管理员鉴权
router.use(adminAuth);

// GET /api/admin/points/records - 获取积分流水
router.get('/records', adminPointController.getRecords);

// GET /api/admin/points/:userId/balance - 获取用户积分余额
router.get('/:userId/balance', adminPointController.getBalance);

// POST /api/admin/points/grant - 手动发放积分
router.post('/grant', adminPointController.grant);

// GET /api/admin/points/stats - 获取积分统计
router.get('/stats', adminPointController.getStats);

export default router;