import Router from 'koa-router';
import { adminOrderController } from '../controllers/adminOrderController';
import { adminAuth } from '../middlewares/auth';
import { refundService } from '../services/refundService';
import { success, fail } from '../utils/response';
import { Context } from 'koa';

const router = new Router();

// 所有路由都需要管理员鉴权
router.use(adminAuth);

// ==================== 管理员退款管理路由 ====================

/**
 * GET /api/admin/orders/refund/list
 * 获取退款申请列表
 */
router.get('/refund/list', async (ctx: Context) => {
  try {
    const { status, page = '1', pageSize = '20', orderNo } = ctx.query as any;
    const data = await refundService.getRefundList({
      status: status || undefined,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
      orderNo: orderNo || undefined,
    });
    success(ctx, data);
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '获取退款列表失败', 500);
  }
});

/**
 * GET /api/admin/orders/refund/stats
 * 获取退款统计
 */
router.get('/refund/stats', async (ctx: Context) => {
  try {
    const data = await refundService.getRefundStats();
    success(ctx, data);
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '获取退款统计失败', 500);
  }
});

// POST /api/admin/orders/:id/ship - 发货订单
router.post('/:id/ship', adminOrderController.ship);

// POST /api/admin/orders/:id/cancel - 取消订单（管理员）
router.post('/:id/cancel', adminOrderController.cancel);

// POST /api/admin/orders/:id/refund - 审核退款
router.post('/:id/refund', adminOrderController.reviewRefund);

// GET /api/admin/orders - 获取所有订单列表
router.get('/', adminOrderController.getList);

// GET /api/admin/orders/:id - 获取订单详情
router.get('/:id', adminOrderController.getDetail);

export default router;
