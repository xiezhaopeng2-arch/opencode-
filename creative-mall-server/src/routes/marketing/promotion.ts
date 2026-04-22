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
import { auth } from '../../middlewares/auth';

const router = new Router();

// 管理员路由
router.get('/admin/list', auth, getPromotionList);
router.get('/admin/detail/:id', auth, getPromotionDetail);
router.post('/admin/create', auth, createPromotion);
router.put('/admin/update/:id', auth, updatePromotion);
router.delete('/admin/delete/:id', auth, deletePromotion);
router.post('/admin/:id/products', auth, addPromotionProducts);
router.delete('/admin/:id/products/:productId', auth, removePromotionProduct);
router.get('/admin/stats', auth, getPromotionStats);

// 用户端路由（不需要管理员权限）
router.get('/active', getActivePromotions);

export default router;