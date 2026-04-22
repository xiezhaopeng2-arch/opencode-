import Router from 'koa-router';
import { payController } from '../controllers/payController';
import { auth } from '../middlewares/auth';

const router = new Router({ prefix: '/api/pay' });

// 创建支付订单
router.post('/create', auth, payController.create);

// 查询支付状态
router.get('/query/:orderId', auth, payController.query);

// 微信支付回调（不需要认证）
router.post('/notify', payController.notify);

// 申请退款
router.post('/refund', auth, payController.refund);

// 获取支付状态
router.get('/status/:orderId', auth, payController.getStatus);

// 获取支付倒计时
router.get('/countdown/:orderId', auth, payController.getCountdown);

// 检查支付超时
router.get('/check-timeout/:orderId', auth, payController.checkTimeout);

// 同步支付状态
router.get('/sync/:orderId', auth, payController.syncStatus);

export default router;