import Router from 'koa-router';
import { adminAuth } from '../middlewares/auth';
import { bannerService } from '../services/bannerService';
import { success, fail } from '../utils/response';
import { Context } from 'koa';

const router = new Router();

// 所有路由都需要管理员鉴权
router.use(adminAuth);

/**
 * GET /api/admin/banners
 * 获取轮播图列表（含搜索、分页）
 */
router.get('/', async (ctx: Context) => {
  try {
    const { title, status, type, page = '1', pageSize = '20' } = ctx.query as any;
    const data = await bannerService.getAllBanners({
      title: title || undefined,
      status: status !== undefined && status !== '' ? parseInt(status) : undefined,
      type: type !== undefined && type !== '' ? parseInt(type) : undefined,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
    });
    success(ctx, data);
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '获取轮播图列表失败', 500);
  }
});

/**
 * POST /api/admin/banners
 * 创建轮播图
 */
router.post('/', async (ctx: Context) => {
  try {
    const { title, image, type, linkType, linkValue, sort, status, startTime, endTime } = ctx.request.body as any;
    if (!title || !title.trim()) {
      return fail(ctx, '标题不能为空', 400);
    }
    if (!image || !image.trim()) {
      return fail(ctx, '图片不能为空', 400);
    }
    const data = await bannerService.createBanner({
      title: title.trim(),
      image,
      type,
      linkType,
      linkValue,
      sort,
      status,
      startTime,
      endTime,
    });
    success(ctx, data, '轮播图创建成功');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '创建轮播图失败', 500);
  }
});

/**
 * PUT /api/admin/banners/:id
 * 更新轮播图
 */
router.put('/:id', async (ctx: Context) => {
  try {
    const id = parseInt(ctx.params.id);
    if (isNaN(id)) {
      return fail(ctx, '无效的轮播图ID', 400);
    }
    const { title, image, type, linkType, linkValue, sort, status, startTime, endTime } = ctx.request.body as any;
    const data = await bannerService.updateBanner(id, {
      title: title?.trim(),
      image,
      type,
      linkType,
      linkValue,
      sort,
      status,
      startTime,
      endTime,
    });
    success(ctx, data, '轮播图更新成功');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '更新轮播图失败', 500);
  }
});

/**
 * DELETE /api/admin/banners/:id
 * 删除轮播图
 */
router.delete('/:id', async (ctx: Context) => {
  try {
    const id = parseInt(ctx.params.id);
    if (isNaN(id)) {
      return fail(ctx, '无效的轮播图ID', 400);
    }
    await bannerService.deleteBanner(id);
    success(ctx, null, '轮播图已删除');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '删除轮播图失败', 500);
  }
});

/**
 * PUT /api/admin/banners/:id/status
 * 更新轮播图状态
 */
router.put('/:id/status', async (ctx: Context) => {
  try {
    const id = parseInt(ctx.params.id);
    if (isNaN(id)) {
      return fail(ctx, '无效的轮播图ID', 400);
    }
    const { status } = ctx.request.body as { status: number };
    if (status !== 0 && status !== 1) {
      return fail(ctx, '状态值必须为 0 或 1', 400);
    }
    const data = await bannerService.updateBannerStatus(id, status);
    success(ctx, data, status === 1 ? '轮播图已启用' : '轮播图已禁用');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '更新轮播图状态失败', 500);
  }
});

/**
 * PUT /api/admin/banners/sort
 * 批量更新轮播图排序
 */
router.put('/sort', async (ctx: Context) => {
  try {
    const { sortData } = ctx.request.body as { sortData: Array<{ id: number; sort: number }> };
    if (!sortData || !Array.isArray(sortData)) {
      return fail(ctx, '排序数据格式错误', 400);
    }
    await bannerService.updateBannerSort(sortData);
    success(ctx, null, '排序更新成功');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '更新排序失败', 500);
  }
});

export default router;
