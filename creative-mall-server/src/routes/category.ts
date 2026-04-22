import Router from 'koa-router';
import { categoryController } from '../controllers/categoryController';

const router = new Router({ prefix: '/api' });

// GET /api/categories - 获取分类树
router.get('/categories', categoryController.getTree);

export default router;
