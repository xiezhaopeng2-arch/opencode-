import Router from 'koa-router';
import { reviewController } from '../controllers/reviewController';
import { auth } from '../middlewares/auth';

const router = new Router();

// 需要登录的路由
router.post('/reviews', auth, reviewController.createReview);
router.delete('/reviews/:id', auth, reviewController.deleteReview);

// 图片上传路由（需要登录）
router.post('/upload/review-images', auth, reviewController.uploadReviewImages);

// 不需要登录的路由
router.get('/products/:productId/reviews', reviewController.getProductReviews);
router.get('/users/:userId/reviews', reviewController.getUserReviews);
router.get('/reviews/:id', reviewController.getReviewDetail);

// 管理员路由
router.put('/reviews/:id/status', auth, reviewController.updateReviewStatus);

export default router;