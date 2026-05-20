import Router from 'koa-router';
import { adminAuth } from '../middlewares/auth';
import { categoryService } from '../services/categoryService';
import { success, fail } from '../utils/response';
import { Context } from 'koa';

const router = new Router();

// 所有路由都需要管理员鉴权
router.use(adminAuth);

/**
 * GET /api/admin/categories
 * 获取分类列表（含搜索、分页）
 */
router.get('/', async (ctx: Context) => {
  try {
    const { keyword, status, page = '1', pageSize = '20' } = ctx.query as any;
    const data = await categoryService.getAllCategories({
      keyword: keyword || undefined,
      status: status !== undefined && status !== '' ? parseInt(status) : undefined,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
    });
    success(ctx, data);
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '获取分类列表失败', 500);
  }
});

/**
 * GET /api/admin/categories/active
 * 获取所有启用分类（下拉选择用）
 */
router.get('/active', async (ctx: Context) => {
  try {
    const data = await categoryService.getAllActiveCategories();
    success(ctx, data);
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '获取分类列表失败', 500);
  }
});

/**
 * POST /api/admin/categories
 * 创建分类
 */
router.post('/', async (ctx: Context) => {
  try {
    const { name, icon, parentId, sort, status } = ctx.request.body as any;
    if (!name || !name.trim()) {
      return fail(ctx, '分类名称不能为空', 400);
    }
    const data = await categoryService.createCategory({
      name: name.trim(),
      icon: icon || undefined,
      parentId: parentId || null,
      sort: sort ?? 0,
      status: status ?? 1,
    });
    success(ctx, data, '分类创建成功');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '创建分类失败', 500);
  }
});

/**
 * PUT /api/admin/categories/:id
 * 更新分类
 */
router.put('/:id', async (ctx: Context) => {
  try {
    const id = parseInt(ctx.params.id);
    if (isNaN(id)) {
      return fail(ctx, '无效的分类ID', 400);
    }
    const { name, icon, parentId, sort, status } = ctx.request.body as any;
    const data = await categoryService.updateCategory(id, {
      name: name?.trim(),
      icon,
      parentId: parentId ?? undefined,
      sort,
      status,
    });
    success(ctx, data, '分类更新成功');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '更新分类失败', 500);
  }
});

/**
 * DELETE /api/admin/categories/:id
 * 删除分类
 */
router.delete('/:id', async (ctx: Context) => {
  try {
    const id = parseInt(ctx.params.id);
    if (isNaN(id)) {
      return fail(ctx, '无效的分类ID', 400);
    }
    await categoryService.deleteCategory(id);
    success(ctx, null, '分类已删除');
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : '删除分类失败';
    // 业务规则错误（有关联商品/子分类）返回 400，其他系统错误返回 500
    if (message.includes('无法删除') || message.includes('有 ') && message.includes('个')) {
      fail(ctx, message, 400);
    } else {
      fail(ctx, message, 500);
    }
  }
});

/**
 * PUT /api/admin/categories/:id/status
 * 更新分类状态
 */
router.put('/:id/status', async (ctx: Context) => {
  try {
    const id = parseInt(ctx.params.id);
    if (isNaN(id)) {
      return fail(ctx, '无效的分类ID', 400);
    }
    const { status } = ctx.request.body as { status: number };
    if (status !== 0 && status !== 1) {
      return fail(ctx, '状态值必须为 0 或 1', 400);
    }
    const data = await categoryService.updateCategoryStatus(id, status);
    success(ctx, data, status === 1 ? '分类已启用' : '分类已禁用');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '更新分类状态失败', 500);
  }
});

/**
 * PUT /api/admin/categories/sort
 * 批量更新分类排序
 */
router.put('/sort', async (ctx: Context) => {
  try {
    const { sortData } = ctx.request.body as { sortData: Array<{ id: number; sort: number }> };
    if (!sortData || !Array.isArray(sortData)) {
      return fail(ctx, '排序数据格式错误', 400);
    }
    await categoryService.updateCategorySort(sortData);
    success(ctx, null, '排序更新成功');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '更新排序失败', 500);
  }
});

export default router;
