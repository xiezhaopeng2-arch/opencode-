import Router from 'koa-router';
import { cartController } from '../controllers/cartController';
import { auth } from '../middlewares/auth';

const router = new Router({ prefix: '/api/cart' });

router.get('/', auth, cartController.getCart);
router.post('/items', auth, cartController.addItem);
router.put('/items/:id', auth, cartController.updateQuantity);
router.delete('/items/:id', auth, cartController.remove);
router.put('/items/:id/select', auth, cartController.toggleSelect);
router.put('/select-all', auth, cartController.selectAll);
router.delete('/clear-selected', auth, cartController.clearSelected);

export default router;
