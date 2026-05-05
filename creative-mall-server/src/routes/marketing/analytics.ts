import Router from 'koa-router';
import { 
  getMarketingOverview,
  getCouponAnalytics,
  getPointsAnalytics,
  getPromotionAnalytics,
  getUserProfileAnalytics,
  exportMarketingData
} from '../../controllers/marketing/marketingAnalyticsController';
import { adminAuth } from '../../middlewares/auth';

const router = new Router();

// 所有路由都需要管理员权限
router.use(adminAuth);

// 获取营销概览
router.get('/overview', getMarketingOverview);

// 获取优惠券分析
router.get('/coupons', getCouponAnalytics);

// 获取积分分析
router.get('/points', getPointsAnalytics);

// 获取活动分析
router.get('/promotions', getPromotionAnalytics);

// 获取用户画像分析
router.get('/users/profile', getUserProfileAnalytics);

// 导出营销数据
router.get('/export', exportMarketingData);

export default router;
