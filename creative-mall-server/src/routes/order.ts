import Router from 'koa-router';
import { orderController } from '../controllers/orderController';
import { userAuth, adminAuth } from '../middlewares/auth';
import { orderService } from '../services/orderService';
import { success, fail } from '../utils/response';
import { Context } from 'koa';

const router = new Router();

router.post('/', userAuth, orderController.create);
router.get('/', userAuth, orderController.getList);
router.get('/:id', userAuth, orderController.getDetail);
router.post('/:id/cancel', userAuth, orderController.cancel);
router.post('/:id/pay', userAuth, orderController.pay);
router.post('/:id/confirm', userAuth, orderController.confirm);
router.post('/:id/refund', userAuth, orderController.applyRefund);

// ==================== 用户端退款查询路由 ====================

/**
 * GET /api/orders/:id/refund/status
 * 查询退款状态
 */
router.get('/:id/refund/status', userAuth, orderController.getRefundStatus);

/**
 * GET /api/orders/:id/refund/detail
 * 查询退款详情
 */
router.get('/:id/refund/detail', userAuth, orderController.getRefundDetail);

// ==================== 管理员退款审核路由 ====================

/**
 * POST /api/orders/:id/refund/approve
 * 管理员同意退款
 */
router.post('/:id/refund/approve', adminAuth, async (ctx: Context) => {
  try {
    const orderId = parseInt(ctx.params.id);
    if (isNaN(orderId)) {
      return fail(ctx, '无效的订单ID', 400);
    }
    const adminId = ctx.state.admin?.adminId || 0;
    const order = await orderService.approveRefundByAdmin(orderId, adminId);
    success(ctx, {
      id: order.id,
      orderNo: order.orderNo,
      status: order.status
    }, '退款已批准');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '操作失败', 400);
  }
});

/**
 * POST /api/orders/:id/refund/reject
 * 管理员拒绝退款
 */
router.post('/:id/refund/reject', adminAuth, async (ctx: Context) => {
  try {
    const orderId = parseInt(ctx.params.id);
    if (isNaN(orderId)) {
      return fail(ctx, '无效的订单ID', 400);
    }
    const { reason } = ctx.request.body as { reason?: string };
    if (!reason || !reason.trim()) {
      return fail(ctx, '拒绝原因不能为空', 400);
    }
    const adminId = ctx.state.admin?.adminId || 0;
    const order = await orderService.rejectRefundByAdmin(orderId, adminId, reason);
    success(ctx, {
      id: order.id,
      orderNo: order.orderNo,
      status: order.status
    }, '退款已拒绝');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '操作失败', 400);
  }
});

export default router;
