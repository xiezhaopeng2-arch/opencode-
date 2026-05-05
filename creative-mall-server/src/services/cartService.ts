import { prisma } from '../utils/prisma';
export const cartService = {
  async getCart(userId: number) {
    const items = await prisma.cart.findMany({
      where: { userId },
      include: {
        product: {
          select: { id: true, name: true, images: true, status: true, stock: true, salePrice: true }
        },
        sku: {
          select: { id: true, name: true, price: true, stock: true, image: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    let totalAmount = 0, totalCount = 0, selectedCount = 0, selectedAmount = 0;
    const formattedItems = items.map(item => {
      const price = item.sku?.price ?? item.product.salePrice ?? '0';
      const amount = Number(price) * item.quantity;
      totalAmount += amount;
      totalCount += item.quantity;
      if (item.selected) {
        selectedCount += item.quantity;
        selectedAmount += amount;
      }
      return {
        id: item.id,
        productId: item.productId,
        skuId: item.skuId,
        productName: item.product.name,
        skuName: item.sku?.name ?? null,
        image: item.sku?.image ?? (() => {
          try {
            const raw = item.product.images;
            if (!raw || raw.trim() === '') return '';
            const images = JSON.parse(raw);
            return images[0] ?? '';
          } catch {
            return '';
          }
        })(),
        price: String(price),
        stock: item.sku?.stock ?? item.product.stock,
        quantity: item.quantity,
        selected: item.selected
      };
    });

    return {
      items: formattedItems,
      totalAmount: totalAmount.toFixed(2),
      totalCount,
      selectedCount,
      selectedAmount: selectedAmount.toFixed(2)
    };
  },

  async addToCart(userId: number, productId: number, skuId: number | null, quantity: number) {
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product || product.status !== 1) throw new Error('商品不存在或已下架');
    
    if (skuId) {
      const sku = await prisma.productSku.findUnique({ where: { id: skuId } });
      if (!sku || sku.productId !== productId) throw new Error('SKU不存在');
      if (sku.stock < quantity) throw new Error('库存不足');
    } else {
      if (product.stock < quantity) throw new Error('库存不足');
    }

    const existing = await prisma.cart.findFirst({
      where: { userId, productId, skuId: skuId ?? null }
    });

    if (existing) {
      return prisma.cart.update({
        where: { id: existing.id },
        data: { quantity: existing.quantity + quantity }
      });
    } else {
      return prisma.cart.create({
        data: { userId, productId, skuId, quantity, selected: true }
      });
    }
  },

  async updateQuantity(id: number, userId: number, quantity: number) {
    // 1. 先用 findFirst 确认这条购物车记录属于该用户
    const cart = await prisma.cart.findFirst({
      where: { id, userId }
    });
    if (!cart) throw new Error('购物车记录不存在');

    if (quantity === 0) {
      // 2. 然后用主键删除
      await prisma.cart.delete({ where: { id } });
      return null;
    }
    // 2. 然后用主键更新
    return prisma.cart.update({
      where: { id },
      data: { quantity }
    });
  },

  async remove(id: number, userId: number) {
    // 1. 先用 findFirst 确认这条购物车记录属于该用户
    const cart = await prisma.cart.findFirst({
      where: { id, userId }
    });
    if (!cart) throw new Error('购物车记录不存在');

    // 2. 然后用主键删除
    return prisma.cart.delete({ where: { id } });
  },

  async toggleSelect(id: number, userId: number, selected: boolean) {
    // 1. 先用 findFirst 确认这条购物车记录属于该用户
    const cart = await prisma.cart.findFirst({
      where: { id, userId }
    });
    if (!cart) throw new Error('购物车记录不存在');

    // 2. 然后用主键更新
    return prisma.cart.update({
      where: { id },
      data: { selected }
    });
  },

  async selectAll(userId: number, selected: boolean) {
    return prisma.cart.updateMany({
      where: { userId },
      data: { selected }
    });
  },

  async clearSelected(userId: number) {
    return prisma.cart.deleteMany({
      where: { userId, selected: true }
    });
  }
};
