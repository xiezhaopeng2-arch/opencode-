import Router from 'koa-router';
import { cartController } from '../controllers/cartController';
import { userAuth } from '../middlewares/auth';

const router = new Router();

router.get('/', userAuth, cartController.getCart);
router.post('/items', userAuth, cartController.addItem);
router.put('/items/:id', userAuth, cartController.updateQuantity);
router.delete('/items/:id', userAuth, cartController.remove);
router.put('/items/:id/select', userAuth, cartController.toggleSelect);
router.put('/select-all', userAuth, cartController.selectAll);
router.delete('/clear-selected', userAuth, cartController.clearSelected);

export default router;
