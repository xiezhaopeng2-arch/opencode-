import { get, put, del } from '../api/request'

export interface MessageItem {
  id: number
  title: string
  content: string
  type: string
  isRead: boolean
  createdAt: string
}

export interface MessageListResponse {
  list: MessageItem[]
  unreadCount: number
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

/**
 * 获取消息列表（分页）
 */
export function getMessages(params: {
  page: number
  pageSize: number
  type?: string
  isRead?: boolean
}) {
  return get<MessageListResponse>('/api/user/messages', params, { showLoading: false })
}

/**
 * 获取未读消息数量
 */
export function getUnreadCount() {
  return get<{ count: number }>('/api/user/messages/unread-count', undefined, { showLoading: false })
}

/**
 * 获取消息详情
 */
export function getMessageDetail(id: number) {
  return get<MessageItem>(`/api/user/messages/${id}`, undefined, { showLoading: false })
}

/**
 * 标记消息为已读
 */
export function markMessageRead(id: number) {
  return put<{ success: boolean; message: string }>(`/api/user/messages/${id}/read`)
}

/**
 * 全部标记为已读
 */
export function markAllMessagesRead() {
  return put<{ success: boolean; message: string }>('/api/user/messages/read-all')
}

/**
 * 删除消息
 */
export function deleteMessage(id: number) {
  return del<{ success: boolean; message: string }>(`/api/user/messages/${id}`)
}
