// 订单相关 API
import { get, post, request } from './request'

// API 基础地址
const BASE_URL = import.meta.env.VITE_API_BASE_URL || ''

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

// 获取地址列表
export const getAddresses = () => {
  return get<Array<{ id: number; consignee: string; phone: string; province: string; city: string; district: string; address: string; isDefault: boolean }>>('/api/user/addresses')
}

// 获取订单列表
export const getOrders = (params?: { status?: number; page?: number; pageSize?: number }) => {
  return get<OrderListResponse>('/api/orders', params)
}

// 获取订单详情
export const getOrderDetail = (id: number) => {
  return get<Order>(`/api/orders/${id}`)
}

// 获取订单详情（返回完整响应，供 payment.vue 使用）
export const getDetail = (id: number) => {
  return new Promise<{ code: number; message: string; data: Order }>((resolve, reject) => {
    const token = uni.getStorageSync('token')
    const url = `${BASE_URL}/api/orders/${id}`
    uni.request({
      url,
      method: 'GET',
      header: {
        'Content-Type': 'application/json',
        Authorization: token ? `Bearer ${token}` : ''
      },
      success: (res) => {
        resolve(res.data as { code: number; message: string; data: Order })
      },
      fail: (err) => {
        reject(err)
      }
    })
  })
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
export const refundOrder = (id: number, data: { reason: string; refundAmount?: number; refundDesc?: string; applyType?: string }) => {
  return post<{ orderId: number; refundNo: string; refundAmount: string; status: string; applyTime: string }>(`/api/orders/${id}/refund`, data)
}

// 查询退款状态
export const getRefundStatus = (id: number) => {
  return get<{
    orderId: number; orderNo: string; refundNo: string;
    refundAmount: string; payAmount: string; refundReason: string;
    refundDesc: string; status: string; statusText: string;
    applyTime: string; auditTime: string | null; auditRemark: string | null;
    refundTime: string | null;
  }>(`/api/orders/${id}/refund/status`)
}

// 查询退款详情
export const getRefundDetail = (id: number) => {
  return get<any>(`/api/orders/${id}/refund/detail`)
}

// 统一导出
export const orderApi = {
  createOrder,
  getOrders,
  getOrderDetail,
  // 兼容别名：payment.vue 使用 orderApi.getDetail
  getDetail,
  cancelOrder,
  payOrder,
  confirmOrder,
  refundOrder,
  getRefundStatus,
  getRefundDetail,
  getAddresses
}
