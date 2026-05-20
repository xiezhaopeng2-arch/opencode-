import Router from 'koa-router';
import { adminAuth } from '../middlewares/auth';
import { memberLevelService } from '../services/memberLevelService';
import { adminManageService } from '../services/adminManageService';
import { success, fail } from '../utils/response';
import { Context } from 'koa';

const router = new Router();

// 所有路由都需要管理员鉴权
router.use(adminAuth);

/**
 * GET /api/admin/members/levels
 * 获取会员等级列表（含分页）
 */
router.get('/levels', async (ctx: Context) => {
  try {
    const { keyword, status, page = '1', pageSize = '20' } = ctx.query as any;
    const data = await memberLevelService.getLevels({
      keyword: keyword || undefined,
      status: status !== undefined && status !== '' ? parseInt(status) : undefined,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
    });
    success(ctx, data);
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '获取会员等级列表失败', 500);
  }
});

/**
 * GET /api/admin/members/levels/active
 * 获取启用的会员等级（下拉选择用）
 */
router.get('/levels/active', async (ctx: Context) => {
  try {
    const data = await memberLevelService.getActiveLevels();
    success(ctx, data);
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '获取会员等级失败', 500);
  }
});

/**
 * POST /api/admin/members/levels
 * 创建会员等级
 */
router.post('/levels', async (ctx: Context) => {
  try {
    const { name, discount, minPoints, maxPoints, benefits, icon, sort, status } = ctx.request.body as any;
    if (!name || !name.trim()) {
      return fail(ctx, '等级名称不能为空', 400);
    }

    const data = await memberLevelService.createLevel({
      name: name.trim(),
      discount: discount !== undefined ? parseInt(discount) : 100,
      minPoints: minPoints !== undefined ? parseInt(minPoints) : 0,
      maxPoints: maxPoints !== undefined ? parseInt(maxPoints) : 0,
      benefits,
      icon,
      sort: sort !== undefined ? parseInt(sort) : 0,
      status,
    });

    // 记录操作日志
    await adminManageService.createLog({
      adminId: ctx.state.admin?.adminId || 0,
      adminName: ctx.state.admin?.username,
      action: 'create',
      resource: 'member_level',
      resourceId: data.id,
      details: JSON.stringify({ name: data.name }),
      ip: ctx.ip,
    });

    success(ctx, data, '会员等级创建成功');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '创建会员等级失败', 500);
  }
});

/**
 * PUT /api/admin/members/levels/:id
 * 更新会员等级
 */
router.put('/levels/:id', async (ctx: Context) => {
  try {
    const id = parseInt(ctx.params.id);
    if (isNaN(id)) {
      return fail(ctx, '无效的会员等级ID', 400);
    }

    const { name, discount, minPoints, maxPoints, benefits, icon, sort, status } = ctx.request.body as any;
    const updateData: {
      name?: string;
      discount?: number;
      minPoints?: number;
      maxPoints?: number;
      benefits?: string;
      icon?: string;
      sort?: number;
      status?: number;
    } = {};
    if (name !== undefined) updateData.name = name.trim();
    if (discount !== undefined) updateData.discount = parseInt(discount);
    if (minPoints !== undefined) updateData.minPoints = parseInt(minPoints);
    if (maxPoints !== undefined) updateData.maxPoints = parseInt(maxPoints);
    if (benefits !== undefined) updateData.benefits = benefits;
    if (icon !== undefined) updateData.icon = icon;
    if (sort !== undefined) updateData.sort = parseInt(sort);
    if (status !== undefined) updateData.status = status;

    const data = await memberLevelService.updateLevel(id, updateData);

    // 记录操作日志
    await adminManageService.createLog({
      adminId: ctx.state.admin?.adminId || 0,
      adminName: ctx.state.admin?.username,
      action: 'update',
      resource: 'member_level',
      resourceId: id,
      details: JSON.stringify(updateData),
      ip: ctx.ip,
    });

    success(ctx, data, '会员等级更新成功');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '更新会员等级失败', 500);
  }
});

/**
 * DELETE /api/admin/members/levels/:id
 * 删除会员等级
 */
router.delete('/levels/:id', async (ctx: Context) => {
  try {
    const id = parseInt(ctx.params.id);
    if (isNaN(id)) {
      return fail(ctx, '无效的会员等级ID', 400);
    }

    await memberLevelService.deleteLevel(id);

    // 记录操作日志
    await adminManageService.createLog({
      adminId: ctx.state.admin?.adminId || 0,
      adminName: ctx.state.admin?.username,
      action: 'delete',
      resource: 'member_level',
      resourceId: id,
      ip: ctx.ip,
    });

    success(ctx, null, '会员等级已删除');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '删除会员等级失败', 500);
  }
});

/**
 * GET /api/admin/members/stats
 * 获取会员统计
 */
router.get('/stats', async (ctx: Context) => {
  try {
    const data = await memberLevelService.getMemberStats();
    success(ctx, data);
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '获取会员统计失败', 500);
  }
});

export default router;
