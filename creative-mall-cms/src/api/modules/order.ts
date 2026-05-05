import request from '../request'

export interface OrderItem {
  id: number
  productName: string
  skuName?: string
  image: string
  price: string
  quantity: number
  totalPrice: string
}

export interface Order {
  id: number
  orderNo: string
  status: number
  statusText: string
  totalAmount: string
  freightAmount: string
  discountAmount: string
  payAmount: string
  receiver: string
  phone: string
  address: string
  remark?: string
  items: OrderItem[]
  createdAt: string
  payTime?: string
  shippingTime?: string
  expressNo?: string
}

export interface OrderListParams {
  orderNo?: string
  status?: number
  page?: number
  pageSize?: number
}

export interface OrderListResponse {
  list: Order[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

// 获取订单列表
export const getOrderList = (params: OrderListParams) => {
  return request.get<OrderListResponse>('/admin/orders', { params })
}

// 获取订单详情
export const getOrderDetail = (id: number) => {
  return request.get<Order>(`/admin/orders/${id}`)
}

// 别名：获取订单详情（兼容 orderApi.getDetail 调用）
export const getDetail = getOrderDetail

// 订单发货
export const shipOrder = (id: number, expressNo: string) => {
  return request.post<void>(`/admin/orders/${id}/ship`, { expressNo })
}

// 取消订单
export const cancelOrder = (id: number, reason?: string) => {
  return request.post<void>(`/admin/orders/${id}/cancel`, { reason })
}

// 审核退款
export const reviewRefund = (id: number, approved: boolean, reason?: string) => {
  return request.post<void>(`/admin/orders/${id}/refund`, { approved, reason })
}