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
import { userAuth, adminAuth } from '../middlewares/auth';

const router = new Router();

// 获取用户可用优惠券列表
router.get(
  '/user/:userId/available',
  userAuth,
  getUserAvailableCoupons
);

// 验证优惠券是否可用
router.post(
  '/validate',
  userAuth,
  validateCoupon
);

// 应用优惠券到订单
router.post(
  '/orders/:orderId/coupons/:couponId',
  userAuth,
  applyCouponToOrder
);

// 移除已应用的优惠券
router.delete(
  '/orders/:orderId/coupons/:couponId',
  userAuth,
  removeCouponFromOrder
);

// 管理员优惠券管理接口
// 获取优惠券列表
router.get(
  '/admin/coupons',
  adminAuth,
  getCouponList
);

// 创建优惠券
router.post(
  '/admin/coupons',
  adminAuth,
  createCoupon
);

// 更新优惠券
router.put(
  '/admin/coupons/:id',
  adminAuth,
  updateCoupon
);

// 删除优惠券
router.delete(
  '/admin/coupons/:id',
  adminAuth,
  deleteCoupon
);

// 新增：新人券自动发放接口
router.post(
  '/new-user/:userId',
  adminAuth,
  issueNewUserCoupons
);

// 新增：检查领取限制接口
router.get(
  '/check-limit/:templateId/:userId',
  userAuth,
  checkAcquireLimit
);

// 新增：获取用户领取记录接口
router.get(
  '/acquire-records/:userId',
  userAuth,
  getUserAcquireRecords
);

// 新增：获取用户新人券接口
router.get(
  '/new-user-coupons/:userId',
  userAuth,
  getUserNewUserCoupons
);

// 新增：获取用户领取统计接口
router.get(
  '/acquire-stats/:userId',
  userAuth,
  getUserAcquireStats
);

export default router;