import { prisma } from '../utils/prisma';
import { Prisma } from '@prisma/client';

export const adminManageService = {
  /**
   * 获取管理员列表（含分页）
   */
  async getAdmins(params: {
    keyword?: string;
    role?: string;
    status?: number;
    page: number;
    pageSize: number;
  }) {
    const where: Prisma.AdminWhereInput = {};
    if (params.keyword) {
      where.OR = [
        { username: { contains: params.keyword } },
        { nickname: { contains: params.keyword } },
      ];
    }
    if (params.role) {
      where.role = params.role;
    }
    if (params.status !== undefined && params.status !== null) {
      where.status = params.status;
    }

    const [list, total] = await Promise.all([
      prisma.admin.findMany({
        where,
        orderBy: { id: 'asc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
        select: {
          id: true,
          username: true,
          nickname: true,
          role: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          // 不返回密码
        },
      }),
      prisma.admin.count({ where }),
    ]);

    return {
      list: list.map((admin) => ({
        ...admin,
        createdAt: admin.createdAt.toISOString(),
        updatedAt: admin.updatedAt.toISOString(),
      })),
      pagination: {
        page: params.page,
        pageSize: params.pageSize,
        total,
        totalPages: Math.ceil(total / params.pageSize),
      },
    };
  },

  /**
   * 创建管理员
   */
  async createAdmin(data: {
    username: string;
    password: string;
    nickname?: string;
    role?: string;
  }) {
    // 检查用户名是否已存在
    const existing = await prisma.admin.findUnique({
      where: { username: data.username },
    });
    if (existing) {
      throw new Error('管理员用户名已存在');
    }

    return prisma.admin.create({
      data: {
        username: data.username,
        password: data.password,
        nickname: data.nickname || null,
        role: data.role || 'admin',
        status: 1,
      },
      select: {
        id: true,
        username: true,
        nickname: true,
        role: true,
        status: true,
        createdAt: true,
      },
    });
  },

  /**
   * 更新管理员信息
   */
  async updateAdmin(
    id: number,
    data: {
      nickname?: string;
      role?: string;
      status?: number;
      password?: string;
    }
  ) {
    const updateData: Prisma.AdminUpdateInput = {};
    if (data.nickname !== undefined) updateData.nickname = data.nickname;
    if (data.role !== undefined) updateData.role = data.role;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.password !== undefined) updateData.password = data.password;

    return prisma.admin.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        username: true,
        nickname: true,
        role: true,
        status: true,
        updatedAt: true,
      },
    });
  },

  /**
   * 删除管理员（不能删除自己）
   */
  async deleteAdmin(id: number, currentAdminId: number) {
    if (id === currentAdminId) {
      throw new Error('不能删除自己的账号');
    }

    // 检查目标管理员是否存在
    const admin = await prisma.admin.findUnique({ where: { id } });
    if (!admin) {
      throw new Error('管理员不存在');
    }

    return prisma.admin.delete({
      where: { id },
    });
  },

  // ==================== 操作日志 ====================

  /**
   * 记录操作日志
   */
  async createLog(data: {
    adminId: number;
    adminName?: string;
    action: string;
    resource: string;
    resourceId?: number;
    details?: string;
    ip?: string;
  }) {
    return prisma.operationLog.create({
      data: {
        adminId: data.adminId,
        adminName: data.adminName || null,
        action: data.action,
        resource: data.resource,
        resourceId: data.resourceId || null,
        details: data.details || null,
        ip: data.ip || null,
      },
    });
  },

  /**
   * 获取操作日志列表（含分页）
   */
  async getLogs(params: {
    adminId?: number;
    action?: string;
    resource?: string;
    page: number;
    pageSize: number;
  }) {
    const where: Prisma.OperationLogWhereInput = {};
    if (params.adminId) {
      where.adminId = params.adminId;
    }
    if (params.action) {
      where.action = params.action;
    }
    if (params.resource) {
      where.resource = params.resource;
    }

    const [list, total] = await Promise.all([
      prisma.operationLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
      }),
      prisma.operationLog.count({ where }),
    ]);

    return {
      list: list.map((log) => ({
        ...log,
        createdAt: log.createdAt.toISOString(),
      })),
      pagination: {
        page: params.page,
        pageSize: params.pageSize,
        total,
        totalPages: Math.ceil(total / params.pageSize),
      },
    };
  },
};
