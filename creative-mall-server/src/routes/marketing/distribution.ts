import Router from 'koa-router';
import { adminAuth } from '../../middlewares/auth';
import { distributionService } from '../../services/distributionService';
import { success, fail } from '../../utils/response';
import { Context } from 'koa';

const router = new Router();
router.use(adminAuth);

// ==================== 分销商管理 ====================

/** GET /api/marketing/distribution/merchants */
router.get('/merchants', async (ctx: Context) => {
  try {
    const { level, status, page = '1', pageSize = '20' } = ctx.query as any;
    const data = await distributionService.getMerchants({
      level: level ? parseInt(level) : undefined,
      status: status || undefined,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
    });
    success(ctx, data);
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '获取分销商列表失败', 500);
  }
});

/** POST /api/marketing/distribution/merchants */
router.post('/merchants', async (ctx: Context) => {
  try {
    const { userId, level, parentUserId } = ctx.request.body as any;
    if (!userId) return fail(ctx, '用户ID不能为空', 400);
    const data = await distributionService.createMerchant({ userId, level, parentUserId });
    success(ctx, data, '分销商创建成功');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '创建分销商失败', 500);
  }
});

/** PUT /api/marketing/distribution/merchants/:id */
router.put('/merchants/:id', async (ctx: Context) => {
  try {
    const id = parseInt(ctx.params.id);
    if (isNaN(id)) return fail(ctx, '无效的分销商ID', 400);
    const { level, status, parentUserId } = ctx.request.body as any;
    const data = await distributionService.updateMerchant(id, { level, status, parentUserId });
    success(ctx, data, '分销商更新成功');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '更新分销商失败', 500);
  }
});

/** DELETE /api/marketing/distribution/merchants/:id */
router.delete('/merchants/:id', async (ctx: Context) => {
  try {
    const id = parseInt(ctx.params.id);
    if (isNaN(id)) return fail(ctx, '无效的分销商ID', 400);
    await distributionService.deleteMerchant(id);
    success(ctx, null, '分销商已删除');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '删除分销商失败', 500);
  }
});

// ==================== 分销商品管理 ====================

/** GET /api/marketing/distribution/products */
router.get('/products', async (ctx: Context) => {
  try {
    const { status, page = '1', pageSize = '20' } = ctx.query as any;
    const data = await distributionService.getProducts({
      status: status || undefined,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
    });
    success(ctx, data);
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '获取分销商品列表失败', 500);
  }
});

/** POST /api/marketing/distribution/products */
router.post('/products', async (ctx: Context) => {
  try {
    const { productId, commissionRate } = ctx.request.body as any;
    if (!productId) return fail(ctx, '商品ID不能为空', 400);
    const data = await distributionService.createProduct({ productId, commissionRate });
    success(ctx, data, '分销商品配置成功');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '配置分销商品失败', 500);
  }
});

/** PUT /api/marketing/distribution/products/:id */
router.put('/products/:id', async (ctx: Context) => {
  try {
    const id = parseInt(ctx.params.id);
    if (isNaN(id)) return fail(ctx, '无效的配置ID', 400);
    const { commissionRate, status } = ctx.request.body as any;
    const data = await distributionService.updateProduct(id, { commissionRate, status });
    success(ctx, data, '分销商品更新成功');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '更新分销商品失败', 500);
  }
});

/** DELETE /api/marketing/distribution/products/:id */
router.delete('/products/:id', async (ctx: Context) => {
  try {
    const id = parseInt(ctx.params.id);
    if (isNaN(id)) return fail(ctx, '无效的配置ID', 400);
    await distributionService.deleteProduct(id);
    success(ctx, null, '分销商品已删除');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '删除分销商品失败', 500);
  }
});

// ==================== 分销订单管理 ====================

/** GET /api/marketing/distribution/orders */
router.get('/orders', async (ctx: Context) => {
  try {
    const { merchantId, status, page = '1', pageSize = '20' } = ctx.query as any;
    const data = await distributionService.getOrders({
      merchantId: merchantId ? parseInt(merchantId) : undefined,
      status: status || undefined,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
    });
    success(ctx, data);
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '获取分销订单列表失败', 500);
  }
});

export default router;
