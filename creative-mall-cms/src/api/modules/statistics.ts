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

export interface DashboardOverview {
  today: {
    orderCount: number
    salesAmount: number
    newUsers: number
    productCount: number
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
  }
}

// 获取Dashboard概览数据
export const getDashboardOverview = () => {
  return request.get<DashboardOverview>('/api/stats/dashboard')
}

// 获取销售统计数据
export const getSalesStats = (params: { startDate: string; endDate: string }) => {
  return request.get<SalesStatData[]>('/api/stats/sales', { params })
}

// 获取用户统计数据
export const getUserStats = (params: { startDate: string; endDate: string }) => {
  return request.get<UserStatData[]>('/api/stats/users', { params })
}

// 获取商品统计数据
export const getProductStats = (params: { startDate: string; endDate: string }) => {
  return request.get<ProductStatData[]>('/api/stats/products', { params })
}

// 手动触发统计计算
export const triggerCalculation = (date?: string) => {
  return request.post('/api/stats/calculate', { date })
}