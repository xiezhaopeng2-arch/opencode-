import { Context } from 'koa';
import { customerService } from '../services/customerService';
import { success, fail } from '../utils/response';

export const adminCustomerServiceController = {
  /**
   * GET /api/admin/customer-service/messages
   * 获取客服消息列表（管理员）
   */
  async getMessageList(ctx: Context) {
    try {
      const { keyword = '', userId, status, page = '1', pageSize = '20' } = ctx.query as any;
      const data = await customerService.getMessageList({
        keyword,
        userId: userId ? parseInt(userId) : undefined,
        status,
        page: parseInt(page),
        pageSize: parseInt(pageSize),
      });
      success(ctx, data);
    } catch (error) {
      const message = error instanceof Error ? error.message : '获取消息列表失败';
      fail(ctx, message, 500);
    }
  },

  /**
   * POST /api/admin/customer-service/messages/:id/reply
   * 回复客服消息（管理员）
   */
  async replyMessage(ctx: Context) {
    const messageId = parseInt(ctx.params.id);
    if (isNaN(messageId)) {
      return fail(ctx, '无效的消息ID', 400);
    }

    const { content } = ctx.request.body as { content: string };
    if (!content || !content.trim()) {
      return fail(ctx, '回复内容不能为空', 400);
    }

    try {
      const adminId = ctx.state.admin?.adminId;
      if (!adminId) {
        return fail(ctx, '管理员未登录', 401);
      }

      const result = await customerService.replyMessage(messageId, content, adminId);
      success(ctx, result, '回复成功');
    } catch (error) {
      const message = error instanceof Error ? error.message : '回复消息失败';
      fail(ctx, message, 500);
    }
  },

  /**
   * PUT /api/admin/customer-service/messages/:id/status
   * 更新消息状态（管理员）
   */
  async updateStatus(ctx: Context) {
    const messageId = parseInt(ctx.params.id);
    if (isNaN(messageId)) {
      return fail(ctx, '无效的消息ID', 400);
    }

    const { status } = ctx.request.body as { status: string };
    if (!status) {
      return fail(ctx, '状态不能为空', 400);
    }

    try {
      const result = await customerService.updateMessageStatus(messageId, status);
      success(ctx, result, '状态更新成功');
    } catch (error) {
      const message = error instanceof Error ? error.message : '更新状态失败';
      fail(ctx, message, 500);
    }
  },

  /**
   * GET /api/admin/customer-service/statistics
   * 获取客服消息统计
   */
  async getStatistics(ctx: Context) {
    try {
      const data = await customerService.getStatistics();
      success(ctx, data);
    } catch (error) {
      const message = error instanceof Error ? error.message : '获取统计数据失败';
      fail(ctx, message, 500);
    }
  },
};
