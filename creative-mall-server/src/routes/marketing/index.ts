import Router from 'koa-router';
import couponTemplateRouter from './couponTemplate';
import promotionRouter from './promotion';
import analyticsRouter from './analytics';
import userCouponRouter from './userCoupon';
import pointsRuleRouter from './pointsRule';
import distributionRouter from './distribution';
import groupBuyRouter from './groupBuy';
import flashSaleRouter from './flashSale';

const router = new Router();

// 优惠券模板管理
router.use('/coupons', couponTemplateRouter.routes());

// 用户优惠券管理
router.use('/user-coupons', userCouponRouter.routes());

// 积分规则管理
router.use('/points', pointsRuleRouter.routes());

// 促销活动管理
router.use('/promotions', promotionRouter.routes());

// 营销数据分析
router.use('/analytics', analyticsRouter.routes());

// 分销管理
router.use('/distribution', distributionRouter.routes());

// 拼团管理
router.use('/group-buy', groupBuyRouter.routes());

// 秒杀管理
router.use('/flash-sale', flashSaleRouter.routes());

export default router;
