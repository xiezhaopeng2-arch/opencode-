import { get, post, del } from '../api/request'

export interface FootprintItem {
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
  date: string
}

export interface FootprintListResponse {
  list: FootprintItem[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

/**
 * 获取浏览历史（分页）
 */
export function getFootprints(params: { page: number; pageSize: number }) {
  return get<FootprintListResponse>('/api/footprint/list', params, { showLoading: false })
}

/**
 * 清除浏览历史
 */
export function clearFootprints() {
  return del<{ success: boolean; message: string }>('/api/footprint/clear')
}

/**
 * 记录商品浏览
 */
export function recordFootprint(productId: number) {
  return post<{ message: string }>('/api/footprint/record', { productId }, { showLoading: false, showError: false })
}
