import Router from 'koa-router';
import { footprintController } from '../controllers/footprintController';
import { userAuth } from '../middlewares/auth';

const router = new Router();

// 所有足迹路由都需要用户鉴权
router.use(userAuth);

// GET /api/footprint/list - 获取浏览历史
router.get('/list', footprintController.getList);

// DELETE /api/footprint/clear - 清除浏览历史
router.delete('/clear', footprintController.clear);

// POST /api/footprint/record - 记录浏览
router.post('/record', footprintController.record);

export default router;
