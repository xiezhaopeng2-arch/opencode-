import Router from 'koa-router';
import { collectionController } from '../controllers/collectionController';
import { userAuth } from '../middlewares/auth';

const router = new Router();

// 所有收藏路由都需要用户鉴权
router.use(userAuth);

// GET /api/collection/list - 获取收藏列表
router.get('/list', collectionController.getList);

// POST /api/collection/add - 添加收藏
router.post('/add', collectionController.add);

// DELETE /api/collection/remove/:productId - 取消收藏
router.delete('/remove/:productId', collectionController.remove);

// POST /api/collection/remove-batch - 批量取消收藏
router.post('/remove-batch', collectionController.removeBatch);

// GET /api/collection/check/:productId - 检查是否已收藏
router.get('/check/:productId', collectionController.check);

export default router;
