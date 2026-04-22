// 评论相关 API
import { get, post, put, del } from './request'

export interface ReviewUser {
  nickname: string
  avatar: string
}

export interface Review {
  id: number
  userId: number
  user: ReviewUser
  rating: number
  content: string
  images: string[]
  isAnonymous: boolean
  createdAt: string
}

export interface ReviewStatistics {
  total: number
  averageRating: number
  goodRate: number
  ratingDistribution: {
    '5': number
    '4': number
    '3': number
    '2': number
    '1': number
  }
}

export interface ReviewListResponse {
  list: Review[]
  pagination: {
    page: number
    pageSize: number
    total: number
  }
  statistics: ReviewStatistics
}

export interface UserReview {
  id: number
  productId: number
  product: {
    name: string
    image: string
    price: number
  }
  rating: number
  content: string
  images: string[]
  createdAt: string
}

export interface UserReviewListResponse {
  list: UserReview[]
  pagination: {
    page: number
    pageSize: number
    total: number
  }
}

export interface ReviewDetail {
  id: number
  productId: number
  userId: number
  user: ReviewUser
  rating: number
  content: string
  images: string[]
  isAnonymous: boolean
  createdAt: string
  product: {
    name: string
    image: string
    price: number
  }
}

export interface CreateReviewData {
  productId: number
  orderId?: number
  rating: number
  content: string
  images: string[]
  isAnonymous: boolean
}

/**
 * 提交评论
 */
export const createReview = (data: CreateReviewData) => {
  return post<{ id: number }>('/api/reviews', data)
}

/**
 * 获取商品评论列表
 */
export const getProductReviews = (
  productId: number,
  params?: {
    page?: number
    pageSize?: number
    sortBy?: 'newest' | 'rating' | 'oldest'
    hasImage?: boolean
    rating?: number
  }
) => {
  return get<ReviewListResponse>(`/api/products/${productId}/reviews`, params)
}

/**
 * 获取用户评论列表
 */
export const getUserReviews = (
  userId: number,
  params?: {
    page?: number
    pageSize?: number
  }
) => {
  return get<UserReviewListResponse>(`/api/users/${userId}/reviews`, params)
}

/**
 * 获取评论详情
 */
export const getReviewDetail = (reviewId: number) => {
  return get<ReviewDetail>(`/api/reviews/${reviewId}`)
}

/**
 * 删除评论
 */
export const deleteReview = (reviewId: number) => {
  return del<{ message: string }>(`/api/reviews/${reviewId}`)
}

/**
 * 上传评论图片
 */
export const uploadReviewImages = (filePath: string) => {
  return new Promise<string>((resolve, reject) => {
    uni.uploadFile({
      url: `${import.meta.env.VITE_API_BASE_URL}/api/upload/review-images`,
      filePath,
      name: 'file',
      header: {
        Authorization: `Bearer ${uni.getStorageSync('token')}`
      },
      success: (res) => {
        const data = JSON.parse(res.data)
        if (data.success) {
          resolve(data.data.url)
        } else {
          reject(new Error(data.message || '上传失败'))
        }
      },
      fail: (error) => {
        reject(error)
      }
    })
  })
}