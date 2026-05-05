import Router from 'koa-router';
import { 
  getPointsRuleList,
  getPointsRuleDetail,
  createPointsRule,
  updatePointsRule,
  deletePointsRule,
  getUserPointsInfo,
  getUserPointsRecords,
  grantPoints,
  getPointsStats
} from '../../controllers/marketing/pointsRuleController';
import { adminAuth } from '../../middlewares/auth';

const router = new Router();

// 所有路由都需要管理员权限
router.use(adminAuth);

// 积分规则管理
router.get('/rules', getPointsRuleList);
router.get('/rules/:id', getPointsRuleDetail);
router.post('/rules', createPointsRule);
router.put('/rules/:id', updatePointsRule);
router.delete('/rules/:id', deletePointsRule);

// 用户积分管理
router.get('/users/:userId', getUserPointsInfo);
router.get('/users/:userId/records', getUserPointsRecords);
router.post('/grant', grantPoints);

// 积分统计
router.get('/stats', getPointsStats);

export default router;
