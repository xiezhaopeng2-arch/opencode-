import { prisma } from '../utils/prisma';

/* ===== 类型定义 ===== */

export interface ABCItem {
  productName: string;
  category: string;
  revenue: number;
  profit: number;
  margin: number;
  quantity: number;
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

export interface CompressedMatrix {
  startTime: Date;
  endTime: Date;
  abcMatrix: ABCItem[];
  trafficPattern: TrafficNode[];
  promoElasticity: PromoElasticityItem[];
  basketCorrelation: BasketCorrelation[];
  refundAlerts: RefundAlert[];
  generatedAt: string;
}

/* ===== 核心聚合服务 ===== */

export const retailEngine = {

  /**
   * 获取完整压缩分析矩阵
   * 所有聚合在 Prisma 层完成，控制 Token 消耗
   */
  async getCompressedMatrix(startTime: Date, endTime: Date): Promise<CompressedMatrix> {
    const [abcMatrix, trafficPattern, promoElasticity, basketCorrelation, refundAlerts] =
      await Promise.all([
        this.calcABCMatrix(startTime, endTime),
        this.calcTrafficPattern(startTime, endTime),
        this.calcPromoElasticity(startTime, endTime),
        this.calcBasketCorrelation(startTime, endTime),
        this.calcRefundAlerts(startTime, endTime),
      ]);

    return {
      startTime,
      endTime,
      abcMatrix,
      trafficPattern,
      promoElasticity,
      basketCorrelation,
      refundAlerts,
      generatedAt: new Date().toISOString(),
    };
  },

  /**
   * 算子1：ABC品类盈利矩阵
   * 按累计销售额占比分类：前30%→A类、30%-70%→B类、后30%→C类
   */
  async calcABCMatrix(startTime: Date, endTime: Date): Promise<ABCItem[]> {
    const raw = await prisma.posSale.groupBy({
      by: ['category', 'productName'],
      where: { saleTime: { gte: startTime, lte: endTime } },
      _sum: { amount: true, profit: true, quantity: true },
    });

    const totalRevenue = raw.reduce((s, i) => s + Number(i._sum.amount || 0), 0);

    // 按销售额降序排列，计算累计占比
    const sorted = [...raw].sort(
      (a, b) => Number(b._sum.amount || 0) - Number(a._sum.amount || 0)
    );

    let accumulated = 0;
    return sorted.map(item => {
      const revenue = Number(item._sum.amount || 0);
      const profit = Number(item._sum.profit || 0);
      const quantity = Number(item._sum.quantity || 0);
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
};
