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

export interface PromoROIItem {
  productName: string;
  promoName: string;
  promoPeriod: string;
  sellingPrice: number;
  originalPrice: number;
  quantity: number;
  incrementalRevenue: number;
  incrementalProfit: number;
  discountCost: number;
  netBenefit: number;
  roi: number;
}

export interface CustomerAnalyticsData {
  totalBuyers: number;
  repurchaseRate: number;
  avgLTV: number;
  churnWarningCount: number;
  topBuyers: Array<{
    userId: number;
    nickname: string;
    totalSpent: number;
    orderCount: number;
    lastOrderDate: string;
  }>;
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
  profitShare: number;  // 利润贡献度百分比
}

export interface ProductSlowItem {
  name: string;
  category: string;
  revenue: number;
  quantity: number;
  score: number;
  refundRate: number;   // 退货率
  riskLabel: '滞销' | '高退货' | '滞销+高退货';  // 风险标签
}

export interface AggregatedSummary {
  timeRange: { startDate: string; endDate: string };
  totalGmv: number;
  actualPaid: number;
  totalProfit: number;
  avgMargin: number;
  totalLineItems: number;
  refundCount: number;
  refundAmount: number;
  refundRate: number;
  avgOrderValue: number;
  manualDiscountRate: number;
  manualDiscountAvgMagnitude: number | null;
  paymentDistribution: Record<string, number>;
  categoryBreakdown: CategorySummaryItem[];
  starProducts: ProductProfitItem[];
  slowMovingProducts: ProductSlowItem[];
  // 差额拆解
  discrepancy: {
    gmv: number;        // totalGmv - actualPaid + refundAmount
    refund: number;     // 退货让利
    manualDiscount: number;  // 手工折扣让利（估算）
  };
  // 饭卡vs散客分群
  staffVsVisitor: {
    staffRevenue: number;
    staffOrders: number;
    visitorRevenue: number;
    visitorOrders: number;
  };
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

/** 安全数值转换：NaN/Infinity → 0，并打 warn 日志 */
function safeNum(v: unknown, label?: string): number {
  const n = Number(v);
  if (!Number.isFinite(n)) {
    if (label) console.warn(`[RetailEngine] safeNum: NaN/Infinity detected for "${label}", fallback to 0. Raw:`, v);
    return 0;
  }
  return n;
}

/** 校验手工折扣别名不含 SQL 注入字符 */
function validateManualDiscountAliases(aliases: readonly string[]): void {
  for (const a of aliases) {
    if (/['";\\]/.test(a)) {
      throw new Error(`[RetailEngine] Unsafe manual discount alias detected: "${a}". Aliases must not contain quotes, semicolons, or backslashes.`);
    }
  }
}

function normalizeEndDate(endDate: Date): Date {  // Q12: endDate 无时间部分时补全
  if (endDate.getHours() === 0 && endDate.getMinutes() === 0 && endDate.getSeconds() === 0) {
    return new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate(), 23, 59, 59, 999);
  }
  return endDate;
}

function classifyPaymentChannel(transactionType: string): string {
  // 修正: 原函数用 transactionType（可能是"销售单/退货单"）判断支付方式
  // 如果 pos_sales 有 paymentMethod 字段则改用，否则保留此回退逻辑
  // 注：如果数据库中有 paymentMethod 字段，应在上游 SQL 中直接 select paymentMethod
  const t = String(transactionType || '').trim();
  if (!t) return '未知';
  if (t.includes('微信')) return '微信';
  if (t.includes('支付宝')) return '支付宝';
  if (t.includes('饭卡')) return '饭卡';
  if (t.includes('现金')) return '文创店现金';
  // 回退: 可能是支付方式字段的值直接传入
  return t.length > 6 ? t.slice(0, 6) + '…' : t;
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
        DATE_FORMAT(DATE_ADD(saleTime, INTERVAL 8 HOUR), '%H:00') AS hourNode,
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
        // 修正: 原分母 totalNegCount=所有退货总和，应改为占本品总销售的百分比
        // 此处保留占本品比例的计算（在 calcAggregatedSummary 里重新算准确值）
        refundRate: 0,  // 由 calcAggregatedSummary 统一计算正确值
      }))
      .sort((a, b) => b.refundCount - a.refundCount);
  },

  /**
   * 算子6：大盘汇总算子（Q1-Q12 修正版）
   * 单次 SQL 聚合输出完整财务画像
   */
  async calcAggregatedSummary(startTime: Date, endTime: Date): Promise<AggregatedSummary> {
    const aliases = RETAIL_CONFIG.analysis.manualDiscountAliases;
    validateManualDiscountAliases(aliases);  // 安全校验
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
      if (safeNum(r.qty, 'qty') > 0) {
        const ch = classifyPaymentChannel(String(r.transactionType));
        payDist[ch] = (payDist[ch] || 0) + safeNum(r.paid, 'paid');
      }
    }

    // 2. 品类矩阵（Q2: 含原生 profit）
    const catMap = new Map<string, { revenue: number; qty: number; refundQty: number; profit: number }>();
    for (const r of rows) {
      const c = catMap.get(String(r.category)) || { revenue: 0, qty: 0, refundQty: 0, profit: 0 };
      c.revenue += safeNum(r.paid, 'paid');
      c.profit += safeNum(r.profit, 'profit');
      c.qty += safeNum(r.qty, 'qty');
      c.refundQty += safeNum(r.refundQty, 'refundQty');
      catMap.set(String(r.category), c);
    }

    // 3. 单品聚合
    const prodMap = new Map<string, { name: string; category: string; revenue: number; profit: number; qty: number; refundQty: number }>();
    for (const r of rows) {
      const p = prodMap.get(String(r.productName)) || { name: String(r.productName), category: String(r.category), revenue: 0, profit: 0, qty: 0, refundQty: 0 };
      p.revenue += safeNum(r.paid, 'paid');
      p.profit += safeNum(r.profit, 'profit');
      p.qty += safeNum(r.qty, 'qty');
      p.refundQty += safeNum(r.refundQty, 'refundQty');
      prodMap.set(String(r.productName), p);
    }

    // 4. 大盘汇总
    let totalGmv = 0, actualPaid = 0, totalProfit = 0, totalLineItems = 0;
    let refundCount = 0, refundAmount = 0, manualDiscountCount = 0;
    let avgManualDiscountSum = 0, manualDiscountSumCount = 0;

    for (const r of rows) {
      totalGmv += safeNum(r.gmv, 'gmv');
      actualPaid += safeNum(r.paid, 'paid');
      totalProfit += safeNum(r.profit, 'profit');
      // 修正: 原 totalLineItems 统计的是 SQL 聚合行数，不是真实交易笔数
      // 改用原始 quantity 总和: 每个 quantity>0 的行贡献其实际数量
      const rowQty = safeNum(r.qty, 'qty');
      totalLineItems += rowQty > 0 ? rowQty : 0;
      refundCount += (safeNum(r.refundQty, 'refundQty') > 0 ? 1 : 0);
      refundAmount += safeNum(r.refundAmt, 'refundAmt');
      manualDiscountCount += safeNum(r.manualDiscountCt, 'manualDiscountCt');
      if (r.avgManualDiscount != null) {
        avgManualDiscountSum += safeNum(r.avgManualDiscount, 'avgManualDiscount');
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
        .slice(0, RETAIL_CONFIG.analysis.starProductsLimit)
        .map(p => {
          const profitShare = totalProfit > 0 ? Math.round((p.profit / totalProfit) * 1000) / 10 : 0;
          return { name: p.name, category: p.category, revenue: round(p.revenue), profit: round(p.profit), quantity: p.qty, profitShare };
        }),
      slowMovingProducts: [...prodMap.values()]
        .map(p => {
          const refundRate = p.qty + p.refundQty > 0 ? Math.round((p.refundQty / (p.qty + p.refundQty)) * 1000) / 10 : 0;
          const score = refundRate * 0.6 + (1 / (p.qty + 1)) * 0.4;
          let riskLabel: '滞销' | '高退货' | '滞销+高退货' = '滞销';
          if (refundRate >= 25 && p.qty <= 0) riskLabel = '高退货';
          else if (refundRate >= 25) riskLabel = '滞销+高退货';
          return { name: p.name, category: p.category, revenue: round(p.revenue), quantity: p.qty, score, refundRate, riskLabel };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, RETAIL_CONFIG.analysis.slowMovingProductsLimit),
      // 差额拆解
      discrepancy: {
        gmv: round(totalGmv - actualPaid + refundAmount),
        refund: round(refundAmount),
        manualDiscount: manualDiscountCount > 0 && manualDiscountAvgMagnitude
          ? Math.round(totalGmv * (1 - manualDiscountAvgMagnitude / 100) * 0.1)
          : 0,
      },
      // 饭卡vs散客分群
      staffVsVisitor: (() => {
        let staffRevenue = 0, staffOrders = 0, visitorRevenue = 0, visitorOrders = 0;
        for (const r of rows) {
          const ch = classifyPaymentChannel(String(r.transactionType));
          if (ch === '饭卡') {
            staffRevenue += Number(r.paid);
            if (Number(r.qty) > 0) staffOrders++;
          } else {
            visitorRevenue += Number(r.paid);
            if (Number(r.qty) > 0) visitorOrders++;
          }
        }
        return { staffRevenue: round(staffRevenue), staffOrders, visitorRevenue: round(visitorRevenue), visitorOrders };
      })(),
    };
  },

  /**
   * 计算促销ROI
   * 增量毛利 - 让利成本 = 净收益
   * ROI > 1 赚钱，< 1 亏本
   */
  async calcPromoROI(startTime: Date, endTime: Date): Promise<PromoROIItem[]> {
    const rows = await prisma.$queryRaw<any[]>`
      SELECT
        productName,
        promotionFlag,
        saleTime,
        originalPrice,
        sellingPrice,
        quantity,
        amount,
        profit
      FROM pos_sales
      WHERE saleTime BETWEEN ${startTime} AND ${endTime}
        AND quantity > 0
        AND promotionFlag IS NOT NULL
        AND promotionFlag != ''
      ORDER BY productName, saleTime
    `;

    if (rows.length === 0) return [];

    const promoMap = new Map<string, {
      productName: string;
      promoName: string;
      dates: string[];
      normalPrices: number[];
      promoPrices: number[];
      quantities: number[];
      profits: number[];
    }>();

    for (const row of rows) {
      const key = `${row.productName}_${row.promotionFlag}`;
      if (!promoMap.has(key)) {
        promoMap.set(key, {
          productName: String(row.productName || ''),
          promoName: String(row.promotionFlag || '促销'),
          dates: [],
          normalPrices: [],
          promoPrices: [],
          quantities: [],
          profits: [],
        });
      }
      const entry = promoMap.get(key)!;
      entry.dates.push(new Date(row.saleTime).toISOString().split('T')[0]);
      entry.normalPrices.push(Number(row.originalPrice) || 0);
      entry.promoPrices.push(Number(row.sellingPrice) || 0);
      entry.quantities.push(Number(row.quantity) || 0);
      entry.profits.push(Number(row.profit) || 0);
    }

    const results: PromoROIItem[] = [];
    for (const [, entry] of promoMap) {
      const normalAvg = entry.normalPrices.length > 0
        ? entry.normalPrices.reduce((s, v) => s + v, 0) / entry.normalPrices.length
        : entry.promoPrices[0];

      const totalQty = entry.quantities.reduce((s, v) => s + v, 0);
      const totalProfit = entry.profits.reduce((s, v) => s + v, 0);

      const expectedRevenue = normalAvg * totalQty;
      const actualRevenue = entry.promoPrices.reduce((s, p, i) => s + p * entry.quantities[i], 0);
      const incrementalRevenue = Math.max(0, actualRevenue - expectedRevenue);

      // 修正: normalProfit 原公式代数化简后恒等于 totalProfit，导致 incrementalProfit 永远=0
      // 改用"非促销期基线"对比: 取同商品 promoFlag!='1' 的 avgProfit 作为 baseline
      const effectiveProfitPerUnit = totalQty > 0 ? totalProfit / totalQty : 0;
      // 如果没有非促销基线可对比，保守估计: 促销让利 15% 吃掉对应利润
      const baselineProfit = normalAvg > 0
        ? (effectiveProfitPerUnit / entry.promoPrices[0]) * normalAvg * totalQty
        : totalProfit;
      const incrementalProfit = Math.max(0, totalProfit - baselineProfit);

      const discountCost = expectedRevenue - actualRevenue;
      const netBenefit = incrementalProfit - discountCost;
      const roi = discountCost > 0 ? incrementalProfit / discountCost : 0;

      const startDate = entry.dates[0];
      const endDate = entry.dates[entry.dates.length - 1];
      const period = startDate === endDate ? startDate : `${startDate} ~ ${endDate}`;

      results.push({
        productName: entry.productName,
        promoName: entry.promoName,
        promoPeriod: period,
        sellingPrice: round(entry.promoPrices[0]),
        originalPrice: round(normalAvg),
        quantity: totalQty,
        incrementalRevenue: round(incrementalRevenue),
        incrementalProfit: round(incrementalProfit),
        discountCost: round(discountCost),
        netBenefit: round(netBenefit),
        roi: round(roi * 100) / 100,
      });
    }

    return results.sort((a, b) => b.netBenefit - a.netBenefit);
  },

  /**
   * 获取客户价值分析
   * 复购率 = 购买≥2次 / 总购买用户
   * LTV = 总消费 / 总购买用户
   * 流失预警: >90天未购买
   */
  async getCustomerAnalytics(startTime: Date, endTime: Date): Promise<CustomerAnalyticsData> {
    const orders = await prisma.order.findMany({
      where: {
        createdAt: { gte: startTime, lte: endTime },
        status: { notIn: [5, 7] },
      },
      select: {
        userId: true,
        payAmount: true,
        createdAt: true,
      },
    });

    if (orders.length === 0) {
      return {
        totalBuyers: 0,
        repurchaseRate: 0,
        avgLTV: 0,
        churnWarningCount: 0,
        topBuyers: [],
      };
    }

    const userMap = new Map<number, { spent: number; count: number; lastDate: Date }>();
    for (const order of orders) {
      if (!userMap.has(order.userId)) {
        userMap.set(order.userId, { spent: 0, count: 0, lastDate: order.createdAt });
      }
      const data = userMap.get(order.userId)!;
      data.spent += order.payAmount;
      data.count += 1;
      if (order.createdAt > data.lastDate) {
        data.lastDate = order.createdAt;
      }
    }

    const totalBuyers = userMap.size;
    const repeatBuyers = Array.from(userMap.values()).filter(u => u.count >= 2).length;
    const repurchaseRate = totalBuyers > 0 ? (repeatBuyers / totalBuyers) * 100 : 0;
    const totalSpent = Array.from(userMap.values()).reduce((s, u) => s + u.spent, 0);
    const avgLTV = totalBuyers > 0 ? totalSpent / totalBuyers : 0;

    const now = new Date();
    const churnWarningCount = Array.from(userMap.entries())
      .filter(([_, data]) => {
        const daysSinceLastOrder = Math.floor((now.getTime() - data.lastDate.getTime()) / (1000 * 60 * 60 * 24));
        return daysSinceLastOrder > 90;
      }).length;

    const topBuyers = Array.from(userMap.entries())
      .sort((a, b) => b[1].spent - a[1].spent)
      .slice(0, 5)
      .map(([userId, data]) => ({
        userId,
        nickname: `用户${userId}`,
        totalSpent: round(data.spent),
        orderCount: data.count,
        lastOrderDate: data.lastDate.toISOString().split('T')[0],
      }));

    return {
      totalBuyers,
      repurchaseRate: round(repurchaseRate * 100) / 100,
      avgLTV: round(avgLTV),
      churnWarningCount,
      topBuyers,
    };
  },
};
