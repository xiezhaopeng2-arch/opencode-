import Router from 'koa-router';
import { adminController } from '../controllers/adminController';
import { adminAuth } from '../middlewares/auth';

const router = new Router();

router.post('/login', adminController.login);

router.use(adminAuth);

router.get('/profile', adminController.getProfile);

export default router;