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
  orderNo: string;
  productName: string;
  buyer: string;
  amount: number;
  payMethod: string;
  createdAt: string;
}

export interface SalesDetailTrend {
  label: string
  sales: number
  orders: number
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
  };
  yesterday: {
    orderCount: number;
    salesAmount: number;
    newUsers: number;
    productCount: number;
  };
  trends: {
    orderTrend: number; // 百分比
    salesTrend: number;
    userTrend: number;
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
   * 获取指定日期的销售统计
   */
  async getSalesStat(date: Date): Promise<SalesStatData> {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    // 查询当日订单（非退款）
    const orders = await prisma.order.findMany({
      where: {
        createdAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
        status: {
          notIn: [5, 7], // 排除退款中和已退款
        },
      },
    });

    // 查询退款订单
    const refundOrders = await prisma.order.findMany({
      where: {
        createdAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
        status: {
          in: [5, 7], // 退款中和已退款
        },
      },
    });

    const orderCount = orders.length;
    const salesAmount = orders.reduce((sum, order) => sum + order.payAmount, 0);
    const avgAmount = orderCount > 0 ? salesAmount / orderCount : 0;
    const refundCount = refundOrders.length;
    const refundAmount = refundOrders.reduce((sum, order) => sum + order.payAmount, 0);

    return {
      date,
      orderCount,
      salesAmount,
      avgAmount,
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

    // 活跃用户数（当日有订单的用户）
    const activeOrders = await prisma.order.findMany({
      where: {
        createdAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
      select: {
        userId: true,
      },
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

    return {
      today: {
        orderCount: todaySales.orderCount,
        salesAmount: todaySales.salesAmount,
        newUsers: todayUsers.newUsers,
        productCount: todayProducts.activeProducts,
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
    };
  },

  /**
   * 获取指定日期范围的销售统计
   */
  async getSalesStats(startDate: Date, endDate: Date): Promise<SalesStatData[]> {
    const stats: SalesStatData[] = [];
    const currentDate = new Date(startDate);
    
    while (currentDate <= endDate) {
      const stat = await this.getSalesStat(currentDate);
      stats.push(stat);
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    return stats;
  },

  /**
   * 获取指定日期范围的用户统计
   */
  async getUserStats(startDate: Date, endDate: Date): Promise<UserStatData[]> {
    const stats: UserStatData[] = [];
    const currentDate = new Date(startDate);
    
    while (currentDate <= endDate) {
      const stat = await this.getUserStat(currentDate);
      stats.push(stat);
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    return stats;
  },

  /**
   * 获取指定日期范围的商品统计
   */
  async getProductStats(startDate: Date, endDate: Date): Promise<ProductStatData[]> {
    const stats: ProductStatData[] = [];
    const currentDate = new Date(startDate);
    
    while (currentDate <= endDate) {
      const stat = await this.getProductStat(currentDate);
      stats.push(stat);
      currentDate.setDate(currentDate.getDate() + 1);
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
    // 只统计成功交易的订单：已支付且非退款
    // 状态：2=待发货, 3=待收货, 4=已完成（均为已支付状态）
    // 排除：1=待付款, 5=已取消, 6=退款中, 7=已退款
    const whereClause: any = {
      status: {
        in: [2, 3, 4],
      },
    };
    
    if (startDate && endDate) {
      whereClause.createdAt = {
        gte: startDate,
        lte: endDate,
      };
    }

    // 获取总数
    const total = await prisma.order.count({ where: whereClause });

    // 计算汇总数据（查询全部匹配订单，不分页）
    const allOrdersForSummary = await prisma.order.findMany({
      where: whereClause,
      select: { payAmount: true },
    });
    const totalSales = allOrdersForSummary.reduce((sum, order) => sum + order.payAmount, 0);
    const orderCount = total;
    const avgOrderValue = orderCount > 0 ? totalSales / orderCount : 0;

    // 获取订单列表（分页，用于明细表格展示）
    const orders = await prisma.order.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        user: {
          select: {
            nickname: true,
          },
        },
        items: {
          select: {
            productName: true,
          },
        },
      },
    });

    // 计算退款金额（在筛选范围内，只统计已支付订单的退款）
    const refundWhereClause: any = {
      status: {
        in: [6, 7], // 退款中、已退款
      },
    };
    if (startDate && endDate) {
      refundWhereClause.createdAt = {
        gte: startDate,
        lte: endDate,
      };
    }
    const refundOrders = await prisma.order.findMany({
      where: refundWhereClause,
      select: {
        payAmount: true,
      },
    });
    const refundAmount = refundOrders.reduce((sum, order) => sum + order.payAmount, 0);

    // 计算趋势数据（按颗粒度聚合）
    const allOrdersForTrend = await prisma.order.findMany({
      where: whereClause,
      select: {
        payAmount: true,
        createdAt: true,
      },
    });

    const trendMap = new Map<string, { sales: number; orders: number }>();
    
    for (const order of allOrdersForTrend) {
      let label: string;
      const date = order.createdAt;
      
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
      existing.sales += order.payAmount;
      existing.orders += 1;
    }

    // 按时间排序
    const trend: SalesDetailTrend[] = Array.from(trendMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([label, data]) => ({
        label,
        sales: data.sales,
        orders: data.orders,
      }));

    // 格式化明细数据
    const items: SalesDetailItem[] = orders.map((order) => {
      const productName = order.items.length > 0 
        ? order.items.map((item) => item.productName || '未知商品').join(', ')
        : '未知商品';
      
      const payMethodMap: Record<string, string> = {
        wechat: '微信支付',
        alipay: '支付宝',
        card: '卡券支付',
      };
      
      const payTypeMap: Record<number, string> = {
        1: '微信支付',
        2: '支付宝',
        3: '卡券支付',
      };

      let payMethodStr = '已支付';
      if (order.paymentMethod) {
        payMethodStr = payMethodMap[order.paymentMethod] || order.paymentMethod;
      } else if (order.payType) {
        payMethodStr = payTypeMap[order.payType] || '其他';
      }
      
      return {
        orderNo: order.orderNo,
        productName,
        buyer: order.user?.nickname || order.receiver || '未知用户',
        amount: order.payAmount,
        payMethod: payMethodStr,
        createdAt: order.createdAt.toISOString(),
      };
    });

    return {
      summary: {
        totalSales,
        orderCount,
        avgOrderValue,
        refundAmount,
      },
      trend,
      items,
      pagination: {
        page,
        pageSize,
        total,
      },
    };
  },
};