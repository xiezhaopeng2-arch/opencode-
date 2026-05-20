import request from '../request'

export interface DistributionMerchant {
  id: number
  userId: number
  nickname: string
  phone: string
  avatar: string
  level: number
  commission: number
  status: string
  parentUserId: number | null
  createdAt: string
  updatedAt: string
}

export interface DistributionProduct {
  id: number
  productId: number
  productName: string
  productPrice: number
  productImage: string
  productStatus: number
  commissionRate: number
  status: string
  createdAt: string
  updatedAt: string
}

export interface DistributionOrder {
  id: number
  orderId: number
  orderNo: string
  merchantId: number
  merchantName: string
  merchantPhone: string
  totalAmount: number
  payAmount: number
  commission: number
  status: string
  orderStatus: number
  createdAt: string
}

interface PaginatedResponse<T> {
  list: T[]
  pagination: { page: number; pageSize: number; total: number; totalPages: number }
}

// ==================== 分销商 ====================

export const getDistributionMerchants = (params: {
  level?: number; status?: string; page?: number; pageSize?: number
}) => request.get<PaginatedResponse<DistributionMerchant>>('/marketing/distribution/merchants', { params })

export const createDistributionMerchant = (data: { userId: number; level?: number; parentUserId?: number }) =>
  request.post<DistributionMerchant>('/marketing/distribution/merchants', data)

export const updateDistributionMerchant = (id: number, data: { level?: number; status?: string; parentUserId?: number | null }) =>
  request.put<DistributionMerchant>(`/marketing/distribution/merchants/${id}`, data)

export const deleteDistributionMerchant = (id: number) =>
  request.delete<void>(`/marketing/distribution/merchants/${id}`)

// ==================== 分销商品 ====================

export const getDistributionProducts = (params: { status?: string; page?: number; pageSize?: number }) =>
  request.get<PaginatedResponse<DistributionProduct>>('/marketing/distribution/products', { params })

export const createDistributionProduct = (data: { productId: number; commissionRate?: number }) =>
  request.post<DistributionProduct>('/marketing/distribution/products', data)

export const updateDistributionProduct = (id: number, data: { commissionRate?: number; status?: string }) =>
  request.put<DistributionProduct>(`/marketing/distribution/products/${id}`, data)

export const deleteDistributionProduct = (id: number) =>
  request.delete<void>(`/marketing/distribution/products/${id}`)

// ==================== 分销订单 ====================

export const getDistributionOrders = (params: {
  merchantId?: number; status?: string; page?: number; pageSize?: number
}) => request.get<PaginatedResponse<DistributionOrder> & { totalCommission: number }>(
  '/marketing/distribution/orders', { params }
)
