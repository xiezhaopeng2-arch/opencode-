import Router from 'koa-router';
import { orderController } from '../controllers/orderController';
import { auth } from '../middlewares/auth';

const router = new Router({ prefix: '/api/orders' });

router.post('/', auth, orderController.create);
router.get('/', auth, orderController.getList);
router.get('/:id', auth, orderController.getDetail);
router.post('/:id/cancel', auth, orderController.cancel);
router.post('/:id/pay', auth, orderController.pay);
router.post('/:id/confirm', auth, orderController.confirm);
router.post('/:id/refund', auth, orderController.applyRefund);

export default router;
