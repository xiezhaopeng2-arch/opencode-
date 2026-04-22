import Router from 'koa-router';
import { authController } from '../controllers/authController';

const router = new Router();

// POST /api/auth/wx-login - 微信登录
router.post('/wx-login', authController.wxLogin);

export default router;
