import { get } from './request'

export interface PointsRecord {
  id: number
  type: number // 1=获取 2=消耗
  points: number
  changeType: string // order/signin/exchange/refund
  orderId: number | null
  remark: string | null
  createdAt: string
}

export interface PointsRecordsResponse {
  list: PointsRecord[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

/**
 * 获取积分余额
 */
export function getPointsBalance() {
  return get<{ balance: number }>('/api/points/balance', undefined, { showLoading: false })
}

/**
 * 获取积分流水（分页）
 */
export function getPointsRecords(params: { page: number; pageSize: number; changeType?: string; keyword?: string }) {
  return get<PointsRecordsResponse>('/api/points/records', params, { showLoading: false })
}
