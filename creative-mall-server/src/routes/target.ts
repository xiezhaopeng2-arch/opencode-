import Router from 'koa-router';
import { targetController } from '../controllers/targetController';
import { adminAuth } from '../middlewares/auth';

const router = new Router();

router.use(adminAuth);

// GET /api/stats/targets - 获取目标配置列表
router.get('/', targetController.getTargets);

// GET /api/stats/targets/current - 获取当月目标
router.get('/current', targetController.getTargetByYearMonth);

// POST /api/stats/targets - 创建/更新目标配置
router.post('/', targetController.createOrUpdateTarget);

// DELETE /api/stats/targets/:id - 删除目标配置
router.delete('/:id', targetController.deleteTarget);

export default router;