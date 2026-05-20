import Router from 'koa-router';
import { customerServiceController } from '../controllers/customerServiceController';
import { userAuth } from '../middlewares/auth';

const router = new Router();

// 用户端 - 需要登录
router.post('/customer-service/messages', userAuth, customerServiceController.sendMessage);
router.get('/customer-service/messages', userAuth, customerServiceController.getUserMessages);
router.post('/customer-service/upload', userAuth, customerServiceController.uploadImage);

export default router;
