import Router from 'koa-router';
import { pointController } from '../controllers/pointController';
import { userAuth } from '../middlewares/auth';

const router = new Router();

// 所有积分路由都需要用户鉴权
router.use(userAuth);

// GET /api/points/balance - 获取积分余额
router.get('/balance', pointController.getBalance);

// GET /api/points/records - 获取积分流水
router.get('/records', pointController.getRecords);

export default router;
