import Router from 'koa-router';
import { adminUserController } from '../controllers/adminUserController';
import { auth } from '../middlewares/auth';

const router = new Router();

// 所有路由都需要鉴权
router.use(auth);

// GET /api/admin/users - 获取用户列表
router.get('/', adminUserController.getList);

// GET /api/admin/users/:id - 获取用户详情
router.get('/:id', adminUserController.getDetail);

export default router;