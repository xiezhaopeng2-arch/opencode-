import request from '../request'

export interface GroupBuyActivity {
  id: number
  title: string
  productId: number
  productName: string
  productImage: string
  price: number
  originalPrice: number
  groupSize: number
  maxGroups: number | null
  startTime: string
  endTime: string
  status: string
  orderCount: number
  successCount: number
  groupCount: number
  createdAt: string
  updatedAt: string
}

export interface GroupBuyOrder {
  id: number
  activityId: number
  activityTitle: string
  orderId: number
  orderNo: string
  groupId: string
  groupSize: number
  currentSize: number
  status: string
  orderStatus: number
  createdAt: string
}

export interface FlashSaleActivity {
  id: number
  title: string
  productId: number
  productName: string
  productImage: string
  price: number
  originalPrice: number
  stock: number
  productStock: number
  startTime: string
  endTime: string
  status: string
  createdAt: string
  updatedAt: string
}

export interface PaginatedResponse<T> {
  list: T[]
  pagination: { page: number; pageSize: number; total: number; totalPages: number }
}

// ==================== 拼团活动 ====================

export const getGroupBuyActivities = (params: {
  title?: string; status?: string; page?: number; pageSize?: number
}) => request.get<PaginatedResponse<GroupBuyActivity>>('/marketing/group-buy/activities', { params })

export const createGroupBuyActivity = (data: {
  title: string; productId: number; price: number; originalPrice: number
  groupSize?: number; maxGroups?: number | null; startTime: string; endTime: string
}) => request.post<GroupBuyActivity>('/marketing/group-buy/activities', data)

export const updateGroupBuyActivity = (id: number, data: Partial<{
  title: string; price: number; originalPrice: number; groupSize: number
  maxGroups: number | null; startTime: string; endTime: string; status: string
}>) => request.put<GroupBuyActivity>(`/marketing/group-buy/activities/${id}`, data)

export const deleteGroupBuyActivity = (id: number) =>
  request.delete<void>(`/marketing/group-buy/activities/${id}`)

// ==================== 拼团订单 ====================

export const getGroupBuyOrders = (params: {
  activityId?: number; groupId?: string; status?: string; page?: number; pageSize?: number
}) => request.get<PaginatedResponse<GroupBuyOrder>>('/marketing/group-buy/orders', { params })

// ==================== 秒杀活动 ====================

export const getFlashSaleActivities = (params: {
  title?: string; status?: string; page?: number; pageSize?: number
}) => request.get<PaginatedResponse<FlashSaleActivity>>('/marketing/flash-sale/activities', { params })

export const createFlashSaleActivity = (data: {
  title: string; productId: number; price: number; originalPrice: number
  stock: number; startTime: string; endTime: string
}) => request.post<FlashSaleActivity>('/marketing/flash-sale/activities', data)

export const updateFlashSaleActivity = (id: number, data: Partial<{
  title: string; price: number; originalPrice: number; stock: number
  startTime: string; endTime: string; status: string
}>) => request.put<FlashSaleActivity>(`/marketing/flash-sale/activities/${id}`, data)

export const deleteFlashSaleActivity = (id: number) =>
  request.delete<void>(`/marketing/flash-sale/activities/${id}`)
