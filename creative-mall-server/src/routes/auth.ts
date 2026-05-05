import Router from 'koa-router';
import { authController } from '../controllers/authController';

const router = new Router();

// POST /api/auth/wx-login - 微信登录
router.post('/wx-login', authController.wxLogin);

// POST /api/auth/email-login - 邮箱密码登录
router.post('/email-login', authController.emailLogin);

// POST /api/auth/email-register - 邮箱密码注册
router.post('/email-register', authController.emailRegister);

// POST /api/auth/reset-password - 重置密码
router.post('/reset-password', authController.resetPassword);

export default router;
