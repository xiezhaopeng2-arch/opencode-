import Router from 'koa-router';
import { adminAuth } from '../middlewares/auth';
import { adminManageService } from '../services/adminManageService';
import { success, fail } from '../utils/response';
import { Context } from 'koa';

const router = new Router();

// 所有路由都需要管理员鉴权
router.use(adminAuth);

// ==================== 管理员管理 ====================

/**
 * GET /api/admin/system/admins
 * 获取管理员列表（含分页）
 */
router.get('/api/admin/system/admins', async (ctx: Context) => {
  try {
    const { keyword, role, status, page = '1', pageSize = '20' } = ctx.query as any;
    const data = await adminManageService.getAdmins({
      keyword: keyword || undefined,
      role: role || undefined,
      status: status !== undefined && status !== '' ? parseInt(status) : undefined,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
    });
    success(ctx, data);
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '获取管理员列表失败', 500);
  }
});

/**
 * POST /api/admin/system/admins
 * 创建管理员
 */
router.post('/api/admin/system/admins', async (ctx: Context) => {
  try {
    const { username, password, nickname, role } = ctx.request.body as any;
    if (!username || !username.trim()) {
      return fail(ctx, '用户名不能为空', 400);
    }
    if (!password || !password.trim()) {
      return fail(ctx, '密码不能为空', 400);
    }
    if (password.trim().length < 6) {
      return fail(ctx, '密码长度不能少于6位', 400);
    }

    const data = await adminManageService.createAdmin({
      username: username.trim(),
      password: password.trim(),
      nickname: nickname?.trim(),
      role,
    });

    // 记录操作日志
    await adminManageService.createLog({
      adminId: ctx.state.admin?.adminId || 0,
      adminName: ctx.state.admin?.username,
      action: 'create',
      resource: 'admin',
      resourceId: data.id,
      details: JSON.stringify({ username: data.username, role: data.role }),
      ip: ctx.ip,
    });

    success(ctx, data, '管理员创建成功');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '创建管理员失败', 500);
  }
});

/**
 * PUT /api/admin/system/admins/:id
 * 更新管理员信息
 */
router.put('/api/admin/system/admins/:id', async (ctx: Context) => {
  try {
    const id = parseInt(ctx.params.id);
    if (isNaN(id)) {
      return fail(ctx, '无效的管理员ID', 400);
    }

    const { nickname, role, status, password } = ctx.request.body as any;
    const updateData: {
      nickname?: string;
      role?: string;
      status?: number;
      password?: string;
    } = {};
    if (nickname !== undefined) updateData.nickname = nickname?.trim();
    if (role !== undefined) updateData.role = role;
    if (status !== undefined) updateData.status = status;
    if (password !== undefined && password.trim()) {
      if (password.trim().length < 6) {
        return fail(ctx, '密码长度不能少于6位', 400);
      }
      updateData.password = password.trim();
    }

    const data = await adminManageService.updateAdmin(id, updateData);

    // 记录操作日志
    await adminManageService.createLog({
      adminId: ctx.state.admin?.adminId || 0,
      adminName: ctx.state.admin?.username,
      action: 'update',
      resource: 'admin',
      resourceId: id,
      details: JSON.stringify(updateData),
      ip: ctx.ip,
    });

    success(ctx, data, '管理员信息更新成功');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '更新管理员失败', 500);
  }
});

/**
 * DELETE /api/admin/system/admins/:id
 * 删除管理员
 */
router.delete('/api/admin/system/admins/:id', async (ctx: Context) => {
  try {
    const id = parseInt(ctx.params.id);
    if (isNaN(id)) {
      return fail(ctx, '无效的管理员ID', 400);
    }

    const currentAdminId = ctx.state.admin?.adminId || 0;
    await adminManageService.deleteAdmin(id, currentAdminId);

    // 记录操作日志
    await adminManageService.createLog({
      adminId: currentAdminId,
      adminName: ctx.state.admin?.username,
      action: 'delete',
      resource: 'admin',
      resourceId: id,
      ip: ctx.ip,
    });

    success(ctx, null, '管理员已删除');
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '删除管理员失败', 500);
  }
});

// ==================== 操作日志 ====================

/**
 * GET /api/admin/system/logs
 * 获取操作日志列表（含分页）
 */
router.get('/api/admin/system/logs', async (ctx: Context) => {
  try {
    const { adminId, action, resource, page = '1', pageSize = '20' } = ctx.query as any;
    const data = await adminManageService.getLogs({
      adminId: adminId ? parseInt(adminId) : undefined,
      action: action || undefined,
      resource: resource || undefined,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
    });
    success(ctx, data);
  } catch (e: unknown) {
    fail(ctx, e instanceof Error ? e.message : '获取操作日志失败', 500);
  }
});

export default router;
