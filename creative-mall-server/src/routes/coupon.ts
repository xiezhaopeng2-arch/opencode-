import Router from 'koa-router';
import { 
  getUserAvailableCoupons, 
  validateCoupon, 
  applyCouponToOrder, 
  removeCouponFromOrder,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  getCouponList,
  issueNewUserCoupons,
  checkAcquireLimit,
  getUserAcquireRecords,
  getUserNewUserCoupons,
  getUserAcquireStats
} from '../controllers/couponController';
import { auth } from '../middlewares/auth';

const router = new Router();

// 获取用户可用优惠券列表
router.get(
  '/user/:userId/available',
  auth,
  getUserAvailableCoupons
);

// 验证优惠券是否可用
router.post(
  '/validate',
  auth,
  validateCoupon
);

// 应用优惠券到订单
router.post(
  '/orders/:orderId/coupons/:couponId',
  auth,
  applyCouponToOrder
);

// 移除已应用的优惠券
router.delete(
  '/orders/:orderId/coupons/:couponId',
  auth,
  removeCouponFromOrder
);

// 管理员优惠券管理接口
// 获取优惠券列表
router.get(
  '/admin/coupons',
  auth,
  getCouponList
);

// 创建优惠券
router.post(
  '/admin/coupons',
  auth,
  createCoupon
);

// 更新优惠券
router.put(
  '/admin/coupons/:id',
  auth,
  updateCoupon
);

// 删除优惠券
router.delete(
  '/admin/coupons/:id',
  auth,
  deleteCoupon
);

// 新增：新人券自动发放接口
router.post(
  '/new-user/:userId',
  auth,
  issueNewUserCoupons
);

// 新增：检查领取限制接口
router.get(
  '/check-limit/:templateId/:userId',
  auth,
  checkAcquireLimit
);

// 新增：获取用户领取记录接口
router.get(
  '/acquire-records/:userId',
  auth,
  getUserAcquireRecords
);

// 新增：获取用户新人券接口
router.get(
  '/new-user-coupons/:userId',
  auth,
  getUserNewUserCoupons
);

// 新增：获取用户领取统计接口
router.get(
  '/acquire-stats/:userId',
  auth,
  getUserAcquireStats
);

export default router;