import Router from 'koa-router';
import { userController } from '../controllers/userController';
import { userAuth } from '../middlewares/auth';

const router = new Router();

// 所有用户路由都需要用户鉴权
router.use(userAuth);

// GET /api/user/profile - 获取用户信息
router.get('/profile', userController.getProfile);

// PUT /api/user/profile - 更新用户信息
router.put('/profile', userController.updateProfile);

// GET /api/user/addresses - 获取地址列表
router.get('/addresses', userController.getAddresses);

// POST /api/user/addresses - 新增地址
router.post('/addresses', userController.createAddress);

// PUT /api/user/addresses/:id - 更新地址
router.put('/addresses/:id', userController.updateAddress);

// DELETE /api/user/addresses/:id - 删除地址
router.delete('/addresses/:id', userController.deleteAddress);

// POST /api/user/avatar - 上传头像
router.post('/avatar', userController.uploadAvatar);

// GET /api/user/profile/completeness - 获取资料完整性
router.get('/profile/completeness', userController.getProfileCompleteness);

export default router;
