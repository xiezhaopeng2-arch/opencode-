import Router from 'koa-router';
import { 
  getUserAvailableCoupons,
  validateCoupon,
  applyCouponToOrder,
  removeCouponFromOrder,
  getUserCoupons
} from '../../controllers/marketing/userCouponController';
import { auth } from '../../middlewares/auth';

const router = new Router();

// 用户端路由（需要登录）
router.get('/user/available', auth, getUserAvailableCoupons);
router.post('/validate', auth, validateCoupon);
router.post('/orders/:orderId/coupons/:couponId', auth, applyCouponToOrder);
router.delete('/orders/:orderId/coupons/:couponId', auth, removeCouponFromOrder);

// 管理员路由
router.get('/admin/user-coupons', auth, getUserCoupons);

export default router;