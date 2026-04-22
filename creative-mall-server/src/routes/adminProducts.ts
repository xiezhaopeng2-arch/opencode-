import Router from 'koa-router';
import { adminProductController } from '../controllers/adminProductController';
import { auth } from '../middlewares/auth';

const router = new Router({ prefix: '/admin/products' });

// 所有路由都需要鉴权
router.use(auth);

// POST /api/admin/products - 创建商品
router.post('/', adminProductController.create);

// PUT /api/admin/products/:id - 更新商品
router.put('/:id', adminProductController.update);

// DELETE /api/admin/products/:id - 删除商品
router.delete('/:id', adminProductController.delete);

// PUT /api/admin/products/:id/status - 更新商品状态
router.put('/:id/status', adminProductController.updateStatus);

export default router;