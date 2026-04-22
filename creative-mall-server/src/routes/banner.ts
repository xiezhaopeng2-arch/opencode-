import Router from 'koa-router';
import { bannerController } from '../controllers/bannerController';

const router = new Router({ prefix: '/api' });

// GET /api/banners - 轮播图列表
router.get('/banners', bannerController.getList);

export default router;
