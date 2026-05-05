import Router from 'koa-router';
import couponTemplateRouter from './couponTemplate';
import promotionRouter from './promotion';
import analyticsRouter from './analytics';
import userCouponRouter from './userCoupon';
import pointsRuleRouter from './pointsRule';

const router = new Router();

// 优惠券模板管�?router.use('/coupons', couponTemplateRouter.routes());

// 用户优惠券管�?router.use('/user-coupons', userCouponRouter.routes());

// 积分规则管理
router.use('/points', pointsRuleRouter.routes());

// 促销活动管理
router.use('/promotions', promotionRouter.routes());

// 营销数据分析
router.use('/analytics', analyticsRouter.routes());

export default router;
