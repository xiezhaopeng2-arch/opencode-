import { request } from './request'

/**
 * 搜索商品
 * @param params - 搜索参数
 * @param params.keyword - 搜索关键词
 * @param params.page - 页码，默认1
 * @param params.pageSize - 每页数量，默认10
 * @returns 搜索结果
 */
export function searchProducts(params: { keyword: string; page?: number; pageSize?: number }) {
  return request.get('/api/products/search', params)
}