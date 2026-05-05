/**
 * 统一请求封装 (基于 uni.request)
 * 支持两种导入方式:
 *   import request from '@/utils/request'  -> request.get/post
 *   import { get, post } from '@/utils/request' -> get/post
 */

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'

interface RequestOptions {
  url: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  data?: Record<string, any>
  header?: Record<string, string>
}

function request<T = any>(options: RequestOptions): Promise<T> {
  const { url, method = 'GET', data, header = {} } = options

  // 自动携带 token
  const token = uni.getStorageSync('token')
  const authHeader = token ? { Authorization: `Bearer ${token}` } : {}

  return new Promise((resolve, reject) => {
    uni.request({
      url: `${BASE_URL}${url}`,
      method,
      data,
      header: {
        'Content-Type': 'application/json',
        ...authHeader,
        ...header,
      },
      success: (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data as T)
        } else if (res.statusCode === 401) {
          uni.removeStorageSync('token')
          uni.redirectTo({ url: '/pages/login/index' })
          reject(new Error('登录已过期，请重新登录'))
        } else {
          reject(new Error((res.data as any)?.message || '请求失败'))
        }
      },
      fail: (err) => {
        reject(new Error('网络请求失败'))
      },
    })
  })
}

// 快捷方法
export const get = <T = any>(url: string, data?: Record<string, any>) =>
  request<T>({ url, method: 'GET', data })

export const post = <T = any>(url: string, data?: Record<string, any>) =>
  request<T>({ url, method: 'POST', data })

export const put = <T = any>(url: string, data?: Record<string, any>) =>
  request<T>({ url, method: 'PUT', data })

export const del = <T = any>(url: string, data?: Record<string, any>) =>
  request<T>({ url, method: 'DELETE', data })

// 默认导出 (兼容 request.get/post 写法)
export default {
  get,
  post,
  put,
  delete: del,
  request,
}
