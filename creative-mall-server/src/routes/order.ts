import Router from 'koa-router';
import { orderController } from '../controllers/orderController';
import { userAuth } from '../middlewares/auth';

const router = new Router();

router.post('/', userAuth, orderController.create);
router.get('/', userAuth, orderController.getList);
router.get('/:id', userAuth, orderController.getDetail);
router.post('/:id/cancel', userAuth, orderController.cancel);
router.post('/:id/pay', userAuth, orderController.pay);
router.post('/:id/confirm', userAuth, orderController.confirm);
router.post('/:id/refund', userAuth, orderController.applyRefund);

export default router;
