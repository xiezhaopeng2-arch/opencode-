import Router from 'koa-router';
import { cardController } from '../controllers/cardController';
import { userAuth } from '../middlewares/auth';

const router = new Router();

// GET /api/cards - 获取用户卡券列表
router.get('/', userAuth, cardController.getList);

// POST /api/cards/bind - 绑定卡券
router.post('/bind', userAuth, cardController.bind);

// GET /api/cards/:id - 获取卡券详情
router.get('/:id', userAuth, cardController.getDetail);

// POST /api/cards/:id/unbind - 解绑卡券
router.post('/:id/unbind', userAuth, cardController.unbind);

// GET /api/cards/:id/transactions - 获取卡券交易记录
router.get('/:id/transactions', userAuth, cardController.getTransactions);

// POST /api/cards/:id/check - 检查卡券有效性
router.post('/:id/check', userAuth, cardController.check);

export default router;
