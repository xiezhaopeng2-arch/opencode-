import Router from 'koa-router';
import { 
  getCouponTemplateList,
  getCouponTemplateDetail,
  createCouponTemplate,
  updateCouponTemplate,
  deleteCouponTemplate,
  batchGrantCoupons,
  getCouponStats
} from '../../controllers/marketing/couponTemplateController';
import { adminAuth } from '../../middlewares/auth';

const router = new Router();

// 所有路由都需要管理员权限
router.use(adminAuth);

// 获取优惠券模板列表
router.get('/templates', getCouponTemplateList);

// 获取优惠券模板详情
router.get('/templates/:id', getCouponTemplateDetail);

// 创建优惠券模板
router.post('/templates', createCouponTemplate);

// 更新优惠券模板
router.put('/templates/:id', updateCouponTemplate);

// 删除优惠券模板
router.delete('/templates/:id', deleteCouponTemplate);

// 批量发放优惠券
router.post('/grant', batchGrantCoupons);

// 获取优惠券使用统计
router.get('/stats', getCouponStats);

export default router;
