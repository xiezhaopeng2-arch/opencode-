import Router from 'koa-router';
import { adminAuth } from '../../middlewares/auth';
import { flashSaleService } from '../../services/flashSaleService';
import { success, fail } from '../../utils/response';
import { Context } from 'koa';

const router = new Router();
router.use(adminAuth);

// ==================== 秒杀活动管理 ====================

/** GET /api/marketing/flash-sale/activities */
router.get('/activities', async (ctx: Context) => {
  try {
    const { title, status, page = '1', pageSize = '20' } = ctx.query as any;
    const data = await flashSaleService.getActivities({
      title: title || undefined,
      status: status || undefined,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
    });
    success(ctx, data);
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '获取秒杀活动列表失败', 500);
  }
});

/** POST /api/marketing/flash-sale/activities */
router.post('/activities', async (ctx: Context) => {
  try {
    const { title, productId, price, originalPrice, stock, startTime, endTime } = ctx.request.body as any;
    if (!title || !title.trim()) return fail(ctx, '活动标题不能为空', 400);
    if (!productId) return fail(ctx, '商品ID不能为空', 400);
    if (!price || price <= 0) return fail(ctx, '秒杀价格必须大于0', 400);
    if (!stock || stock <= 0) return fail(ctx, '秒杀库存必须大于0', 400);
    if (!startTime) return fail(ctx, '开始时间不能为空', 400);
    if (!endTime) return fail(ctx, '结束时间不能为空', 400);
    const data = await flashSaleService.createActivity({
      title: title.trim(),
      productId,
      price,
      originalPrice: originalPrice || price,
      stock,
      startTime,
      endTime,
    });
    success(ctx, data, '秒杀活动创建成功');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '创建秒杀活动失败', 500);
  }
});

/** PUT /api/marketing/flash-sale/activities/:id */
router.put('/activities/:id', async (ctx: Context) => {
  try {
    const id = parseInt(ctx.params.id);
    if (isNaN(id)) return fail(ctx, '无效的活动ID', 400);
    const { title, price, originalPrice, stock, startTime, endTime, status } = ctx.request.body as any;
    const data = await flashSaleService.updateActivity(id, {
      title: title?.trim(),
      price,
      originalPrice,
      stock,
      startTime,
      endTime,
      status,
    });
    success(ctx, data, '秒杀活动更新成功');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '更新秒杀活动失败', 500);
  }
});

/** DELETE /api/marketing/flash-sale/activities/:id */
router.delete('/activities/:id', async (ctx: Context) => {
  try {
    const id = parseInt(ctx.params.id);
    if (isNaN(id)) return fail(ctx, '无效的活动ID', 400);
    await flashSaleService.deleteActivity(id);
    success(ctx, null, '秒杀活动已删除');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '删除秒杀活动失败', 500);
  }
});

export default router;
