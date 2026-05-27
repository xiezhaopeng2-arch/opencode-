import { prisma } from '../utils/prisma';
import { RETAIL_CONFIG } from '../config/retail-ai.config';

/* ===== 类型定义 ===== */

export interface ABCItem {
  productName: string;
  category: string;
  revenue: number;
  profit: number;
  margin: number;
  quantity: number;
  avgPrice: number;  // Q18: 平均售价，供降级引擎计算捆绑价
  abcClass: 'A' | 'B' | 'C';
}

export interface TrafficNode {
  paymentMethod: string;
  hourNode: string;
  volume: number;
  count: number;
}

export interface PromoElasticityItem {
  productName: string;
  promoLabel: number; // 0=正常 1=促销
  totalQty: number;
  totalAmount: number;
  avgDiscount: number;
}

export interface BasketCorrelation {
  category: string;
  coOccurrence: string[];
  bundleScore: number;
}

export interface RefundAlert {
  productName: string;
  refundCount: number;
  refundRate: number;
}

export interface CategorySummaryItem {
  category: string;
  revenue: number;
  quantity: number;
  profit: number;   // Q2: 原生 profit 字段
  margin: number;  // Q2: profit / revenue * 100
  returnRate: number;
}

export interface ProductProfitItem {
  name: string;
  category: string;
  revenue: number;
  profit: number;
  quantity: number;
}

export interface ProductSlowItem {
  name: string;
  category: string;
  revenue: number;
  quantity: number;
  score: number;  // Q4: 多维评分
}

export interface AggregatedSummary {
  timeRange: { startDate: string; endDate: string };
  totalGmv: number;
  actualPaid: number;
  totalProfit: number;
  avgMargin: number;
  totalLineItems: number;  // Q1: 有效销售条目数（近似订单数）
  refundCount: number;
  refundAmount: number;
  refundRate: number;
  avgOrderValue: number;
  manualDiscountRate: number;
  manualDiscountAvgMagnitude: number | null;  // Q10: 平均折扣力度(%)，100=无折扣
  paymentDistribution: Record<string, number>;  // Q3: 按金额统计
  categoryBreakdown: CategorySummaryItem[];
  starProducts: ProductProfitItem[];
  slowMovingProducts: ProductSlowItem[];
}

export interface CompressedMatrix {
  startTime: Date;
  endTime: Date;
  abcMatrix: ABCItem[];
  trafficPattern: TrafficNode[];
  promoElasticity: PromoElasticityItem[];
  basketCorrelation: BasketCorrelation[];
  refundAlerts: RefundAlert[];
  summary?: AggregatedSummary;  // ★ 新增：第6算子输出
  generatedAt: string;
}

/* ===== 辅助函数 ===== */

function round(v: number): number {
  return Math.round(v * 100) / 100;
}

function normalizeEndDate(endDate: Date): Date {  // Q12: endDate 无时间部分时补全
  if (endDate.getHours() === 0 && endDate.getMinutes() === 0 && endDate.getSeconds() === 0) {
    return new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate(), 23, 59, 59, 999);
  }
  return endDate;
}

function classifyPaymentChannel(transactionType: string): string {  // Q3
  const t = transactionType.trim();
  if (t.includes('微信')) return '微信';
  if (t.includes('支付宝')) return '支付宝';
  if (t.includes('饭卡')) return '饭卡';
  if (t.includes('现金')) return '文创店现金';
  return '其他';
}

/* ===== 核心聚合服务 ===== */

export const retailEngine = {

  /**
   * 获取完整压缩分析矩阵
   * 所有聚合在 Prisma 层完成，控制 Token 消耗
   */
  async getCompressedMatrix(startTime: Date, endTime: Date): Promise<CompressedMatrix> {
    const [abcMatrix, trafficPattern, promoElasticity, basketCorrelation, refundAlerts, summary] =
      await Promise.all([
        this.calcABCMatrix(startTime, endTime),
        this.calcTrafficPattern(startTime, endTime),
        this.calcPromoElasticity(startTime, endTime),
        this.calcBasketCorrelation(startTime, endTime),
        this.calcRefundAlerts(startTime, endTime),
        this.calcAggregatedSummary(startTime, endTime),  // ★ 新增第6算子
      ]);

    return {
      startTime,
      endTime,
      abcMatrix,
      trafficPattern,
      promoElasticity,
      basketCorrelation,
      refundAlerts,
      summary,  // ★ 新增
      generatedAt: new Date().toISOString(),
    };
  },

  /**
   * 算子1：ABC品类盈利矩阵
   * 按累计销售额占比分类：前30%→A类、30%-70%→B类、后30%→C类
   */
  async calcABCMatrix(startTime: Date, endTime: Date): Promise<ABCItem[]> {
    const raw: any[] = await prisma.$queryRaw`
      SELECT
        category,
        productName,
        SUM(amount) AS revenue,
        SUM(profit) AS profit,
        SUM(quantity) AS quantity,
        ROUND(SUM(amount) / NULLIF(SUM(quantity), 0), 2) AS avgPrice
      FROM pos_sales
      WHERE saleTime BETWEEN ${startTime} AND ${endTime}
        AND quantity > 0
      GROUP BY category, productName
      ORDER BY revenue DESC
    `;

    const totalRevenue = raw.reduce((s, i) => s + Number(i.revenue || 0), 0);

    let accumulated = 0;
    return raw.map(item => {
      const revenue = Number(item.revenue || 0);
      const profit = Number(item.profit || 0);
      const quantity = Number(item.quantity || 0);
      accumulated += revenue;
      const ratio = totalRevenue > 0 ? accumulated / totalRevenue : 0;

      let abcClass: 'A' | 'B' | 'C';
      if (ratio <= 0.3) abcClass = 'A';
      else if (ratio <= 0.7) abcClass = 'B';
      else abcClass = 'C';

      return {
        productName: item.productName,
        category: item.category,
        revenue,
        profit,
        margin: revenue > 0 ? (profit / revenue) * 100 : 0,
        quantity,
        avgPrice: Number(item.avgPrice || 0),  // Q18
        abcClass,
      };
    });
  },

  /**
   * 算子2：时段-支付媒介交叉流量矩阵
   * 使用原生 SQL 按小时汇聚，发现客流时间窗特性
   */
  async calcTrafficPattern(startTime: Date, endTime: Date): Promise<TrafficNode[]> {
    const raw: any[] = await prisma.$queryRaw`
      SELECT 
        transactionType AS paymentMethod,
        DATE_FORMAT(saleTime, '%H:00') AS hourNode,
        SUM(amount) AS volume,
        COUNT(id) AS count
      FROM pos_sales
      WHERE saleTime BETWEEN ${startTime} AND ${endTime}
      GROUP BY transactionType, hourNode
      ORDER BY hourNode ASC
    `;

    return raw.map(t => ({
      paymentMethod: String(t.paymentMethod),
      hourNode: String(t.hourNode),
      volume: Number(t.volume),
      count: Number(t.count),
    }));
  },

  /**
   * 算子3：促销标识下的价格敏感度聚合
   * 对比同一单品在正常/促销状态的销售数量变动
   */
  async calcPromoElasticity(startTime: Date, endTime: Date): Promise<PromoElasticityItem[]> {
    const raw = await prisma.posSale.groupBy({
      by: ['productName', 'promotionFlag'],
      where: { saleTime: { gte: startTime, lte: endTime } },
      _sum: { quantity: true, amount: true },
      _avg: { discountPercent: true },
    });

    return raw.map(item => ({
      productName: item.productName,
      promoLabel: item.promotionFlag && item.promotionFlag !== '0' ? 1 : 0,
      totalQty: Number(item._sum.quantity || 0),
      totalAmount: Number(item._sum.amount || 0),
      avgDiscount: Number(item._avg.discountPercent || 0),
    }));
  },

  /**
   * 算子4：购物篮连带率分析
   * 按交易时间+支付媒介分组，计算品类共现次数
   */
  async calcBasketCorrelation(startTime: Date, endTime: Date): Promise<BasketCorrelation[]> {
    const sales = await prisma.posSale.findMany({
      where: { saleTime: { gte: startTime, lte: endTime } },
      select: { category: true, transactionType: true, saleTime: true },
      take: 5000, // 采样上限，防止内存溢出
    });

    // 按 (transactionType + 时间窗) 分组识别同一购物篮
    const basketMap = new Map<string, string[]>();
    for (const sale of sales) {
      const timeKey = Math.floor(sale.saleTime.getTime() / 60000).toString();
      const key = `${sale.transactionType}_${timeKey}`;
      if (!basketMap.has(key)) basketMap.set(key, []);
      basketMap.get(key)!.push(sale.category);
    }

    // 计算品类共现次数
    const coOccurMap = new Map<string, Map<string, number>>();
    for (const [, categories] of basketMap) {
      const uniqueCats = [...new Set(categories)];
      for (let i = 0; i < uniqueCats.length; i++) {
        for (let j = i + 1; j < uniqueCats.length; j++) {
          if (!coOccurMap.has(uniqueCats[i])) coOccurMap.set(uniqueCats[i], new Map());
          coOccurMap.get(uniqueCats[i])!.set(
            uniqueCats[j],
            (coOccurMap.get(uniqueCats[i])!.get(uniqueCats[j]) || 0) + 1
          );
        }
      }
    }

    return Array.from(coOccurMap.entries())
      .map(([cat, others]) => {
        const sorted = [...others.entries()].sort((a, b) => b[1] - a[1]);
        return {
          category: cat,
          coOccurrence: sorted.slice(0, 3).map(([c]) => c),
          bundleScore: sorted[0]?.[1] || 0,
        };
      })
      .filter(item => item.coOccurrence.length > 0);
  },

  /**
   * 算子5：高频退货预警（供应链熔断判据）
   * 筛选 quantity<0 且次数>=3 的商品
   */
  async calcRefundAlerts(startTime: Date, endTime: Date): Promise<RefundAlert[]> {
    const negSales = await prisma.posSale.groupBy({
      by: ['productName'],
      where: {
        saleTime: { gte: startTime, lte: endTime },
        quantity: { lt: 0 },
      },
      _sum: { quantity: true },
      _count: { id: true },
    });

    const totalNegCount = negSales.reduce((s, i) => s + Number(i._count.id || 0), 0);

    return negSales
      .filter(item => Number(item._count.id || 0) >= 3)
      .map(item => ({
        productName: item.productName,
        refundCount: Math.abs(Number(item._sum.quantity || 0)),
        refundRate: totalNegCount > 0 ? Number(item._count.id || 0) / totalNegCount : 0,
      }))
      .sort((a, b) => b.refundCount - a.refundCount);
  },

  /**
   * 算子6：大盘汇总算子（Q1-Q12 修正版）
   * 单次 SQL 聚合输出完整财务画像
   */
  async calcAggregatedSummary(startTime: Date, endTime: Date): Promise<AggregatedSummary> {
    const aliases = RETAIL_CONFIG.analysis.manualDiscountAliases;
    const likeClauses = aliases.map(a => `promotionFlag LIKE '%${a}%'`).join(' OR ');
    const normalizedEnd = normalizeEndDate(endTime);  // Q12

    const rows: any[] = await prisma.$queryRaw`
      SELECT
        transactionType,
        category,
        productName,
        SUM(CASE WHEN quantity > 0 THEN originalPrice * quantity ELSE 0 END) AS gmv,
        SUM(CASE WHEN quantity > 0 THEN amount ELSE 0 END) AS paid,
        SUM(CASE WHEN quantity > 0 THEN profit ELSE 0 END) AS profit,
        SUM(CASE WHEN quantity > 0 THEN quantity ELSE 0 END) AS qty,
        SUM(CASE WHEN quantity < 0 THEN ABS(quantity) ELSE 0 END) AS refundQty,
        SUM(CASE WHEN quantity < 0 THEN ABS(amount) ELSE 0 END) AS refundAmt,
        SUM(CASE WHEN (${likeClauses}) AND quantity > 0 THEN 1 ELSE 0 END) AS manualDiscountCt,
        AVG(CASE WHEN (${likeClauses}) AND quantity > 0 THEN discountPercent ELSE NULL END) AS avgManualDiscount
      FROM pos_sales
      WHERE saleTime BETWEEN ${startTime} AND ${normalizedEnd}
      GROUP BY transactionType, category, productName
    `;

    // 1. 支付分布（Q3: 按金额）
    const payDist: Record<string, number> = {};
    for (const r of rows) {
      if (Number(r.qty) > 0) {
        const ch = classifyPaymentChannel(String(r.transactionType));
        payDist[ch] = (payDist[ch] || 0) + Number(r.paid);
      }
    }

    // 2. 品类矩阵（Q2: 含原生 profit）
    const catMap = new Map<string, { revenue: number; qty: number; refundQty: number; profit: number }>();
    for (const r of rows) {
      const c = catMap.get(String(r.category)) || { revenue: 0, qty: 0, refundQty: 0, profit: 0 };
      c.revenue += Number(r.paid);
      c.profit += Number(r.profit);
      c.qty += Number(r.qty);
      c.refundQty += Number(r.refundQty);
      catMap.set(String(r.category), c);
    }

    // 3. 单品聚合
    const prodMap = new Map<string, { name: string; category: string; revenue: number; profit: number; qty: number; refundQty: number }>();
    for (const r of rows) {
      const p = prodMap.get(String(r.productName)) || { name: String(r.productName), category: String(r.category), revenue: 0, profit: 0, qty: 0, refundQty: 0 };
      p.revenue += Number(r.paid);
      p.profit += Number(r.profit);
      p.qty += Number(r.qty);
      p.refundQty += Number(r.refundQty);
      prodMap.set(String(r.productName), p);
    }

    // 4. 大盘汇总
    let totalGmv = 0, actualPaid = 0, totalProfit = 0, totalLineItems = 0;
    let refundCount = 0, refundAmount = 0, manualDiscountCount = 0;
    let avgManualDiscountSum = 0, manualDiscountSumCount = 0;

    for (const r of rows) {
      totalGmv += Number(r.gmv);
      actualPaid += Number(r.paid);
      totalProfit += Number(r.profit);
      totalLineItems += (Number(r.qty) > 0 ? 1 : 0);
      refundCount += (Number(r.refundQty) > 0 ? 1 : 0);
      refundAmount += Number(r.refundAmt);
      manualDiscountCount += Number(r.manualDiscountCt);
      if (r.avgManualDiscount != null) {
        avgManualDiscountSum += Number(r.avgManualDiscount);
        manualDiscountSumCount++;
      }
    }
    const manualDiscountAvgMagnitude = manualDiscountSumCount > 0
      ? Math.round(avgManualDiscountSum / manualDiscountSumCount)
      : null;  // Q10

    return {
      timeRange: { startDate: startTime.toISOString(), endDate: endTime.toISOString() },
      totalGmv: round(totalGmv),
      actualPaid: round(actualPaid),
      totalProfit: round(totalProfit),
      avgMargin: actualPaid > 0 ? round((totalProfit / actualPaid) * 100) : 0,
      totalLineItems,  // Q1
      refundCount,
      refundAmount: round(refundAmount),
      refundRate: totalLineItems + refundCount > 0 ? round((refundCount / (totalLineItems + refundCount)) * 100) : 0,
      avgOrderValue: totalLineItems > 0 ? round(actualPaid / totalLineItems) : 0,
      manualDiscountRate: totalLineItems > 0 ? round((manualDiscountCount / totalLineItems) * 100) : 0,
      manualDiscountAvgMagnitude,  // Q10
      paymentDistribution: payDist,  // Q3
      categoryBreakdown: [...catMap.entries()].map(([category, d]) => ({
        category,
        revenue: round(d.revenue),
        quantity: d.qty,
        profit: round(d.profit),  // Q2
        margin: d.revenue > 0 ? round((d.profit / d.revenue) * 100) : 0,  // Q2
        returnRate: d.qty + d.refundQty > 0 ? round((d.refundQty / (d.qty + d.refundQty)) * 100) : 0,
      })),
      starProducts: [...prodMap.values()]
        .sort((a, b) => b.profit - a.profit)
        .slice(0, RETAIL_CONFIG.analysis.starProductsLimit)  // Q7
        .map(p => ({ name: p.name, category: p.category, revenue: round(p.revenue), profit: round(p.profit), quantity: p.qty })),
      slowMovingProducts: [...prodMap.values()]  // Q4: 多维评分
        .map(p => {
          const refundRate = p.qty + p.refundQty > 0 ? p.refundQty / (p.qty + p.refundQty) : 0;
          const score = refundRate * 0.6 + (1 / (p.qty + 1)) * 0.4;
          return { ...p, score };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, RETAIL_CONFIG.analysis.slowMovingProductsLimit)  // Q7
        .map(p => ({ name: p.name, category: p.category, revenue: round(p.revenue), quantity: p.qty, score: p.score })),
    };
  },
};
