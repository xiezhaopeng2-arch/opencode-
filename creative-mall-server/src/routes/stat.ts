import Router from 'koa-router';
import { statController } from '../controllers/statController';
import { retailEngine } from '../services/retail-engine.service';
import { success, fail } from '../utils/response';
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

// GET /api/stats/customers - 客户价值分析
router.get('/customers', async (ctx) => {
  try {
    const { startDate, endDate } = ctx.query;
    const start = startDate ? new Date(String(startDate)) : new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(String(endDate)) : new Date();
    const data = await retailEngine.getCustomerAnalytics(start, end);
    return success(ctx, data);
  } catch (err: any) {
    console.error('[Stats] Customer analytics failed:', err.message);
    return fail(ctx, '客户分析计算失败', 500);
  }
});

export default router;