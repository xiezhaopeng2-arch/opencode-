import { request } from './request'

/**
 * 保存搜索历史
 * @param params - 搜索历史参数
 * @param params.keyword - 搜索关键词
 * @returns 保存结果
 */
export function saveSearchHistory(params: { keyword: string }) {
  return request.post('/api/search-history', params)
}