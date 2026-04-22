import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Mock 轮播图数据
const mockBanners = [
  {
    id: 1,
    title: '春季特惠',
    image: 'https://example.com/banners/1.jpg',
    linkType: 1,
    linkValue: '1',
  },
  {
    id: 2,
    title: '新品上市',
    image: 'https://example.com/banners/2.jpg',
    linkType: 2,
    linkValue: '1',
  },
  {
    id: 3,
    title: '限时秒杀',
    image: 'https://example.com/banners/3.jpg',
    linkType: 1,
    linkValue: '5',
  },
];

export const bannerService = {
  async getBanners(type?: number) {
    const where: any = { status: 1 };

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

    // 如果数据库无数据，返回 Mock
    if (banners.length === 0) {
      if (type) {
        return mockBanners.filter((b) => b.linkType === type);
      }
      return mockBanners;
    }

    return banners;
  },
};
