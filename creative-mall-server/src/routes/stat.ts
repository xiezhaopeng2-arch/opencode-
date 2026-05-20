import Router from 'koa-router';
import { statController } from '../controllers/statController';
import { adminAuth } from '../middlewares/auth';

const router = new Router();

// 所有统计路由都需要管理员鉴权
router.use(adminAuth);

// GET /api/stats/dashboard - 获取Dashboard概览数据
router.get('/dashboard', statController.getDashboardOverview);

// GET /api/stats/sales - 获取销售统计数据
router.get('/sales', statController.getSalesStats);

// GET /api/stats/sales/detail - 获取销售详情
router.get('/sales/detail', statController.getSalesDetail);

// GET /api/stats/users - 获取用户统计数据
router.get('/users', statController.getUserStats);

// GET /api/stats/products - 获取商品统计数据
router.get('/products', statController.getProductStats);

// POST /api/stats/calculate - 手动触发统计计算
router.post('/calculate', statController.triggerCalculation);

export default router;