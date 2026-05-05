import Router from 'koa-router';
import { adminUserController } from '../controllers/adminUserController';
import { adminAuth } from '../middlewares/auth';

const router = new Router();

// 所有路由都需要管理员鉴权
router.use(adminAuth);

// GET /api/admin/users - 获取用户列表
router.get('/', adminUserController.getList);

// GET /api/admin/users/:id - 获取用户详情
router.get('/:id', adminUserController.getDetail);

export default router;