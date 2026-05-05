import Router from 'koa-router';
import { 
  getPromotionList,
  getPromotionDetail,
  createPromotion,
  updatePromotion,
  deletePromotion,
  addPromotionProducts,
  removePromotionProduct,
  getActivePromotions,
  getPromotionStats
} from '../../controllers/marketing/promotionController';
import { adminAuth } from '../../middlewares/auth';

const router = new Router();

// 管理员路由
router.get('/admin/list', adminAuth, getPromotionList);
router.get('/admin/detail/:id', adminAuth, getPromotionDetail);
router.post('/admin/create', adminAuth, createPromotion);
router.put('/admin/update/:id', adminAuth, updatePromotion);
router.delete('/admin/delete/:id', adminAuth, deletePromotion);
router.post('/admin/:id/products', adminAuth, addPromotionProducts);
router.delete('/admin/:id/products/:productId', adminAuth, removePromotionProduct);
router.get('/admin/stats', adminAuth, getPromotionStats);

// 用户端路由（不需要管理员权限�?router.get('/active', getActivePromotions);

export default router;
