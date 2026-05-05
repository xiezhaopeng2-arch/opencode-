import { prisma } from '../utils/prisma';

interface CategoryWithChildren {
  id: number;
  name: string;
  icon: string | null;
  parentId: number | null;
  children: CategoryWithChildren[];
}

function buildTree(categories: any[]): CategoryWithChildren[] {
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
};
