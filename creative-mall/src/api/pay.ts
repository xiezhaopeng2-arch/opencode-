// 支付相关 API
import { get, post } from './request'

export interface PaymentParams {
  orderId: number
}

export interface PaymentResponse {
  paymentId: string
  prepayId: string
  nonceStr: string
  timestamp: string
  signType: string
  paySign: string
  appId: string
  package: string
}

export interface PaymentStatus {
  orderId: number
  paymentStatus: string
  paymentTime?: string
  transactionId?: string
}

export interface PaymentCountdown {
  countdown: number
}

export interface PaymentTimeout {
  isTimeout: boolean
}

// 创建支付订单
export const createPayment = (orderId: number) => {
  return post<PaymentResponse>('/api/pay/create', { orderId })
}

// 查询支付状态
export const queryPaymentStatus = (orderId: number) => {
  return get<PaymentStatus>(`/api/pay/query/${orderId}`)
}

// 获取支付状态
export const getPaymentStatus = (orderId: number) => {
  return get<PaymentStatus>(`/api/pay/status/${orderId}`)
}

// 获取支付倒计时
export const getPaymentCountdown = (orderId: number) => {
  return get<PaymentCountdown>(`/api/pay/countdown/${orderId}`)
}

// 检查支付超时
export const checkPaymentTimeout = (orderId: number) => {
  return get<PaymentTimeout>(`/api/pay/check-timeout/${orderId}`)
}

// 同步支付状态
export const syncPaymentStatus = (orderId: number) => {
  return get<PaymentStatus>(`/api/pay/sync/${orderId}`)
}

// 申请退款
export const applyRefund = (orderId: number, refundAmount: number, reason: string) => {
  return post('/api/pay/refund', { orderId, refundAmount, reason })
}

// ==================== 卡券支付 ====================

export interface CardVerifyResult {
  valid: boolean
  message: string
  cardBalance: number
  orderAmount: number
  availableAmount: number
  needOtherPayment: boolean
  otherAmount: number
  card: {
    id: number
    cardNo: string
    balance: number
  }
}

export interface CardPayResult {
  success: boolean
  cardId: number
  deductAmount: number
  newBalance: number
  remainingAmount: number
  isFullPayment: boolean
  message: string
}

// 验证卡券支付
export const verifyCardPayment = (orderId: number, cardId: number) => {
  return post<CardVerifyResult>('/api/pay/card/verify', { orderId, cardId })
}

// 执行卡券支付
export const cardPayment = (orderId: number, cardId: number, useAmount?: number) => {
  return post<CardPayResult>('/api/pay/card', { orderId, cardId, useAmount })
}

// 导出 API 对象（必须在 cardPayment/verifyCardPayment 定义之后）
export const payApi = {
  create: createPayment,
  query: queryPaymentStatus,
  getStatus: getPaymentStatus,
  getCountdown: getPaymentCountdown,
  checkTimeout: checkPaymentTimeout,
  syncStatus: syncPaymentStatus,
  refund: applyRefund,
  cardPay: cardPayment,
  cardVerify: verifyCardPayment,
}