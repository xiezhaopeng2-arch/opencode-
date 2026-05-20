import { prisma } from '../utils/prisma';
import { Prisma } from '@prisma/client';

interface CategoryWithChildren {
  id: number;
  name: string;
  icon: string | null;
  parentId: number | null;
  children: CategoryWithChildren[];
}

function buildTree(categories: Prisma.CategoryGetPayload<{ select: { id: true; name: true; icon: true; parentId: true } }>[]): CategoryWithChildren[] {
  const map: Record<number, CategoryWithChildren> = {};
  const roots: CategoryWithChildren[] = [];

  categories.forEach((c) => {
    map[c.id] = { ...c, children: [] };
  });

  categories.forEach((c) => {
    const node = map[c.id];
    if (c.parentId && map[c.parentId]) {
      map[c.parentId].children.push(node);
    } else {
      roots.push(node);
    }
  });

  return roots;
}

export const categoryService = {
  async getCategoryTree() {
    const categories = await prisma.category.findMany({
      where: { status: 1 },
      orderBy: { sort: 'asc' },
      select: {
        id: true,
        name: true,
        icon: true,
        parentId: true,
      },
    });

    if (categories.length === 0) {
      return [];
    }

    return buildTree(categories);
  },

  async getCategoryById(id: number) {
    return prisma.category.findUnique({
      where: { id },
    });
  },

  // ==================== 管理员接口 ====================

  /**
   * 获取所有分类（管理员，含禁用分类）
   */
  async getAllCategories(params: {
    keyword?: string;
    status?: number;
    page: number;
    pageSize: number;
  }) {
    const where: Prisma.CategoryWhereInput = {};
    if (params.keyword) {
      where.name = { contains: params.keyword };
    }
    if (params.status !== undefined && params.status !== null) {
      where.status = params.status;
    }

    const [list, total] = await Promise.all([
      prisma.category.findMany({
        where,
        orderBy: { sort: 'asc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
        include: {
          _count: { select: { products: true } },
        },
      }),
      prisma.category.count({ where }),
    ]);

    return {
      list: list.map((c) => ({
        id: c.id,
        name: c.name,
        icon: c.icon,
        parentId: c.parentId,
        sort: c.sort,
        status: c.status,
        productCount: c._count.products,
        createdAt: c.createdAt.toISOString(),
        updatedAt: c.updatedAt.toISOString(),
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
   * 获取所有启用分类（下拉选择用）
   */
  async getAllActiveCategories() {
    return prisma.category.findMany({
      where: { status: 1 },
      orderBy: { sort: 'asc' },
      select: { id: true, name: true, parentId: true },
    });
  },

  /**
   * 创建分类
   */
  async createCategory(data: {
    name: string;
    icon?: string;
    parentId?: number | null;
    sort?: number;
    status?: number;
  }) {
    return prisma.category.create({
      data: {
        name: data.name,
        icon: data.icon || null,
        parentId: data.parentId || null,
        sort: data.sort ?? 0,
        status: data.status ?? 1,
      },
    });
  },

  /**
   * 更新分类
   */
  async updateCategory(
    id: number,
    data: {
      name?: string;
      icon?: string;
      parentId?: number | null;
      sort?: number;
      status?: number;
    }
  ) {
    // 防止将分类的 parentId 设为自身
    if (data.parentId === id) {
      throw new Error('父分类不能设为自身');
    }
    return prisma.category.update({
      where: { id },
      data,
    });
  },

  /**
   * 删除分类
   */
  async deleteCategory(id: number) {
    // 检查是否有关联商品（只统计未删除的商品）
    const productCount = await prisma.product.count({
      where: { categoryId: id, isDelete: false },
    });
    if (productCount > 0) {
      throw new Error(`该分类下有 ${productCount} 个商品，无法删除`);
    }
    // 检查是否有子分类
    const childCount = await prisma.category.count({
      where: { parentId: id },
    });
    if (childCount > 0) {
      throw new Error(`该分类下有 ${childCount} 个子分类，无法删除`);
    }
    return prisma.category.delete({ where: { id } });
  },

  /**
   * 更新分类状态
   */
  async updateCategoryStatus(id: number, status: number) {
    return prisma.category.update({
      where: { id },
      data: { status },
    });
  },

  /**
   * 批量更新分类排序
   */
  async updateCategorySort(sortData: Array<{ id: number; sort: number }>) {
    const updates = sortData.map((item) =>
      prisma.category.update({
        where: { id: item.id },
        data: { sort: item.sort },
      })
    );
    return prisma.$transaction(updates);
  },
};
