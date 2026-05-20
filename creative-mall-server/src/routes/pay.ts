import Router from 'koa-router';
import { payController } from '../controllers/payController';
import { cardPayController } from '../controllers/cardPayController';
import { userAuth } from '../middlewares/auth';

const router = new Router();

// 创建支付订单
router.post('/create', userAuth, payController.create);

// ==================== 储值卡支付 ====================

// 验证储值卡支付
router.post('/card/verify', userAuth, cardPayController.verify);

// 执行储值卡支付
router.post('/card', userAuth, cardPayController.pay);

// 查询支付状态
router.get('/query/:orderId', userAuth, payController.query);

// 微信支付回调（不需要认证）
router.post('/notify', payController.notify);

// 申请退款
router.post('/refund', userAuth, payController.refund);

// 获取支付状态
router.get('/status/:orderId', userAuth, payController.getStatus);

// 获取支付倒计时
router.get('/countdown/:orderId', userAuth, payController.getCountdown);

// 检查支付超时
router.get('/check-timeout/:orderId', userAuth, payController.checkTimeout);

// 同步支付状态
router.get('/sync/:orderId', userAuth, payController.syncStatus);

export default router;