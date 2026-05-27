import { prisma } from '../utils/prisma';
import { RETAIL_CONFIG } from '../config/retail-ai.config';

export interface PriceChangeEvent {
  productId: number;
  productName: string;
  categoryName: string;
  oldPrice: number;
  newPrice: number;
  beforeQty: number;
  afterQty: number;
  beforeRevenue: number;
  afterRevenue: number;
}

export function computeAlpha(sampleQty: number): number {
  const { low, mid } = RETAIL_CONFIG.elasticity.sampleQtyThresholds;
  if (sampleQty < low) return 0.2;
  if (sampleQty <= mid) return 0.4;
  return 0.6;
}

export async function identifyPriceChanges(
  startDate: Date,
  endDate: Date,
): Promise<PriceChangeEvent[]> {
  const posSales = await prisma.posSale.findMany({
    where: {
      saleTime: { gte: startDate, lte: endDate },
      transactionType: '销售',
      quantity: { gt: 0 },
    },
    orderBy: { saleTime: 'asc' },
  });

  const priceMap = new Map<string, { price: number; qty: number; revenue: number; date: Date; category: string }>();

  for (const sale of posSales) {
    const key = sale.productName;
    const existing = priceMap.get(key);
    if (existing) {
      existing.qty += sale.quantity;
      existing.revenue += sale.amount;
      if (sale.saleTime < existing.date) {
        existing.date = sale.saleTime;
      }
    } else {
      priceMap.set(key, { price: sale.sellingPrice, qty: sale.quantity, revenue: sale.amount, date: sale.saleTime, category: sale.category });
    }
  }

  const events: PriceChangeEvent[] = [];

  for (const [productName, data] of priceMap.entries()) {
    if (data.qty <= 0) continue;

    const allSales = await prisma.posSale.findMany({
      where: {
        productName,
        transactionType: '销售',
        quantity: { gt: 0 },
        saleTime: { gte: startDate, lte: endDate },
      },
      orderBy: { saleTime: 'asc' },
    });

    if (allSales.length < RETAIL_CONFIG.elasticity.minSampleForCalc) continue;

    const midPoint = Math.floor(allSales.length / 2);
    const beforeSales = allSales.slice(0, midPoint);
    const afterSales = allSales.slice(midPoint);

    if (beforeSales.length === 0 || afterSales.length === 0) continue;

    const avgBeforePrice = beforeSales.reduce((s, i) => s + i.sellingPrice, 0) / beforeSales.length;
    const avgAfterPrice = afterSales.reduce((s, i) => s + i.sellingPrice, 0) / afterSales.length;

    if (Math.abs(avgAfterPrice - avgBeforePrice) / avgBeforePrice < RETAIL_CONFIG.elasticity.priceChangeThreshold) continue;

    const beforeQty = beforeSales.reduce((s, i) => s + i.quantity, 0);
    const afterQty = afterSales.reduce((s, i) => s + i.quantity, 0);

    if (beforeQty === 0 || afterQty === 0) continue;

    events.push({
      productId: 0,
      productName,
      categoryName: data.category,
      oldPrice: Math.round(avgBeforePrice * 100) / 100,
      newPrice: Math.round(avgAfterPrice * 100) / 100,
      beforeQty,
      afterQty,
      beforeRevenue: beforeSales.reduce((s, i) => s + i.amount, 0),
      afterRevenue: afterSales.reduce((s, i) => s + i.amount, 0),
    });
  }

  return events;
}

export function calculateElasticity(event: PriceChangeEvent): number {
  const deltaQ = (event.afterQty - event.beforeQty) / event.beforeQty;
  const deltaP = (event.newPrice - event.oldPrice) / event.oldPrice;
  if (Math.abs(deltaP) < 0.001) return 0;
  return deltaQ / deltaP;
}

export function fuseElasticity(calculated: number, defaultVal: number, alpha: number): number {
  return alpha * calculated + (1 - alpha) * defaultVal;
}

export async function updateCategoryElasticity(
  categoryName: string,
  events: PriceChangeEvent[],
): Promise<{ calculatedElasticity: number; alpha: number; eventCount: number }> {
  const config = await prisma.simCategoryConfig.findUnique({
    where: { categoryName },
  });
  if (!config) {
    return { calculatedElasticity: RETAIL_CONFIG.elasticity.defaultElasticity, alpha: 0, eventCount: 0 };
  }

  const catEvents = events.filter(e => e.categoryName === categoryName);
  if (catEvents.length === 0) {
    return {
      calculatedElasticity: config.defaultElasticity,
      alpha: config.confidenceFactor,
      eventCount: 0,
    };
  }

  const elasticities = catEvents
    .map(e => calculateElasticity(e))
    .filter(e => !isNaN(e) && isFinite(e));
  if (elasticities.length === 0) {
    return {
      calculatedElasticity: config.defaultElasticity,
      alpha: config.confidenceFactor,
      eventCount: 0,
    };
  }

  const rawElasticity = elasticities.reduce((s, e) => s + e, 0) / elasticities.length;
  const totalQty = catEvents.reduce((s, e) => s + e.beforeQty + e.afterQty, 0);
  const alpha = computeAlpha(totalQty);
  const finalElasticity = fuseElasticity(rawElasticity, config.defaultElasticity, alpha);

  await prisma.simCategoryConfig.update({
    where: { categoryName },
    data: {
      calculatedElasticity: Math.round(finalElasticity * 100) / 100,
      confidenceFactor: alpha,
    },
  });

  return {
    calculatedElasticity: Math.round(finalElasticity * 100) / 100,
    alpha,
    eventCount: catEvents.length,
  };
}

export async function runElasticityUpdate(baselineId: string): Promise<Record<string, any>> {
  const baseline = await prisma.simBaseline.findUnique({ where: { id: baselineId } });
  if (!baseline) throw new Error(`Baseline ${baselineId} not found`);

  const events = await identifyPriceChanges(baseline.startDate, baseline.endDate);

  const allCategories = await prisma.simCategoryConfig.findMany({
    where: { isActive: true },
  });

  const results: Record<string, any> = {};
  for (const cat of allCategories) {
    results[cat.categoryName] = await updateCategoryElasticity(cat.categoryName, events);
  }

  return results;
}

export async function getCategoryElasticity(
  categoryName: string,
): Promise<{ defaultElasticity: number; calculatedElasticity: number | null; confidenceFactor: number } | null> {
  const config = await prisma.simCategoryConfig.findUnique({
    where: { categoryName },
  });
  if (!config) return null;
  return {
    defaultElasticity: config.defaultElasticity,
    calculatedElasticity: config.calculatedElasticity,
    confidenceFactor: config.confidenceFactor,
  };
}

export async function getAllCategoryElasticities(): Promise<Array<{
  categoryName: string;
  defaultElasticity: number;
  calculatedElasticity: number | null;
  confidenceFactor: number;
}>> {
  const configs = await prisma.simCategoryConfig.findMany({
    where: { isActive: true },
    orderBy: { categoryName: 'asc' },
  });
  return configs.map(c => ({
    categoryName: c.categoryName,
    defaultElasticity: c.defaultElasticity,
    calculatedElasticity: c.calculatedElasticity,
    confidenceFactor: c.confidenceFactor,
  }));
}
