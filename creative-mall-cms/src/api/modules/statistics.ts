import request from '../request'

export interface SalesStatData {
  date: string
  orderCount: number
  salesAmount: number
  avgAmount: number
  refundCount: number
  refundAmount: number
}

export interface UserStatData {
  date: string
  totalUsers: number
  newUsers: number
  activeUsers: number
}

export interface ProductStatData {
  date: string
  totalProducts: number
  activeProducts: number
  totalSales: number
  lowStockCount: number
}

export interface SalesDetailItem {
  category: string
  productName: string
  unit: string
  originalPrice: number
  price: number
  quantity: number
  amount: number
  profit: number
  profitRate: number
  discount: number
  promotionFlag: string
  payMethod: string
  createdAt: string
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
    totalSales: number
    orderCount: number
    avgOrderValue: number
    refundAmount: number
  }
  trend: SalesDetailTrend[]
  items: SalesDetailItem[]
  pagination: {
    page: number
    pageSize: number
    total: number
  }
}

export interface DashboardOverview {
  today: {
    orderCount: number
    salesAmount: number
    newUsers: number
    productCount: number
    grossMargin?: number
  }
  yesterday: {
    orderCount: number
    salesAmount: number
    newUsers: number
    productCount: number
  }
  trends: {
    orderTrend: number
    salesTrend: number
    userTrend: number
    grossMarginTrend: number
  }
  pendingTasks: {
    pendingPay: number
    pendingShip: number
    refunding: number
    lowStock: number
  }
  recentOrders: Array<{
    orderNo: string
    buyer: string
    amount: number
    status: number
  }>
  movingAvg?: {
    sales: number
    orders: number
  }
  targetCompletion?: {
    salesCurrent: number
    salesTarget: number
    salesRate: number
    orderCurrent: number
    orderTarget: number
    orderRate: number
  }
}

// 获取Dashboard概览数据
export const getDashboardOverview = () => {
  return request.get<DashboardOverview>('/stats/dashboard')
}

// 获取销售统计数据
export const getSalesStats = (params: { startDate: string; endDate: string }) => {
  return request.get<SalesStatData[]>('/stats/sales', { params })
}

// 获取用户统计数据
export const getUserStats = (params: { startDate: string; endDate: string }) => {
  return request.get<UserStatData[]>('/stats/users', { params })
}

// 获取商品统计数据
export const getProductStats = (params: { startDate: string; endDate: string }) => {
  return request.get<ProductStatData[]>('/stats/products', { params })
}

// 手动触发统计计算
export const triggerCalculation = (date?: string) => {
  return request.post('/stats/calculate', { date })
}

// 获取销售详情
export const getSalesDetail = (params?: {
  date?: string
  startDate?: string
  endDate?: string
  granularity?: 'hour' | 'day' | 'month'
  page?: number
  pageSize?: number
}) => {
  return request.get<SalesDetailResponse>('/stats/sales/detail', { params })
}