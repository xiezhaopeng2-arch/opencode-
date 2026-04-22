import Router from 'koa-router';
import { adminController } from '../controllers/adminController';
import { auth } from '../middlewares/auth';

const router = new Router();

// POST /api/admin/login - 管理员登录（不需要鉴权）
router.post('/login', adminController.login);

// 以下路由需要鉴权
router.use(auth);

// GET /api/admin/profile - 获取管理员信息
router.get('/profile', adminController.getProfile);

export default router;
