import { Prisma } from '@prisma/client';
import { prisma } from '../utils/prisma';

interface ProductQuery {
  categoryId?: number;
  keyword?: string;
  page: number;
  pageSize: number;
  sort?: string;
}

interface SkuInput {
  id?: number; // 如果有id表示更新，无id表示新建
  name: string;
  price: number;
  stock: number;
  skuCode?: string;
  image?: string;
  attributes?: Record<string, string>; // 如 {"颜色": "红色", "尺寸": "L"}
}

interface CreateProductInput {
  name: string;
  categoryId: number;
  subtitle?: string;
  price: number;
  salePrice: number;
  stock?: number;
  images?: string;
  content?: string;
  tags?: string;
  status?: number;
  skus?: SkuInput[];
}

interface UpdateProductInput {
  name?: string;
  categoryId?: number;
  subtitle?: string;
  price?: number;
  salePrice?: number;
  stock?: number;
  images?: string;
  content?: string;
  tags?: string;
  status?: number;
  skus?: SkuInput[];
}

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

    if (!product) {
      return null;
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

    return products.map((p) => ({
      ...p,
      price: p.price.toString(),
      salePrice: p.salePrice.toString(),
      image: p.images ? JSON.parse(p.images)[0] : null,
    }));
  },

  // ========== Admin Methods ==========

  async create(data: CreateProductInput) {
    return prisma.product.create({
      data: {
        name: data.name,
        categoryId: data.categoryId,
        subtitle: data.subtitle || null,
        price: data.price,
        salePrice: data.salePrice,
        stock: data.stock || 0,
        images: data.images || '[]',
        content: data.content || null,
        tags: data.tags || null,
        status: data.status || 1,
        // 添加SKU关联创建
        skus: {
          create: data.skus?.map(sku => ({
            name: sku.name,
            price: sku.price,
            stock: sku.stock,
            skuCode: sku.skuCode || null,
            image: sku.image || null,
            attributes: sku.attributes ? JSON.stringify(sku.attributes) : null,
            status: 1,
          })) || []
        }
      },
      include: {
        skus: true,
      }
    });
  },

  async update(id: number, data: UpdateProductInput) {
    // 1. 更新商品基本信息
    const product = await prisma.product.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.categoryId !== undefined && { categoryId: data.categoryId }),
        ...(data.subtitle !== undefined && { subtitle: data.subtitle }),
        ...(data.price !== undefined && { price: data.price }),
        ...(data.salePrice !== undefined && { salePrice: data.salePrice }),
        ...(data.stock !== undefined && { stock: data.stock }),
        ...(data.images !== undefined && { images: data.images }),
        ...(data.content !== undefined && { content: data.content }),
        ...(data.tags !== undefined && { tags: data.tags }),
        ...(data.status !== undefined && { status: data.status }),
      },
      include: {
        skus: true,
      }
    });
    
    // 2. 处理SKU
    if (data.skus) {
      await this.updateProductSkus(id, data.skus);
    }
    
    // 3. 返回更新后的商品（包含SKU）
    return prisma.product.findUnique({
      where: { id },
      include: {
        skus: true,
      }
    });
  },
  
  private async updateProductSkus(productId: number, skuData: SkuInput[]) {
    // 获取现有SKU
    const existingSkus = await prisma.productSku.findMany({
      where: { productId }
    });
    
    // 处理每个SKU
    for (const skuInput of skuData) {
      if (skuInput.id) {
        // 更新现有SKU
        await prisma.productSku.update({
          where: { id: skuInput.id },
          data: {
            name: skuInput.name,
            price: skuInput.price,
            stock: skuInput.stock,
            skuCode: skuInput.skuCode || null,
            image: skuInput.image || null,
            attributes: skuInput.attributes ? JSON.stringify(skuInput.attributes) : null,
          }
        });
      } else {
        // 创建新SKU
        await prisma.productSku.create({
          data: {
            productId,
            name: skuInput.name,
            price: skuInput.price,
            stock: skuInput.stock,
            skuCode: skuInput.skuCode || null,
            image: skuInput.image || null,
            attributes: skuInput.attributes ? JSON.stringify(skuInput.attributes) : null,
            status: 1,
          }
        });
      }
    }
    
    // 删除未在skuData中出现的SKU
    const skuIds = skuData.filter(s => s.id).map(s => s.id);
    const toDelete = existingSkus.filter(es => !skuIds.includes(es.id));
    if (toDelete.length > 0) {
      await prisma.productSku.deleteMany({
        where: { id: { in: toDelete.map(s => s.id) } }
      });
    }
  },

  async delete(id: number) {
    return prisma.product.update({
      where: { id },
      data: { isDelete: true },
    });
  },

  async updateStatus(id: number, status: number) {
    return prisma.product.update({
      where: { id },
      data: { status },
    });
  },

  async getAdminProductList(params: {
    keyword?: string;
    status?: number;
    categoryId?: number;
    page: number;
    pageSize: number;
  }) {
    const { keyword, status, categoryId, page, pageSize = 10 } = params;

    const where: Prisma.ProductWhereInput = {
      isDelete: false,
    };

    if (status !== undefined) {
      where.status = status;
    }

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (keyword) {
      where.name = { contains: keyword };
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          category: {
            select: { name: true },
          },
        },
      }),
      prisma.product.count({ where }),
    ]);

    return {
      list: products.map((p) => ({
        ...p,
        price: p.price.toString(),
        salePrice: p.salePrice.toString(),
        categoryName: p.category?.name,
      })),
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  },
};
