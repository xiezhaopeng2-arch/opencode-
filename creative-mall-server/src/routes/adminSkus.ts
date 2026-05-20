import Router from 'koa-router';
import { adminAuth } from '../middlewares/auth';
import { skuService } from '../services/skuService';
import { adminManageService } from '../services/adminManageService';
import { success, fail } from '../utils/response';
import { Context } from 'koa';

const router = new Router();

// 所有路由都需要管理员鉴权
router.use(adminAuth);

/**
 * GET /api/admin/products/:productId/skus
 * 获取商品SKU列表
 */
router.get('/:productId/skus', async (ctx: Context) => {
  try {
    const productId = parseInt(ctx.params.productId);
    if (isNaN(productId)) {
      return fail(ctx, '无效的商品ID', 400);
    }
    const data = await skuService.getSkusByProductId(productId);
    success(ctx, data);
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '获取SKU列表失败', 500);
  }
});

/**
 * POST /api/admin/products/:productId/skus
 * 创建SKU
 */
router.post('/:productId/skus', async (ctx: Context) => {
  try {
    const productId = parseInt(ctx.params.productId);
    if (isNaN(productId)) {
      return fail(ctx, '无效的商品ID', 400);
    }
    const { name, price, stock, skuCode, image, attributes, status } = ctx.request.body as any;
    if (!name || !name.trim()) {
      return fail(ctx, 'SKU名称不能为空', 400);
    }
    if (price === undefined || price === null || price < 0) {
      return fail(ctx, '价格不能为空且不能小于0', 400);
    }

    const data = await skuService.createSku({
      productId,
      name: name.trim(),
      price: parseFloat(price),
      stock: stock !== undefined ? parseInt(stock) : 0,
      skuCode,
      image,
      attributes,
      status,
    });

    // 记录操作日志
    await adminManageService.createLog({
      adminId: ctx.state.admin?.adminId || 0,
      adminName: ctx.state.admin?.username,
      action: 'create',
      resource: 'sku',
      resourceId: data.id,
      details: JSON.stringify({ productId, name: data.name }),
      ip: ctx.ip,
    });

    success(ctx, data, 'SKU创建成功');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '创建SKU失败', 500);
  }
});

/**
 * PUT /api/admin/products/:productId/skus/:id
 * 更新SKU
 */
router.put('/:productId/skus/:id', async (ctx: Context) => {
  try {
    const productId = parseInt(ctx.params.productId);
    const id = parseInt(ctx.params.id);
    if (isNaN(productId) || isNaN(id)) {
      return fail(ctx, '无效的参数', 400);
    }

    const { name, price, stock, skuCode, image, attributes, status } = ctx.request.body as any;
    const updateData: {
      name?: string;
      price?: number;
      stock?: number;
      skuCode?: string;
      image?: string;
      attributes?: string;
      status?: number;
    } = {};
    if (name !== undefined) updateData.name = name.trim();
    if (price !== undefined) updateData.price = parseFloat(price);
    if (stock !== undefined) updateData.stock = parseInt(stock);
    if (skuCode !== undefined) updateData.skuCode = skuCode;
    if (image !== undefined) updateData.image = image;
    if (attributes !== undefined) updateData.attributes = attributes;
    if (status !== undefined) updateData.status = status;

    const data = await skuService.updateSku(id, updateData);

    // 记录操作日志
    await adminManageService.createLog({
      adminId: ctx.state.admin?.adminId || 0,
      adminName: ctx.state.admin?.username,
      action: 'update',
      resource: 'sku',
      resourceId: id,
      details: JSON.stringify(updateData),
      ip: ctx.ip,
    });

    success(ctx, data, 'SKU更新成功');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '更新SKU失败', 500);
  }
});

/**
 * DELETE /api/admin/products/:productId/skus/:id
 * 删除SKU
 */
router.delete('/:productId/skus/:id', async (ctx: Context) => {
  try {
    const id = parseInt(ctx.params.id);
    if (isNaN(id)) {
      return fail(ctx, '无效的SKU ID', 400);
    }

    await skuService.deleteSku(id);

    // 记录操作日志
    await adminManageService.createLog({
      adminId: ctx.state.admin?.adminId || 0,
      adminName: ctx.state.admin?.username,
      action: 'delete',
      resource: 'sku',
      resourceId: id,
      ip: ctx.ip,
    });

    success(ctx, null, 'SKU已删除');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '删除SKU失败', 500);
  }
});

export default router;
