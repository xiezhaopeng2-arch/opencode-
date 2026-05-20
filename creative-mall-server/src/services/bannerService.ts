import { prisma } from '../utils/prisma';
import { Prisma } from '@prisma/client';

export const bannerService = {
  async getBanners(type?: number) {
    const where: Prisma.BannerWhereInput = { status: 1 };

    if (type) {
      where.type = type;
    }

    const banners = await prisma.banner.findMany({
      where,
      orderBy: { sort: 'asc' },
      select: {
        id: true,
        title: true,
        image: true,
        linkType: true,
        linkValue: true,
      },
    });

    return banners;
  },

  // ==================== 管理员接口 ====================

  /**
   * 获取所有轮播图（管理员，含禁用的）
   */
  async getAllBanners(params: {
    title?: string;
    status?: number;
    type?: number;
    page: number;
    pageSize: number;
  }) {
    const where: Prisma.BannerWhereInput = {};
    if (params.title) {
      where.title = { contains: params.title };
    }
    if (params.status !== undefined && params.status !== null) {
      where.status = params.status;
    }
    if (params.type !== undefined && params.type !== null) {
      where.type = params.type;
    }

    const [list, total] = await Promise.all([
      prisma.banner.findMany({
        where,
        orderBy: { sort: 'asc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
      }),
      prisma.banner.count({ where }),
    ]);

    return {
      list: list.map((b) => ({
        id: b.id,
        title: b.title,
        image: b.image,
        type: b.type,
        linkType: b.linkType,
        linkValue: b.linkValue,
        sort: b.sort,
        status: b.status,
        startTime: b.startTime?.toISOString() || null,
        endTime: b.endTime?.toISOString() || null,
        createdAt: b.createdAt.toISOString(),
        updatedAt: b.updatedAt.toISOString(),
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
   * 根据ID获取轮播图
   */
  async getBannerById(id: number) {
    return prisma.banner.findUnique({ where: { id } });
  },

  /**
   * 创建轮播图
   */
  async createBanner(data: {
    title: string;
    image: string;
    type?: number;
    linkType?: number;
    linkValue?: string;
    sort?: number;
    status?: number;
    startTime?: string;
    endTime?: string;
  }) {
    return prisma.banner.create({
      data: {
        title: data.title,
        image: data.image,
        type: data.type ?? 1,
        linkType: data.linkType ?? 1,
        linkValue: data.linkValue || null,
        sort: data.sort ?? 0,
        status: data.status ?? 1,
        startTime: data.startTime ? new Date(data.startTime) : null,
        endTime: data.endTime ? new Date(data.endTime) : null,
      },
    });
  },

  /**
   * 更新轮播图
   */
  async updateBanner(
    id: number,
    data: {
      title?: string;
      image?: string;
      type?: number;
      linkType?: number;
      linkValue?: string;
      sort?: number;
      status?: number;
      startTime?: string;
      endTime?: string;
    }
  ) {
    const updateData: Prisma.BannerUpdateInput = { ...data };
    if (data.startTime !== undefined) {
      updateData.startTime = data.startTime ? new Date(data.startTime) : null;
    }
    if (data.endTime !== undefined) {
      updateData.endTime = data.endTime ? new Date(data.endTime) : null;
    }
    return prisma.banner.update({
      where: { id },
      data: updateData,
    });
  },

  /**
   * 删除轮播图
   */
  async deleteBanner(id: number) {
    return prisma.banner.delete({ where: { id } });
  },

  /**
   * 更新轮播图状态
   */
  async updateBannerStatus(id: number, status: number) {
    return prisma.banner.update({
      where: { id },
      data: { status },
    });
  },

  /**
   * 批量更新轮播图排序
   */
  async updateBannerSort(sortData: Array<{ id: number; sort: number }>) {
    const updates = sortData.map((item) =>
      prisma.banner.update({
        where: { id: item.id },
        data: { sort: item.sort },
      })
    );
    return prisma.$transaction(updates);
  },
};
