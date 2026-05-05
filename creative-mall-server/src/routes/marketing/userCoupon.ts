import Router from 'koa-router';
import { 
  getUserAvailableCoupons,
  validateCoupon,
  applyCouponToOrder,
  removeCouponFromOrder,
  getUserCoupons
} from '../../controllers/marketing/userCouponController';
import { userAuth, adminAuth } from '../../middlewares/auth';

const router = new Router();

// 用户端路由（需要登录）
router.get('/user/available', userAuth, getUserAvailableCoupons);
router.post('/validate', userAuth, validateCoupon);
router.post('/orders/:orderId/coupons/:couponId', userAuth, applyCouponToOrder);
router.delete('/orders/:orderId/coupons/:couponId', userAuth, removeCouponFromOrder);

// 管理员路由
router.get('/admin/user-coupons', adminAuth, getUserCoupons);

export default router;
