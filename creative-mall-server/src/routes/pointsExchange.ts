import Router from 'koa-router';
import { 
  getExchangeableCoupons, 
  exchangeCoupon, 
  getExchangeRecords 
} from '../controllers/pointExchangeController.koa';
import { userAuth } from '../middlewares/auth';

const router = new Router();

// 所有积分兑换路由都需要用户鉴权
router.use(userAuth);

// 获取可兑换的优惠券列表
router.get('/exchangeable-coupons', getExchangeableCoupons);

// 积分兑换优惠券
router.post('/exchange-coupon', exchangeCoupon);

// 获取用户积分兑换记录
router.get('/exchange-records', getExchangeRecords);

export default router;