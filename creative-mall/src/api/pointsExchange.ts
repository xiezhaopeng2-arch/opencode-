import { get, post } from './request'

export interface ExchangeableCoupon {
  id: number
  name: string
  discountType: string
  discountValue: number
  minAmount: number
  pointsRequired: number
  exchangeLimit: number
  exchangedCount: number
  startTime: string
  endTime: string
}

export interface ExchangeableCouponsResponse {
  list: ExchangeableCoupon[]
}

export interface ExchangeRecord {
  id: number
  couponId: number
  couponName: string
  points: number
  status: string
  createdAt: string
}

export interface ExchangeRecordsResponse {
  list: ExchangeRecord[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

export interface ExchangeResult {
  success: boolean
  message: string
  userCouponId?: number
}

/**
 * 获取可兑换的优惠券列表
 */
export function getExchangeableCoupons() {
  return get<ExchangeableCouponsResponse>('/api/points/exchangeable-coupons', undefined, { showLoading: false })
}

/**
 * 积分兑换优惠券
 */
export function exchangeCoupon(couponId: number) {
  return post<ExchangeResult>('/api/points/exchange-coupon', { couponId }, { showLoading: true })
}

/**
 * 获取用户积分兑换记录
 */
export function getExchangeRecords(params: { page: number; pageSize: number }) {
  return get<ExchangeRecordsResponse>('/api/points/exchange-records', params, { showLoading: false })
}