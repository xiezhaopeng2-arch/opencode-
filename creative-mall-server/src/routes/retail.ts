import Router from 'koa-router';
import {
  getRetailDiagnosis,
  getRetailMatrix,
  getABCMatrix,
  getTrafficPattern,
  getRefundAlerts,
} from '../controllers/retail-ai.controller';
import { adminAuth } from '../middlewares/auth';

const router = new Router({ prefix: '/api/retail' });

// 所有零售分析路由均需管理员鉴权
router.use(adminAuth);

// POST /api/retail/diagnosis — AI商业诊断（核心端点）
router.post('/diagnosis', getRetailDiagnosis);

// GET /api/retail/matrix — 压缩分析矩阵
router.get('/matrix', getRetailMatrix);

// GET /api/retail/abc — ABC品类盈利矩阵
router.get('/abc', getABCMatrix);

// GET /api/retail/traffic — 时段流量模式
router.get('/traffic', getTrafficPattern);

// GET /api/retail/refunds — 退款预警列表
router.get('/refunds', getRefundAlerts);

export default router;
