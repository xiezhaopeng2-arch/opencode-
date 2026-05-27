import { prisma } from '../utils/prisma';
import { PaymentStatus } from '@prisma/client';

export interface BaselineAggregationInput {
  startDate: Date;
  endDate: Date;
  description?: string;
}

export interface CategoryStat {
  name: string;
  revenue: number;
  profit: number;
  orderCount: number;
  avgPrice: number;
  profitRate: number;
}

export interface ProductStat {
  productId: number;
  productName: string;
  categoryName: string;
  revenue: number;
  quantity: number;
  avgPrice: number;
}

export interface BaselineAggregationOutput {
  totalRevenue: number;
  totalCost: number;
  totalProfit: number;
  totalOrders: number;
  avgOrderValue: number;
  averageMargin: number;
  categoryStats: CategoryStat[];
  productStats: ProductStat[];
}

function formatVersion(start: Date, end: Date): string {
  const s = start.toISOString().slice(0, 10);
  const e = end.toISOString().slice(0, 10);
  return `Baseline_${s}_${e}`;
}

export async function aggregateBaseline(
  input: BaselineAggregationInput,
): Promise<{ id: string; version: string }> {
  const { startDate, endDate, description } = input;
  const version = formatVersion(startDate, endDate);

  const existing = await prisma.simBaseline.findUnique({ where: { version } });
  if (existing) {
    return { id: existing.id, version: existing.version };
  }

  await prisma.simBaseline.updateMany({
    where: { isActive: true },
    data: { isActive: false },
  });

  const orders = await prisma.order.findMany({
    where: {
      paymentStatus: PaymentStatus.SUCCESS,
      payTime: { gte: startDate, lte: endDate },
    },
    include: {
      items: {
        include: {
          product: { include: { category: true } },
        },
      },
    },
  });

  let totalRevenue = 0;
  const catMap = new Map<string, { revenue: number; profit: number; orderCount: number; totalPrice: number; qty: number }>();
  const prodMap = new Map<string, { revenue: number; quantity: number; totalPrice: number; productName: string; categoryName: string }>();

  for (const order of orders) {
    totalRevenue += order.payAmount;
    for (const item of order.items) {
      const catName = item.product.category.name;
      const e = catMap.get(catName) || { revenue: 0, profit: 0, orderCount: 0, totalPrice: 0, qty: 0 };
      e.revenue += item.totalPrice;
      e.profit += item.totalPrice * 0.4;
      e.orderCount++;
      e.totalPrice += item.totalPrice;
      e.qty += item.quantity;
      catMap.set(catName, e);

      const prodKey = `${item.productId}`;
      const pe = prodMap.get(prodKey) || { revenue: 0, quantity: 0, totalPrice: 0, productName: '', categoryName: '' };
      pe.revenue += item.totalPrice;
      pe.quantity += item.quantity;
      pe.totalPrice += item.totalPrice;
      pe.productName = item.product.name;
      pe.categoryName = catName;
      prodMap.set(prodKey, pe);
    }
  }

  const totalCost = totalRevenue * 0.6;
  const totalProfit = totalRevenue - totalCost;
  const totalOrders = orders.length;
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
  const averageMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;

  const categoryStats: CategoryStat[] = Array.from(catMap.entries())
    .map(([name, v]) => ({
      name,
      revenue: Math.round(v.revenue * 100) / 100,
      profit: Math.round(v.profit * 100) / 100,
      orderCount: v.orderCount,
      avgPrice: v.qty > 0 ? Math.round((v.totalPrice / v.qty) * 100) / 100 : 0,
      profitRate: v.revenue > 0 ? Math.round((v.profit / v.revenue) * 10000) / 100 : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);

  const productStats: ProductStat[] = Array.from(prodMap.entries())
    .map(([key, v]) => {
      const [prodIdStr] = key.split('_');
      const prodId = parseInt(prodIdStr);
      return {
        productId: prodId,
        productName: v.productName,
        categoryName: v.categoryName,
        revenue: Math.round(v.revenue * 100) / 100,
        quantity: v.quantity,
        avgPrice: v.quantity > 0 ? Math.round((v.totalPrice / v.quantity) * 100) / 100 : 0,
      };
    })
    .sort((a, b) => b.revenue - a.revenue);

  const baseline = await prisma.simBaseline.create({
    data: {
      version,
      description: description || `${startDate.toISOString().slice(0, 10)} ~ ${endDate.toISOString().slice(0, 10)}`,
      startDate,
      endDate,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalCost: Math.round(totalCost * 100) / 100,
      totalProfit: Math.round(totalProfit * 100) / 100,
      totalOrders,
      avgOrderValue: Math.round(avgOrderValue * 100) / 100,
      averageMargin: Math.round(averageMargin * 100) / 100,
      categoryStats: categoryStats as any,
      productStats: productStats as any,
      isActive: true,
    },
  });

  return { id: baseline.id, version: baseline.version };
}

export async function getAllBaselines(): Promise<any[]> {
  return prisma.simBaseline.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      version: true,
      description: true,
      startDate: true,
      endDate: true,
      totalRevenue: true,
      totalOrders: true,
      avgOrderValue: true,
      averageMargin: true,
      isActive: true,
      createdAt: true,
    },
  });
}

export async function getBaselineById(id: string): Promise<any | null> {
  return prisma.simBaseline.findUnique({ where: { id } });
}

export async function setActiveBaseline(id: string): Promise<void> {
  await prisma.simBaseline.updateMany({ where: { isActive: true }, data: { isActive: false } });
  await prisma.simBaseline.update({ where: { id }, data: { isActive: true } });
}

export async function getActiveBaseline(): Promise<any | null> {
  return prisma.simBaseline.findFirst({ where: { isActive: true } });
}
