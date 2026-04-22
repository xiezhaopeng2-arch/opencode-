// 订单相关 API
import { get, post } from './request'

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
  expireTime?: string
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

export interface CreateOrderParams {
  addressId: number
  items: { productId: number; skuId: number | null; quantity: number }[]
  couponId?: number | null
  remark?: string
}

// 创建订单
export const createOrder = (data: CreateOrderParams) => {
  return post<{ orderId: number; orderNo: string; payAmount: string; expireTime: string }>('/api/orders', data)
}

// 获取订单列表
export const getOrders = (params?: { status?: number; page?: number; pageSize?: number }) => {
  return get<OrderListResponse>('/api/orders', params)
}

// 获取订单详情
export const getOrderDetail = (id: number) => {
  return get<Order>(`/api/orders/${id}`)
}

// 取消订单
export const cancelOrder = (id: number) => {
  return post<void>(`/api/orders/${id}/cancel`)
}

// 发起支付
export const payOrder = (id: number, payType = 1) => {
  return post<{ payParams: any; expireTime: string }>(`/api/orders/${id}/pay`, { payType })
}

// 确认收货
export const confirmOrder = (id: number) => {
  return post<void>(`/api/orders/${id}/confirm`)
}

// 申请退款
export const refundOrder = (id: number, reason: string) => {
  return post<void>(`/api/orders/${id}/refund`, { reason })
}
