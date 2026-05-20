import request from '../request'

export interface MessageUser {
  nickname: string
  avatar: string
}

export interface CustomerServiceMessage {
  id: number
  userId: number
  user: MessageUser
  orderId?: number | null
  content: string
  type: string
  status: string
  replyContent?: string | null
  replyTime?: string | null
  replyUserId?: number | null
  createdAt: string
}

export interface MessageListParams {
  keyword?: string
  userId?: number
  status?: string
  page?: number
  pageSize?: number
}

export interface MessageListResponse {
  list: CustomerServiceMessage[]
  pagination: {
    page: number
    pageSize: number
    total: number
  }
}

export interface StatisticsResponse {
  total: number
  pending: number
  replied: number
  read: number
}

// 获取客服消息列表
export const getCustomerServiceMessages = (params: MessageListParams) => {
  return request.get<MessageListResponse>('/admin/customer-service/messages', { params })
}

// 回复客服消息
export const replyCustomerServiceMessage = (id: number, content: string) => {
  return request.post(`/admin/customer-service/messages/${id}/reply`, { content })
}

// 更新消息状态
export const updateMessageStatus = (id: number, status: string) => {
  return request.put(`/admin/customer-service/messages/${id}/status`, { status })
}

// 获取统计数据
export const getCustomerServiceStatistics = () => {
  return request.get<StatisticsResponse>('/admin/customer-service/statistics')
}
