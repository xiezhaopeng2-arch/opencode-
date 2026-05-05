import Router from 'koa-router';
import { productUploadController } from '../controllers/productUploadController';
import { adminAuth } from '../middlewares/auth';

const router = new Router();

// 商品图片上传路由（需要管理员权限）
router.post('/upload/product-images', adminAuth, productUploadController.uploadProductImages);

export default router;