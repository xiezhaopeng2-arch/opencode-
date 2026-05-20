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

// 审核退款（旧接口，保留兼容）
export const reviewRefund = (id: number, approved: boolean, reason?: string) => {
  return request.post<void>(`/admin/orders/${id}/refund`, { approved, reason })
}

// 同意退款（新接口：POST /api/orders/:id/refund/approve）
export const approveRefund = (orderId: number) => {
  return request.post<void>(`/orders/${orderId}/refund/approve`)
}

// 拒绝退款（新接口：POST /api/orders/:id/refund/reject）
export const rejectRefund = (orderId: number, reason: string) => {
  return request.post<void>(`/orders/${orderId}/refund/reject`, { reason })
}

// 获取退款详情（管理员端）
export interface RefundDetail {
  orderId: number
  orderNo: string
  refundNo: string
  refundAmount: string
  payAmount: string
  refundReason: string
  refundDesc: string | null
  applyType: string
  status: string
  auditTime: string | null
  auditRemark: string | null
  refundTime: string | null
  refundChannel: string | null
  applyTime: string
  order: {
    status: number
    totalAmount: string
    receiver: string
    phone: string
    createdAt: string
    payTime: string | null
    user: { id: number; nickname: string; avatar: string }
    items: Array<{
      productName: string
      skuName: string | null
      image: string
      price: string
      quantity: number
    }>
  }
}

export const getRefundDetail = (orderId: number) => {
  return request.get<RefundDetail>(`/orders/${orderId}/refund/detail`)
}

// ==================== 退款管理 API ====================

export interface RefundRecord {
  id: number
  orderId: number
  orderNo: string
  refundNo: string
  refundAmount: string
  payAmount: string
  refundReason: string
  refundDesc?: string
  applyType: string
  status: string
  statusText: string
  applyTime: string
  auditTime?: string
  auditRemark?: string
  refundTime?: string
  refundChannel?: string
  order: {
    orderNo: string
    status: number
    totalAmount: string
    payAmount: string
    createdAt: string
    payTime?: string
    user: {
      id: number
      nickname: string
      avatar: string
    }
  }
}

export interface RefundListParams {
  status?: string
  page?: number
  pageSize?: number
  orderNo?: string
}

export interface RefundListResponse {
  list: RefundRecord[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPage: number
  }
}

export interface RefundStats {
  totalCount: number
  pendingCount: number
  approvedCount: number
  rejectedCount: number
  todayRefundCount: number
  todayRefundAmount: string
}

// 获取退款申请列表
export const getRefundList = (params: RefundListParams) => {
  return request.get<RefundListResponse>('/admin/orders/refund/list', { params })
}

// 获取退款统计
export const getRefundStats = () => {
  return request.get<RefundStats>('/admin/orders/refund/stats')
}