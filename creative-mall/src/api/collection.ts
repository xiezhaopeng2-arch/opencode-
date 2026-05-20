import { get, post, del } from '../api/request'

export interface CollectionItem {
  id: number
  productId: number
  name: string
  price: number
  salePrice: number
  image: string
  sales: number
  stock: number
  status: number
  createdAt: string
}

export interface CollectionListResponse {
  list: CollectionItem[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

/**
 * 获取收藏列表（分页）
 */
export function getCollections(params: { page: number; pageSize: number }) {
  return get<CollectionListResponse>('/api/collection/list', params, { showLoading: false })
}

/**
 * 添加收藏
 */
export function addCollection(productId: number) {
  return post<{ success: boolean; message: string }>('/api/collection/add', { productId })
}

/**
 * 取消收藏
 */
export function removeCollection(productId: number) {
  return del<{ success: boolean; message: string }>(`/api/collection/remove/${productId}`)
}

/**
 * 批量取消收藏
 */
export function removeCollections(productIds: number[]) {
  return post<{ success: boolean; message: string }>('/api/collection/remove-batch', { productIds })
}

/**
 * 检查是否已收藏
 */
export function checkCollected(productId: number) {
  return get<{ collected: boolean }>(`/api/collection/check/${productId}`, undefined, { showLoading: false })
}
