import Router from 'koa-router';
import { messageController } from '../controllers/messageController';
import { userAuth } from '../middlewares/auth';

const router = new Router();

// 所有消息路由都需要用户鉴权
router.use(userAuth);

// GET /api/user/messages - 获取消息列表
router.get('/messages', messageController.getList);

// GET /api/user/messages/unread-count - 获取未读数量
router.get('/messages/unread-count', messageController.getUnreadCount);

// GET /api/user/messages/:id - 获取消息详情
router.get('/messages/:id', messageController.getDetail);

// PUT /api/user/messages/:id/read - 标记已读
router.put('/messages/:id/read', messageController.markRead);

// PUT /api/user/messages/read-all - 全部已读
router.put('/messages/read-all', messageController.markAllRead);

// DELETE /api/user/messages/:id - 删除消息
router.delete('/messages/:id', messageController.remove);

export default router;
