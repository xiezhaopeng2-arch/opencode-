import Router from 'koa-router';
import { searchHistoryController } from '../controllers/searchHistoryController';

const router = new Router();

// POST /api/search-history - 保存搜索历史（仅登录用户）
router.post('/search-history', searchHistoryController.saveSearchHistory);

export default router;