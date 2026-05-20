import Router from 'koa-router';
import { adminAuth } from '../../middlewares/auth';
import { groupBuyService } from '../../services/groupBuyService';
import { success, fail } from '../../utils/response';
import { Context } from 'koa';

const router = new Router();
router.use(adminAuth);

// ==================== 拼团活动管理 ====================

/** GET /api/marketing/group-buy/activities */
router.get('/activities', async (ctx: Context) => {
  try {
    const { title, status, page = '1', pageSize = '20' } = ctx.query as any;
    const data = await groupBuyService.getActivities({
      title: title || undefined,
      status: status || undefined,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
    });
    success(ctx, data);
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '获取拼团活动列表失败', 500);
  }
});

/** POST /api/marketing/group-buy/activities */
router.post('/activities', async (ctx: Context) => {
  try {
    const { title, productId, price, originalPrice, groupSize, maxGroups, startTime, endTime } = ctx.request.body as any;
    if (!title || !title.trim()) return fail(ctx, '活动标题不能为空', 400);
    if (!productId) return fail(ctx, '商品ID不能为空', 400);
    if (!price || price <= 0) return fail(ctx, '拼团价格必须大于0', 400);
    if (!startTime) return fail(ctx, '开始时间不能为空', 400);
    if (!endTime) return fail(ctx, '结束时间不能为空', 400);
    const data = await groupBuyService.createActivity({
      title: title.trim(),
      productId,
      price,
      originalPrice: originalPrice || price,
      groupSize,
      maxGroups,
      startTime,
      endTime,
    });
    success(ctx, data, '拼团活动创建成功');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '创建拼团活动失败', 500);
  }
});

/** PUT /api/marketing/group-buy/activities/:id */
router.put('/activities/:id', async (ctx: Context) => {
  try {
    const id = parseInt(ctx.params.id);
    if (isNaN(id)) return fail(ctx, '无效的活动ID', 400);
    const { title, price, originalPrice, groupSize, maxGroups, startTime, endTime, status } = ctx.request.body as any;
    const data = await groupBuyService.updateActivity(id, {
      title: title?.trim(),
      price,
      originalPrice,
      groupSize,
      maxGroups,
      startTime,
      endTime,
      status,
    });
    success(ctx, data, '拼团活动更新成功');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '更新拼团活动失败', 500);
  }
});

/** DELETE /api/marketing/group-buy/activities/:id */
router.delete('/activities/:id', async (ctx: Context) => {
  try {
    const id = parseInt(ctx.params.id);
    if (isNaN(id)) return fail(ctx, '无效的活动ID', 400);
    await groupBuyService.deleteActivity(id);
    success(ctx, null, '拼团活动已删除');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '删除拼团活动失败', 500);
  }
});

// ==================== 拼团订单管理 ====================

/** GET /api/marketing/group-buy/orders */
router.get('/orders', async (ctx: Context) => {
  try {
    const { activityId, groupId, status, page = '1', pageSize = '20' } = ctx.query as any;
    const data = await groupBuyService.getOrders({
      activityId: activityId ? parseInt(activityId) : undefined,
      groupId: groupId || undefined,
      status: status || undefined,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
    });
    success(ctx, data);
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '获取拼团订单列表失败', 500);
  }
});

export default router;
