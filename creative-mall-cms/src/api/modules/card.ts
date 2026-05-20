import { request } from '../request'

export interface CardRecord {
  id: number
  cardNo: string
  balance: number
  status: string
  expiryDate: string | null
  lastUsedAt: string | null
  createdAt: string
  updatedAt: string
  user: {
    id: number
    nickname: string
    phone: string
  } | null
  transactions?: CardTransaction[]
}

export interface CardTransaction {
  id: number
  cardId: number
  type: string
  amount: number
  balanceAfter: number
  orderId: number | null
  description: string | null
  createdAt: string
}

export interface CardListParams {
  page?: number
  pageSize?: number
  status?: string
  cardNo?: string
}

export interface CardListResponse {
  list: CardRecord[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPage: number
  }
}

export interface CardStats {
  totalCards: number
  activeCards: number
  frozenCards: number
  expiredCards: number
  boundCards: number
  unboundCards: number
  totalBalance: number
}

// 获取卡券列表
export const getCardList = (params: CardListParams) => {
  return request.get<CardListResponse>('/admin/cards', { params })
}

// 获取卡券详情
export const getCardDetail = (id: number) => {
  return request.get<CardRecord>(`/admin/cards/${id}`)
}

// 更新卡券状态
export const updateCardStatus = (id: number, status: string) => {
  return request.put<void>(`/admin/cards/${id}/status`, { status })
}

// 获取卡券统计
export const getCardStats = () => {
  return request.get<CardStats>('/admin/cards/stats')
}
