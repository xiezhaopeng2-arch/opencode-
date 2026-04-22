import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface CategoryWithChildren {
  id: number;
  name: string;
  icon: string | null;
  parentId: number | null;
  children: CategoryWithChildren[];
}

// Mock 数据
const mockCategories = [
  {
    id: 1,
    name: '壮锦系列',
    icon: 'https://example.com/icons/zhuangjin.png',
    parentId: null,
    children: [
      { id: 2, name: '壮锦挂件', icon: null, parentId: 1, children: [] },
      { id: 3, name: '壮锦围巾', icon: null, parentId: 1, children: [] },
    ],
  },
  {
    id: 4,
    name: '铜鼓系列',
    icon: 'https://example.com/icons/tonggu.png',
    parentId: null,
    children: [
      { id: 5, name: '铜鼓摆件', icon: null, parentId: 4, children: [] },
    ],
  },
];

function buildTree(categories: any[]): CategoryWithChildren[] {
  const map: Record<number, CategoryWithChildren> = {};
  const roots: CategoryWithChildren[] = [];

  // 初始化 map
  categories.forEach((c) => {
    map[c.id] = { ...c, children: [] };
  });

  // 构建树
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

    // 如果数据库无数据，返回 Mock
    if (categories.length === 0) {
      return mockCategories;
    }

    return buildTree(categories);
  },

  async getCategoryById(id: number) {
    return prisma.category.findUnique({
      where: { id },
    });
  },
};
