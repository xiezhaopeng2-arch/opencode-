import Router from 'koa-router';
import { settingController } from '../controllers/settingController';
import { auth } from '../middlewares/auth';

const router = new Router();

// 所有设置路由都需要鉴权
router.use(auth);

// GET /api/settings/all - 获取所有设置
router.get('/all', settingController.getAll);

// GET /api/settings/:group - 获取指定分组设置
router.get('/:group', settingController.getByGroup);

// PUT /api/settings/:group - 批量保存指定分组设置
router.put('/:group', settingController.saveGroup);

export default router;
