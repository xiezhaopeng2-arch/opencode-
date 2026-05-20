// 卡券相关 API
import { get, post } from './request'

export interface CardInfo {
  id: number
  cardNo: string
  balance: number
  status: string
  expiryDate: string | null
  lastUsedAt: string | null
  createdAt: string
}

export interface CardDetail extends CardInfo {
  transactions: CardTransaction[]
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

export interface CardListResponse {
  cards: CardInfo[]
  totalBalance: number
}

export interface CardCheckResult {
  valid: boolean
  message: string
  balance?: number
  cardNo?: string
}

// 获取卡券列表
export const getCardList = () => {
  return get<CardListResponse>('/api/cards')
}

// 获取卡券详情
export const getCardDetail = (id: number) => {
  return get<CardDetail>(`/api/cards/${id}`)
}

// 获取卡券交易记录
export const getCardTransactions = (id: number) => {
  return get<{ transactions: CardTransaction[] }>(`/api/cards/${id}/transactions`)
}

// 绑定卡券
export const bindCard = (cardNo: string, pin?: string) => {
  return post<CardInfo>('/api/cards/bind', { cardNo, pin })
}

// 解绑卡券
export const unbindCard = (id: number) => {
  return post<void>(`/api/cards/${id}/unbind`)
}

// 检查卡券有效性
export const checkCard = (id: number) => {
  return post<CardCheckResult>(`/api/cards/${id}/check`)
}

export const cardApi = {
  getList: getCardList,
  getDetail: getCardDetail,
  getTransactions: getCardTransactions,
  bind: bindCard,
  unbind: unbindCard,
  check: checkCard,
}
