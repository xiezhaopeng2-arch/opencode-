import { prisma } from '../utils/prisma';

export interface SalesStatData {
  date: Date;
  orderCount: number;
  salesAmount: number;
  avgAmount: number;
  refundCount: number;
  refundAmount: number;
}

export interface UserStatData {
  date: Date;
  totalUsers: number;
  newUsers: number;
  activeUsers: number;
}

export interface ProductStatData {
  date: Date;
  totalProducts: number;
  activeProducts: number;
  totalSales: number;
  lowStockCount: number;
}

export interface SalesDetailItem {
  category: string;
  productName: string;
  unit: string;
  originalPrice: number;
  price: number;
  quantity: number;
  amount: number;
  profit: number;
  profitRate: number;
  discount: number;
  promotionFlag: string;
  payMethod: string;
  createdAt: string;
}

export interface SalesDetailTrend {
  label: string
  sales: number
  orders: number
  ma7?: number
  ma30?: number
}

export interface SalesDetailResponse {
  summary: {
    totalSales: number;
    orderCount: number;
    avgOrderValue: number;
    refundAmount: number;
  };
  trend: SalesDetailTrend[];
  items: SalesDetailItem[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
  };
}

export interface DashboardOverview {
  today: {
    orderCount: number;
    salesAmount: number;
    newUsers: number;
    productCount: number;
    grossMargin?: number;
  };
  yesterday: {
    orderCount: number;
    salesAmount: number;
    newUsers: number;
    productCount: number;
  };
  trends: {
    orderTrend: number;
    salesTrend: number;
    userTrend: number;
    grossMarginTrend: number;
  };
  pendingTasks: {
    pendingPay: number;
    pendingShip: number;
    refunding: number;
    lowStock: number;
  };
  recentOrders: Array<{
    orderNo: string;
    buyer: string;
    amount: number;
    status: number;
  }>;
  movingAvg?: {
    sales: number;
    orders: number;
  };
  targetCompletion?: {
    salesCurrent: number;
    salesTarget: number;
    salesRate: number;
    orderCurrent: number;
    orderTarget: number;
    orderRate: number;
  };
}

export const statService = {
  /**
   * 获取今日统计数据
   */
  async getTodayStats(): Promise<{
    sales: SalesStatData;
    users: UserStatData;
    products: ProductStatData;
  }> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [sales, users, products] = await Promise.all([
      this.getSalesStat(today),
      this.getUserStat(today),
      this.getProductStat(today),
    ]);

    return { sales, users, products };
  },

  /**
   * 获取指定日期的销售统计（数据源：PosSale 表，与零售仪表盘统一口径）
   */
  async getSalesStat(date: Date): Promise<SalesStatData> {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    // 单次 SQL 聚合，同时算销售额和退款
    const rows: any[] = await prisma.$queryRaw`
      SELECT
        SUM(CASE WHEN quantity > 0 THEN amount ELSE 0 END) AS salesAmount,
        COUNT(CASE WHEN quantity > 0 THEN 1 END) AS orderCount,
        SUM(CASE WHEN quantity < 0 THEN ABS(amount) ELSE 0 END) AS refundAmount,
        COUNT(CASE WHEN quantity < 0 THEN 1 END) AS refundCount
      FROM pos_sales
      WHERE saleTime BETWEEN ${startOfDay} AND ${endOfDay}
    `;

    const r = rows[0] || {};
    const orderCount = Number(r.orderCount) || 0;
    const salesAmount = Number(r.salesAmount) || 0;
    const refundCount = Number(r.refundCount) || 0;
    const refundAmount = Number(r.refundAmount) || 0;

    return {
      date,
      orderCount,
      salesAmount,
      avgAmount: orderCount > 0 ? salesAmount / orderCount : 0,
      refundCount,
      refundAmount,
    };
  },

  /**
   * 获取指定日期的用户统计
   */
  async getUserStat(date: Date): Promise<UserStatData> {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    // 总用户数
    const totalUsers = await prisma.user.count();

    // 新增用户数
    const newUsers = await prisma.user.count({
      where: {
        createdAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    });

    // 活跃用户数（查 Order 表，用 Prisma ORM；userId 在 schema 中已是必填 NOT NULL）
    const activeOrders = await prisma.order.findMany({
      where: {
        createdAt: { gte: startOfDay, lte: endOfDay },
      },
      select: { userId: true },
      distinct: ['userId'],
    });
    const activeUsers = activeOrders.length;

    return {
      date,
      totalUsers,
      newUsers,
      activeUsers,
    };
  },

  /**
   * 获取指定日期的商品统计
   */
  async getProductStat(date: Date): Promise<ProductStatData> {
    // 总商品数
    const totalProducts = await prisma.product.count({
      where: {
        isDelete: false,
      },
    });

    // 在售商品数
    const activeProducts = await prisma.product.count({
      where: {
        status: 1,
        isDelete: false,
      },
    });

    // 总销量
    const salesResult = await prisma.product.aggregate({
      _sum: {
        sales: true,
      },
      where: {
        isDelete: false,
      },
    });
    const totalSales = salesResult._sum.sales || 0;

    // 库存预警商品数（库存小于10）
    const lowStockProducts = await prisma.product.count({
      where: {
        stock: {
          lt: 10,
        },
        isDelete: false,
      },
    });

    return {
      date,
      totalProducts,
      activeProducts,
      totalSales,
      lowStockCount: lowStockProducts,
    };
  },

  async getGrossMargin(date: Date): Promise<number> {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const posSales = await prisma.posSale.findMany({
      where: {
        saleTime: { gte: startOfDay, lte: endOfDay },
        quantity: { gt: 0 },
      },
    });

    if (posSales.length === 0) return 0;

    const totalAmount = posSales.reduce((sum, p) => sum + p.amount, 0);
    const totalProfit = posSales.reduce((sum, p) => sum + (p.profit || 0), 0);

    return totalAmount > 0 ? (totalProfit / totalAmount) * 100 : 0;
  },

  async getMovingAverage(days: number = 30): Promise<{ sales: number; orders: number }> {
    const endDate = new Date();
    endDate.setHours(23, 59, 59, 999);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    const posSales = await prisma.posSale.findMany({
      where: {
        saleTime: { gte: startDate, lte: endDate },
        quantity: { gt: 0 },
      },
    });

    const dailyData = new Map<string, { sales: number; orders: number }>();
    for (const pos of posSales) {
      const dateKey = pos.saleTime.toISOString().split('T')[0];
      if (!dailyData.has(dateKey)) {
        dailyData.set(dateKey, { sales: 0, orders: 0 });
      }
      const data = dailyData.get(dateKey)!;
      data.sales += pos.amount;
      data.orders += 1;
    }

    if (dailyData.size === 0) return { sales: 0, orders: 0 };

    const totalSales = Array.from(dailyData.values()).reduce((sum, d) => sum + d.sales, 0);
    const totalOrders = Array.from(dailyData.values()).reduce((sum, d) => sum + d.orders, 0);

    return {
      sales: totalSales / dailyData.size,
      orders: totalOrders / dailyData.size,
    };
  },

  async getTargetCompletion(): Promise<{
    salesCurrent: number; salesTarget: number; salesRate: number;
    orderCurrent: number; orderTarget: number; orderRate: number;
  } | null> {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;

    const target = await prisma.targetConfig.findUnique({
      where: { year_month: { year, month } },
    });

    if (!target) return null;

    const startOfMonth = new Date(year, month - 1, 1);
    const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);

    const posSales = await prisma.posSale.findMany({
      where: {
        saleTime: { gte: startOfMonth, lte: endOfMonth },
        quantity: { gt: 0 },
      },
    });

    const salesCurrent = posSales.reduce((sum, p) => sum + p.amount, 0);
    const orderCurrent = posSales.length;
    const salesRate = target.salesTarget > 0 ? (salesCurrent / target.salesTarget) * 100 : 0;
    const orderRate = target.orderTarget > 0 ? (orderCurrent / target.orderTarget) * 100 : 0;

    return {
      salesCurrent,
      salesTarget: target.salesTarget,
      salesRate: Math.round(salesRate * 100) / 100,
      orderCurrent,
      orderTarget: target.orderTarget,
      orderRate: Math.round(orderRate * 100) / 100,
    };
  },

  /**
   * 获取Dashboard概览数据
   */
  async getDashboardOverview(): Promise<DashboardOverview> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    // 获取今日统计数据
    const [todaySales, todayUsers, todayProducts] = await Promise.all([
      this.getSalesStat(today),
      this.getUserStat(today),
      this.getProductStat(today),
    ]);

    // 获取昨日统计数据
    const [yesterdaySales, yesterdayUsers, yesterdayProducts] = await Promise.all([
      this.getSalesStat(yesterday),
      this.getUserStat(yesterday),
      this.getProductStat(yesterday),
    ]);

    // 计算趋势（百分比）
    const orderTrend = yesterdaySales.orderCount > 0
      ? ((todaySales.orderCount - yesterdaySales.orderCount) / yesterdaySales.orderCount) * 100
      : 0;
    const salesTrend = yesterdaySales.salesAmount > 0
      ? ((todaySales.salesAmount - yesterdaySales.salesAmount) / yesterdaySales.salesAmount) * 100
      : 0;
    const userTrend = yesterdayUsers.newUsers > 0
      ? ((todayUsers.newUsers - yesterdayUsers.newUsers) / yesterdayUsers.newUsers) * 100
      : 0;

    // 查询待处理事项
    const [pendingPayCount, pendingShipCount, refundingCount, lowStockCount] = await Promise.all([
      prisma.order.count({ where: { status: 1 } }),   // 待付款
      prisma.order.count({ where: { status: 2 } }),   // 待发货
      prisma.order.count({ where: { status: 6 } }),   // 退款中
      prisma.product.count({ where: { stock: { lt: 10 }, isDelete: false } }),
    ]);

    // 查询最近 5 条订单
    const recentOrdersDb = await prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        orderNo: true,
        receiver: true,
        payAmount: true,
        status: true,
      },
    });

    // 获取今日毛利率
    const [todayGrossMargin, yesterdayGrossMargin, movingAvg, targetCompletion] = await Promise.all([
      this.getGrossMargin(today),
      this.getGrossMargin(yesterday),
      this.getMovingAverage(30),
      this.getTargetCompletion(),
    ]);

    const grossMarginTrend = yesterdayGrossMargin > 0
      ? ((todayGrossMargin - yesterdayGrossMargin) / yesterdayGrossMargin) * 100
      : 0;

    return {
      today: {
        orderCount: todaySales.orderCount,
        salesAmount: todaySales.salesAmount,
        newUsers: todayUsers.newUsers,
        productCount: todayProducts.activeProducts,
        grossMargin: Math.round(todayGrossMargin * 100) / 100,
      },
      yesterday: {
        orderCount: yesterdaySales.orderCount,
        salesAmount: yesterdaySales.salesAmount,
        newUsers: yesterdayUsers.newUsers,
        productCount: yesterdayProducts.activeProducts,
      },
      trends: {
        orderTrend: Math.round(orderTrend * 100) / 100,
        salesTrend: Math.round(salesTrend * 100) / 100,
        userTrend: Math.round(userTrend * 100) / 100,
        grossMarginTrend: Math.round(grossMarginTrend * 100) / 100,
      },
      pendingTasks: {
        pendingPay: pendingPayCount,
        pendingShip: pendingShipCount,
        refunding: refundingCount,
        lowStock: lowStockCount,
      },
      recentOrders: recentOrdersDb.map(o => ({
        orderNo: o.orderNo,
        buyer: o.receiver,
        amount: o.payAmount,
        status: o.status,
      })),
      movingAvg,
      targetCompletion,
    };
  },

  /**
   * 获取指定日期范围的销售统计（批量查询，一次SQL替代逐日循环）
   */
  async getSalesStats(startDate: Date, endDate: Date): Promise<SalesStatData[]> {
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);

    // 批量查询 PosSale，按天 GROUP BY
    const rows: any[] = await prisma.$queryRaw`
      SELECT
        DATE(saleTime) AS date,
        COUNT(CASE WHEN quantity > 0 THEN 1 END) AS orderCount,
        SUM(CASE WHEN quantity > 0 THEN amount ELSE 0 END) AS salesAmount,
        COUNT(CASE WHEN quantity < 0 THEN 1 END) AS refundCount,
        SUM(CASE WHEN quantity < 0 THEN ABS(amount) ELSE 0 END) AS refundAmount
      FROM pos_sales
      WHERE saleTime BETWEEN ${start} AND ${end}
      GROUP BY DATE(saleTime)
      ORDER BY date ASC
    `;

    return rows.map((r: any) => {
      const orderCount = Number(r.orderCount) || 0;
      const salesAmount = Number(r.salesAmount) || 0;
      return {
        date: r.date,
        orderCount,
        salesAmount,
        avgAmount: orderCount > 0 ? salesAmount / orderCount : 0,
        refundCount: Number(r.refundCount) || 0,
        refundAmount: Number(r.refundAmount) || 0,
      };
    });
  },

  /**
   * 获取指定日期范围的用户统计（批量查询）
   */
  async getUserStats(startDate: Date, endDate: Date): Promise<UserStatData[]> {
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);

    // 总用户数（一次查询）
    const totalUsers = await prisma.user.count();

    // 按天统计新增用户
    const newUserRows: any[] = await prisma.$queryRaw`
      SELECT DATE(createdAt) AS date, COUNT(*) AS newUsers
      FROM user
      WHERE createdAt BETWEEN ${start} AND ${end}
      GROUP BY DATE(createdAt)
      ORDER BY date ASC
    `;

    // 按天统计活跃用户（Order 表有 userId，用 Prisma ORM 避免 MySQL 保留字）
    const activeUserRows: any[] = await prisma.$queryRaw`
      SELECT DATE(createdAt) AS date, COUNT(DISTINCT userId) AS activeUsers
      FROM \`Order\`
      WHERE createdAt BETWEEN ${start} AND ${end} AND userId IS NOT NULL
      GROUP BY DATE(createdAt)
      ORDER BY date ASC
    `;

    // 构建日期索引
    const newUserMap = new Map(newUserRows.map((r: any) => [String(r.date), Number(r.newUsers)]));
    const activeUserMap = new Map(activeUserRows.map((r: any) => [String(r.date), Number(r.activeUsers)]));

    // 生成日期范围内的每一天
    const stats: UserStatData[] = [];
    const cur = new Date(start);
    while (cur <= end) {
      const key = cur.toISOString().split('T')[0];
      stats.push({
        date: new Date(cur),
        totalUsers,
        newUsers: newUserMap.get(key) || 0,
        activeUsers: activeUserMap.get(key) || 0,
      });
      cur.setDate(cur.getDate() + 1);
    }
    return stats;
  },

  /**
   * 获取指定日期范围的商品统计（批量查询）
   * 注意: totalProducts/activeProducts/totalSales 是全局快照，不随日期变化
   */
  async getProductStats(startDate: Date, endDate: Date): Promise<ProductStatData[]> {
    // 全局快照（一次查询）
    const [totalProducts, activeProducts, salesResult, lowStockCount] = await Promise.all([
      prisma.product.count({ where: { isDelete: false } }),
      prisma.product.count({ where: { status: 1, isDelete: false } }),
      prisma.product.aggregate({ _sum: { sales: true }, where: { isDelete: false } }),
      prisma.product.count({ where: { stock: { lt: 10 }, isDelete: false } }),
    ]);

    const totalSales = salesResult._sum.sales || 0;
    const stats: ProductStatData[] = [];
    const cur = new Date(startDate);
    cur.setHours(0, 0, 0, 0);

    while (cur <= endDate) {
      stats.push({ date: new Date(cur), totalProducts, activeProducts, totalSales, lowStockCount });
      cur.setDate(cur.getDate() + 1);
    }
    return stats;
  },

  /**
   * 计算并保存指定日期的统计数据（定时任务调用）
   */
  async calculateDailyStats(date: Date): Promise<void> {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);

    // 计算统计数据
    const [salesData, userData, productData] = await Promise.all([
      this.getSalesStat(startOfDay),
      this.getUserStat(startOfDay),
      this.getProductStat(startOfDay),
    ]);

    // 保存到数据库（upsert）
    await Promise.all([
      prisma.salesStat.upsert({
        where: { date: startOfDay },
        update: {
          orderCount: salesData.orderCount,
          salesAmount: salesData.salesAmount,
          avgAmount: salesData.avgAmount,
          refundCount: salesData.refundCount,
          refundAmount: salesData.refundAmount,
        },
        create: {
          date: startOfDay,
          orderCount: salesData.orderCount,
          salesAmount: salesData.salesAmount,
          avgAmount: salesData.avgAmount,
          refundCount: salesData.refundCount,
          refundAmount: salesData.refundAmount,
        },
      }),
      prisma.userStat.upsert({
        where: { date: startOfDay },
        update: {
          totalUsers: userData.totalUsers,
          newUsers: userData.newUsers,
          activeUsers: userData.activeUsers,
        },
        create: {
          date: startOfDay,
          totalUsers: userData.totalUsers,
          newUsers: userData.newUsers,
          activeUsers: userData.activeUsers,
        },
      }),
      prisma.productStat.upsert({
        where: { date: startOfDay },
        update: {
          totalProducts: productData.totalProducts,
          activeProducts: productData.activeProducts,
          totalSales: productData.totalSales,
          lowStockCount: productData.lowStockCount,
        },
        create: {
          date: startOfDay,
          totalProducts: productData.totalProducts,
          activeProducts: productData.activeProducts,
          totalSales: productData.totalSales,
          lowStockCount: productData.lowStockCount,
        },
      }),
    ]);

    // 同时保存到DailyStat表
    await prisma.dailyStat.upsert({
      where: {
        date_type: {
          date: startOfDay,
          type: 'sales',
        },
      },
      update: {
        data: salesData,
      },
      create: {
        date: startOfDay,
        type: 'sales',
        data: salesData,
      },
    });

    await prisma.dailyStat.upsert({
      where: {
        date_type: {
          date: startOfDay,
          type: 'user',
        },
      },
      update: {
        data: userData,
      },
      create: {
        date: startOfDay,
        type: 'user',
        data: userData,
      },
    });

    await prisma.dailyStat.upsert({
      where: {
        date_type: {
          date: startOfDay,
          type: 'product',
        },
      },
      update: {
        data: productData,
      },
      create: {
        date: startOfDay,
        type: 'product',
        data: productData,
      },
    });
  },

  /**
   * 批量计算历史统计数据
   */
  async calculateHistoricalStats(startDate: Date, endDate: Date): Promise<void> {
    const currentDate = new Date(startDate);
    
    while (currentDate <= endDate) {
      await this.calculateDailyStats(currentDate);
      currentDate.setDate(currentDate.getDate() + 1);
    }
  },

  /**
   * 获取销售详情
   * @param startDate 开始日期（可选）
   * @param endDate 结束日期（可选）
   * @param granularity 颗粒度：hour/day/month
   * @param page 页码
   * @param pageSize 每页条数
   */
  async getSalesDetail(
    startDate?: Date,
    endDate?: Date,
    granularity: 'hour' | 'day' | 'month' = 'day',
    page: number = 1,
    pageSize: number = 20
  ): Promise<SalesDetailResponse> {
    // === 只查询 POS 门店数据 ===
    const posWhere: any = {};
    if (startDate && endDate) {
      posWhere.saleTime = { gte: startDate, lte: endDate };
    }
    const posSales = await prisma.posSale.findMany({
      where: posWhere,
      orderBy: { saleTime: 'desc' },
    });

    const items: SalesDetailItem[] = posSales.map((pos) => ({
      category: pos.category,
      productName: pos.productName,
      unit: pos.unit || '',
      originalPrice: pos.originalPrice,
      price: pos.sellingPrice,
      quantity: pos.quantity,
      amount: pos.amount,
      profit: pos.profit,
      profitRate: pos.profitRate,
      discount: pos.discountPercent,
      promotionFlag: pos.promotionFlag || '',
      payMethod: pos.transactionType,
      createdAt: pos.saleTime.toISOString(),
    }));

    // 汇总
    const totalSales = posSales.reduce((s, p) => s + p.amount, 0);
    const totalItems = items.length;
    const refundAmount = posSales
      .filter(p => p.quantity < 0)
      .reduce((s, p) => s + p.amount, 0);

    // 趋势数据
    const trendMap = new Map<string, { sales: number; orders: number }>();
    for (const pos of posSales) {
      let label: string;
      const date = pos.saleTime;
      if (granularity === 'hour') {
        label = `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:00`;
      } else if (granularity === 'day') {
        label = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      } else {
        label = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      }
      if (!trendMap.has(label)) {
        trendMap.set(label, { sales: 0, orders: 0 });
      }
      const existing = trendMap.get(label)!;
      existing.sales += pos.amount;
      existing.orders += 1;
    }

    const trend: SalesDetailTrend[] = Array.from(trendMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([label, data]) => ({ label, sales: data.sales, orders: data.orders }));

    // 计算移动均值
    const window7 = 7;
    const window30 = 30;
    const salesArr = trend.map(t => t.sales);
    for (let i = 0; i < trend.length; i++) {
      const endIdx = i;
      const startIdx7 = Math.max(0, endIdx - window7 + 1);
      const startIdx30 = Math.max(0, endIdx - window30 + 1);
      const slice7 = salesArr.slice(startIdx7, endIdx + 1);
      const slice30 = salesArr.slice(startIdx30, endIdx + 1);
      trend[i].ma7 = slice7.reduce((s, v) => s + v, 0) / slice7.length;
      trend[i].ma30 = slice30.reduce((s, v) => s + v, 0) / slice30.length;
    }

    // 分页
    const pagedItems = items.slice((page - 1) * pageSize, page * pageSize);

    return {
      summary: {
        totalSales,
        orderCount: totalItems,
        avgOrderValue: totalItems > 0 ? totalSales / totalItems : 0,
        refundAmount,
      },
      trend,
      items: pagedItems,
      pagination: {
        page,
        pageSize,
        total: totalItems,
      },
    };
  },
};