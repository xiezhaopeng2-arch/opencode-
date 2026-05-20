import Router from 'koa-router';
import { productController } from '../controllers/productController';

const router = new Router({ prefix: '/api' });

// GET /api/products/recommend - 推荐商品（放在 :id 前面避免路由冲突）
router.get('/products/recommend', productController.getRecommend);

// GET /api/products/search - 商品搜索（放在 :id 前面避免路由冲突）
router.get('/products/search', productController.searchProducts);

// GET /api/products - 商品列表
router.get('/products', productController.getList);

// GET /api/products/:id - 商品详情
router.get('/products/:id', productController.getDetail);

// GET /api/products/:id/skus - SKU列表
router.get('/products/:id/skus', productController.getSkuList);

export default router;