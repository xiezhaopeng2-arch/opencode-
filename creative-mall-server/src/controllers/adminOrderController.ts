import { Context } from 'koa';
import { success, fail } from '../utils/response';
import { orderService } from '../services/orderService';

const ADMIN_ROLE_ID = 1; // 管理员角色ID

export const adminOrderController = {
  /**
   * POST /api/admin/orders/:id/ship
   * 发货订单
   */
  async ship(ctx: Context) {
    const orderId = parseInt(ctx.params.id);
    if (isNaN(orderId)) {
      return fail(ctx, '无效的订单ID', 400);
    }

    const { expressNo } = ctx.request.body as { expressNo: string };
    if (!expressNo) {
      return fail(ctx, '快递单号不能为空', 400);
    }

    try {
      const adminId = ctx.state.admin?.adminId || ADMIN_ROLE_ID;
      await orderService.adminShipOrder(orderId, adminId, expressNo);
      success(ctx, null, '发货成功');
    } catch (error: unknown) {
      fail(ctx, error instanceof Error ? error.message : '发货失败', 500);
    }
  },

  /**
   * POST /api/admin/orders/:id/cancel
   * 取消订单（管理员操作）
   */
  async cancel(ctx: Context) {
    const orderId = parseInt(ctx.params.id);
    if (isNaN(orderId)) {
      return fail(ctx, '无效的订单ID', 400);
    }

    const { reason } = ctx.request.body as { reason?: string };

    try {
      const adminId = ctx.state.admin?.adminId || ADMIN_ROLE_ID;
      await orderService.adminCancelOrder(orderId, adminId, reason);
      success(ctx, null, '订单已取消');
    } catch (error: unknown) {
      fail(ctx, error instanceof Error ? error.message : '取消订单失败', 500);
    }
  },

  /**
   * POST /api/admin/orders/:id/refund
   * 审核退款
   */
  async reviewRefund(ctx: Context) {
    const orderId = parseInt(ctx.params.id);
    if (isNaN(orderId)) {
      return fail(ctx, '无效的订单ID', 400);
    }

    const { approved, reason } = ctx.request.body as { approved: boolean; reason?: string };

    try {
      const adminId = ctx.state.admin?.adminId || ADMIN_ROLE_ID;
      await orderService.adminApproveRefund(orderId, adminId, approved, reason);
      success(ctx, null, approved ? '已批准退款' : '已拒绝退款');
    } catch (error: unknown) {
      fail(ctx, error instanceof Error ? error.message : '处理退款失败', 500);
    }
  },

  /**
   * GET /api/admin/orders
   * 获取所有订单列表（管理员）
   */
  async getList(ctx: Context) {
    try {
      const { status, page = '1', pageSize = '20', orderNo } = ctx.query as any;
      const data = await orderService.getAllOrders({
        orderNo: orderNo || undefined,
        status: status ? parseInt(status) : undefined,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      });
      success(ctx, data);
    } catch (error: unknown) {
      fail(ctx, error instanceof Error ? error.message : '获取订单列表失败', 500);
    }
  },

  /**
   * GET /api/admin/orders/:id
   * 获取订单详情（管理员）
   */
  async getDetail(ctx: Context) {
    const orderId = parseInt(ctx.params.id);
    if (isNaN(orderId)) {
      return fail(ctx, '无效的订单ID', 400);
    }

    try {
      const data = await orderService.getOrderDetailByAdmin(orderId);
      if (!data) {
        return fail(ctx, '订单不存在', 404);
      }
      success(ctx, data);
    } catch (error: unknown) {
      fail(ctx, error instanceof Error ? error.message : '获取订单详情失败', 500);
    }
  },
};
