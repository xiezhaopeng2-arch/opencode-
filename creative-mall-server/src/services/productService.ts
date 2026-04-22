import { PrismaClient, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

interface ProductQuery {
  categoryId?: number;
  keyword?: string;
  page: number;
  pageSize: number;
  sort?: string;
}

// Mock 商品数据
const mockProducts = [
  {
    id: 1,
    name: '壮锦挂件-吉祥如意',
    subtitle: '精美壮锦挂件，传统工艺',
    price: '268.00',
    salePrice: '198.00',
    image: 'https://example.com/products/1.jpg',
    sales: 100,
  },
  {
    id: 2,
    name: '壮锦围巾-山水画卷',
    subtitle: '手工编织壮锦围巾',
    price: '398.00',
    salePrice: '298.00',
    image: 'https://example.com/products/2.jpg',
    sales: 85,
  },
  {
    id: 3,
    name: '铜鼓摆件-盛世华章',
    subtitle: '精铜铸造，收藏佳品',
    price: '1280.00',
    salePrice: '998.00',
    image: 'https://example.com/products/3.jpg',
    sales: 56,
  },
];

const mockProductDetail = {
  id: 1,
  name: '壮锦挂件-吉祥如意',
  subtitle: '精美壮锦挂件，传统工艺',
  price: '268.00',
  salePrice: '198.00',
  stock: 99,
  sales: 100,
  images: [
    'https://example.com/products/1-1.jpg',
    'https://example.com/products/1-2.jpg',
    'https://example.com/products/1-3.jpg',
  ],
  content: '<p>壮锦挂件，采用传统壮锦工艺编织而成，图案精美，寓意吉祥。</p>',
  tags: '送爸妈,送朋友,家居装饰',
  categoryId: 1,
  categoryName: '壮锦系列',
  skus: [
    {
      id: 1,
      name: '红色/标准',
      price: '198.00',
      stock: 50,
      attributes: { color: '红色', size: '标准' },
    },
    {
      id: 2,
      name: '蓝色/标准',
      price: '198.00',
      stock: 30,
      attributes: { color: '蓝色', size: '标准' },
    },
    {
      id: 3,
      name: '红色/加大',
      price: '238.00',
      stock: 19,
      attributes: { color: '红色', size: '加大' },
    },
  ],
  specs: [
    { name: '颜色', values: ['红色', '蓝色'] },
    { name: '尺寸', values: ['标准', '加大'] },
  ],
};

const mockSkus = [
  {
    id: 1,
    name: '红色/标准',
    price: '198.00',
    stock: 50,
    image: 'https://example.com/skus/1-1.jpg',
    attributes: { color: '红色', size: '标准' },
  },
  {
    id: 2,
    name: '蓝色/标准',
    price: '198.00',
    stock: 30,
    image: 'https://example.com/skus/1-2.jpg',
    attributes: { color: '蓝色', size: '标准' },
  },
];

export const productService = {
  async getProducts(params: ProductQuery) {
    const { categoryId, keyword, page, pageSize, sort } = params;

    const where: Prisma.ProductWhereInput = {
      status: 1,
      isDelete: false,
    };

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (keyword) {
      where.name = { contains: keyword };
    }

    // 排序
    let orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: 'desc' };
    switch (sort) {
      case 'sales':
        orderBy = { sales: 'desc' };
        break;
      case 'price_asc':
        orderBy = { salePrice: 'asc' };
        break;
      case 'price_desc':
        orderBy = { salePrice: 'desc' };
        break;
      case 'latest':
        orderBy = { createdAt: 'desc' };
        break;
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          name: true,
          subtitle: true,
          price: true,
          salePrice: true,
          images: true,
          sales: true,
        },
      }),
      prisma.product.count({ where }),
    ]);

    // 如果数据库无数据，返回 Mock
    if (products.length === 0 && total === 0) {
      return {
        list: mockProducts,
        pagination: {
          page,
          pageSize,
          total: mockProducts.length,
          totalPages: 1,
        },
      };
    }

    const list = products.map((p) => ({
      ...p,
      price: p.price.toString(),
      salePrice: p.salePrice.toString(),
      image: p.images ? JSON.parse(p.images)[0] : null,
    }));

    return {
      list,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  },

  async searchProducts(params: ProductQuery) {
    const { keyword, page, pageSize } = params;

    if (!keyword || keyword.trim() === '') {
      // 如果关键词为空，返回空结果
      return {
        list: [],
        pagination: {
          page,
          pageSize,
          total: 0,
          totalPages: 0,
        },
      };
    }

    const searchKeyword = keyword.trim();

    // 搜索条件：在name、subtitle或tags中包含关键词
    const where: Prisma.ProductWhereInput = {
      status: 1,
      isDelete: false,
      OR: [
        { name: { contains: searchKeyword } },
        { subtitle: { contains: searchKeyword } },
        { tags: { contains: searchKeyword } },
      ],
    };

    // 排序：按相关性排序（这里简化为按更新时间倒序）
    const orderBy: Prisma.ProductOrderByWithRelationInput = { updatedAt: 'desc' };

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          name: true,
          subtitle: true,
          price: true,
          salePrice: true,
          images: true,
          sales: true,
        },
      }),
      prisma.product.count({ where }),
    ]);

    const list = products.map((p) => ({
      ...p,
      price: p.price.toString(),
      salePrice: p.salePrice.toString(),
      image: p.images ? JSON.parse(p.images)[0] : null,
    }));

    return {
      list,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  },

  async getProductById(id: number) {
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        skus: {
          where: { status: 1 },
        },
      },
    });

    // 如果数据库无数据，返回 Mock
    if (!product) {
      return mockProductDetail;
    }

    // 解析 SKU 属性
    const skus = product.skus.map((sku) => ({
      id: sku.id,
      name: sku.name,
      price: sku.price.toString(),
      stock: sku.stock,
      attributes: sku.attributes ? JSON.parse(sku.attributes) : {},
    }));

    // 提取规格信息
    const specsMap: Record<string, Set<string>> = {};
    skus.forEach((sku) => {
      Object.entries(sku.attributes).forEach(([key, value]) => {
        if (!specsMap[key]) {
          specsMap[key] = new Set();
        }
        specsMap[key].add(value as string);
      });
    });

    const specs = Object.entries(specsMap).map(([name, values]) => ({
      name,
      values: Array.from(values),
    }));

    return {
      id: product.id,
      name: product.name,
      subtitle: product.subtitle,
      price: product.price.toString(),
      salePrice: product.salePrice.toString(),
      stock: product.stock,
      sales: product.sales,
      images: product.images ? JSON.parse(product.images) : [],
      content: product.content,
      tags: product.tags,
      categoryId: product.categoryId,
      categoryName: product.category?.name,
      skus,
      specs,
    };
  },

  async getSkuList(productId: number) {
    const skus = await prisma.productSku.findMany({
      where: { productId, status: 1 },
    });

    // 如果数据库无数据，返回 Mock
    if (skus.length === 0) {
      return mockSkus;
    }

    return skus.map((sku) => ({
      id: sku.id,
      name: sku.name,
      price: sku.price.toString(),
      stock: sku.stock,
      image: sku.image,
      attributes: sku.attributes ? JSON.parse(sku.attributes) : {},
    }));
  },

  async getRecommendProducts(limit: number = 10) {
    const products = await prisma.product.findMany({
      where: {
        status: 1,
        isDelete: false,
      },
      orderBy: { sales: 'desc' },
      take: limit,
      select: {
        id: true,
        name: true,
        subtitle: true,
        price: true,
        salePrice: true,
        images: true,
        sales: true,
      },
    });

    // 如果数据库无数据，返回 Mock
    if (products.length === 0) {
      return mockProducts.slice(0, limit);
    }

    return products.map((p) => ({
      ...p,
      price: p.price.toString(),
      salePrice: p.salePrice.toString(),
      image: p.images ? JSON.parse(p.images)[0] : null,
    }));
  },
};
