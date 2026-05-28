import Router from 'koa-router';
import { submitFeedback, listFeedback, chatWithAI, getChatMessages } from '../controllers/feedbackController';

const router = new Router();

router.post('/api/retail/feedback', submitFeedback);
router.get('/api/retail/feedback', listFeedback);
router.post('/api/retail/chat', chatWithAI);
router.get('/api/retail/chat', getChatMessages);

export default router;