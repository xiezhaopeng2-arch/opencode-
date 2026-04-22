import request from '../request'

export interface ReviewUser {
  nickname: string
  avatar: string
}

export interface ReviewProduct {
  name: string
}

export interface Review {
  id: number
  productId: number
  product: ReviewProduct
  userId: number
  user: ReviewUser
  rating: number
  content: string
  status: number
  createdAt: string
}

export interface ReviewListParams {
  keyword?: string
  productId?: number
  userId?: number
  status?: number
  page?: number
  pageSize?: number
}

export interface ReviewListResponse {
  list: Review[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

// 获取评论列表
export const getReviewList = (params: ReviewListParams) => {
  return request.get<ReviewListResponse>('/api/admin/reviews', { params })
}

// 获取评论详情
export const getReviewDetail = (id: number) => {
  return request.get<Review>(`/api/admin/reviews/${id}`)
}

// 更新评论状态
export const updateReviewStatus = (id: number, status: number) => {
  return request.put<void>(`/api/admin/reviews/${id}/status`, { status })
}

// 删除评论
export const deleteReview = (id: number) => {
  return request.delete<void>(`/api/admin/reviews/${id}`)
}

// 批量删除评论
export const batchDeleteReviews = (ids: number[]) => {
  return request.post<void>('/api/admin/reviews/batch-delete', { ids })
}