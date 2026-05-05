import Router from 'koa-router';
import { adminReviewController } from '../controllers/adminReviewController';
import { adminAuth } from '../middlewares/auth';

const router = new Router();

// 所有路由都需要管理员鉴权
router.use(adminAuth);

// GET /api/admin/reviews - 获取评论列表
router.get('/', adminReviewController.getList);

// GET /api/admin/reviews/:id - 获取评论详情
router.get('/:id', adminReviewController.getDetail);

// PUT /api/admin/reviews/:id/status - 更新评论状态
router.put('/:id/status', adminReviewController.updateStatus);

// DELETE /api/admin/reviews/:id - 删除评论
router.delete('/:id', adminReviewController.delete);

// POST /api/admin/reviews/batch-delete - 批量删除评论
router.post('/batch-delete', adminReviewController.batchDelete);

export default router;