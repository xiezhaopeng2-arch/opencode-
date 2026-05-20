import { get, post } from './request'

/**
 * 搜索商品
 */
export function searchProducts(params: { keyword: string; page?: number; pageSize?: number }) {
  return get('/api/products/search', params)
}

/**
 * 保存搜索历史
 */
export function saveSearchHistory(params: { keyword: string }) {
  return post('/api/search-history', params, { showLoading: false })
}