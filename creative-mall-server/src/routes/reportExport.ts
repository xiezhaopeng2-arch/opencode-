import Router from 'koa-router';
import { reportExportController } from '../controllers/reportExportController';
import { adminAuth } from '../middlewares/auth';

const router = new Router();

router.use(adminAuth);

// POST /api/export/report - 导出报表
router.post('/', reportExportController.exportReport);

export default router;