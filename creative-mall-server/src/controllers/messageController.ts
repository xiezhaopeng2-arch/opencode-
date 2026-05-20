import { Context } from 'koa';
import { messageService } from '../services/messageService';
import { success, fail } from '../utils/response';
import { UserPayload } from '../middlewares/auth';

export const messageController = {
  /**
   * GET /api/user/messages
   * 获取消息列表
   */
  async getList(ctx: Context) {
    const user = ctx.state.user as UserPayload;
    const { page, pageSize, type, isRead } = ctx.query as {
      page?: string;
      pageSize?: string;
      type?: string;
      isRead?: string;
    };

    const pageNum = parseInt(page || '1', 10);
    const pageSizeNum = parseInt(pageSize || '20', 10);

    if (isNaN(pageNum) || pageNum < 1) return fail(ctx, '页码参数错误', 400);
    if (isNaN(pageSizeNum) || pageSizeNum < 1 || pageSizeNum > 100) return fail(ctx, '每页条数参数错误', 400);

    try {
      const query: { page: number; pageSize: number; type?: string; isRead?: boolean } = { page: pageNum, pageSize: pageSizeNum };
      if (type) query.type = type;
      if (isRead !== undefined && isRead !== '') query.isRead = isRead === 'true' || isRead === '1';

      const result = await messageService.getList(user.userId, query);
      success(ctx, result);
    } catch (error) {
      fail(ctx, '获取消息列表失败', 500);
    }
  },

  /**
   * GET /api/user/messages/unread-count
   * 获取未读消息数量
   */
  async getUnreadCount(ctx: Context) {
    const user = ctx.state.user as UserPayload;

    try {
      const result = await messageService.getUnreadCount(user.userId);
      success(ctx, result);
    } catch (error) {
      fail(ctx, '获取未读数量失败', 500);
    }
  },

  /**
   * GET /api/user/messages/:id
   * 获取消息详情
   */
  async getDetail(ctx: Context) {
    const user = ctx.state.user as UserPayload;
    const messageId = parseInt(ctx.params.id, 10);

    if (isNaN(messageId)) return fail(ctx, '消息ID参数错误', 400);

    try {
      const result = await messageService.getDetail(user.userId, messageId);
      success(ctx, result);
    } catch (error) {
      const message = error instanceof Error ? error.message : '获取消息详情失败';
      fail(ctx, message, 404);
    }
  },

  /**
   * PUT /api/user/messages/:id/read
   * 标记消息为已读
   */
  async markRead(ctx: Context) {
    const user = ctx.state.user as UserPayload;
    const messageId = parseInt(ctx.params.id, 10);

    if (isNaN(messageId)) return fail(ctx, '消息ID参数错误', 400);

    try {
      const result = await messageService.markRead(user.userId, messageId);
      success(ctx, result);
    } catch (error) {
      const message = error instanceof Error ? error.message : '标记已读失败';
      fail(ctx, message, 400);
    }
  },

  /**
   * PUT /api/user/messages/read-all
   * 全部标记为已读
   */
  async markAllRead(ctx: Context) {
    const user = ctx.state.user as UserPayload;

    try {
      const result = await messageService.markAllRead(user.userId);
      success(ctx, result);
    } catch (error) {
      fail(ctx, '标记全部已读失败', 500);
    }
  },

  /**
   * DELETE /api/user/messages/:id
   * 删除消息
   */
  async remove(ctx: Context) {
    const user = ctx.state.user as UserPayload;
    const messageId = parseInt(ctx.params.id, 10);

    if (isNaN(messageId)) return fail(ctx, '消息ID参数错误', 400);

    try {
      const result = await messageService.remove(user.userId, messageId);
      success(ctx, result);
    } catch (error) {
      fail(ctx, '删除消息失败', 500);
    }
  },
};
