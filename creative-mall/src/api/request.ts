// API 请求封装

interface RequestConfig {
  url: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  data?: Record<string, any>
  header?: Record<string, string>
  showLoading?: boolean
  showError?: boolean
}

interface Response<T = any> {
  code: number
  message: string
  data: T
}

// API 基础地址
const BASE_URL = import.meta.env.VITE_API_BASE_URL || ''

// 请求拦截器
const requestInterceptor = (config: RequestConfig): RequestConfig => {
  // 添加 token
  const token = uni.getStorageSync('token')
  if (token) {
    config.header = {
      ...config.header,
      Authorization: `Bearer ${token}`
    }
  }
  return config
}

// 响应拦截器
const responseInterceptor = <T>(response: UniApp.RequestSuccessCallbackResult): Response<T> => {
  const data = response.data as Response<T>

  if (data.code === 0) {
    return data
  }

  // 处理错误
  if (data.code === 401) {
    uni.removeStorageSync('token')
    uni.navigateTo({ url: '/pages/user/login' })
  }
  
  if (data.code === 403) {
    // 权限不足，可能是管理员token访问用户接口
    uni.showToast({ title: '权限不足', icon: 'none' })
  }

  throw new Error(data.message || '请求失败')
}

// 封装请求方法
export const request = async <T = any>(config: RequestConfig): Promise<T> => {
  const { showLoading = true, showError = true } = config
  
  if (showLoading) {
    uni.showLoading({ title: '加载中...' })
  }
  
  try {
    const processedConfig = requestInterceptor(config)
    
    const response = await new Promise<UniApp.RequestSuccessCallbackResult>((resolve, reject) => {
      uni.request({
        url: BASE_URL + processedConfig.url,
        method: processedConfig.method || 'GET',
        data: processedConfig.data,
        header: {
          'Content-Type': 'application/json',
          ...processedConfig.header
        },
        success: resolve,
        fail: reject
      })
    })
    
    const result = responseInterceptor<T>(response)
    return result.data
  } catch (error: any) {
    if (showError) {
      uni.showToast({
        title: error.message || '网络错误',
        icon: 'none'
      })
    }
    throw error
  } finally {
    if (showLoading) {
      uni.hideLoading()
    }
  }
}

// GET 请求
export const get = <T = any>(url: string, params?: Record<string, any>, config?: Partial<RequestConfig>): Promise<T> => {
  return request<T>({
    url,
    method: 'GET',
    data: params,
    ...config
  })
}

// POST 请求
export const post = <T = any>(url: string, data?: Record<string, any>, config?: Partial<RequestConfig>): Promise<T> => {
  return request<T>({
    url,
    method: 'POST',
    data,
    ...config
  })
}

// PUT 请求
export const put = <T = any>(url: string, data?: Record<string, any>, config?: Partial<RequestConfig>): Promise<T> => {
  return request<T>({
    url,
    method: 'PUT',
    data,
    ...config
  })
}

// DELETE 请求
export const del = <T = any>(url: string, data?: Record<string, any>, config?: Partial<RequestConfig>): Promise<T> => {
  return request<T>({
    url,
    method: 'DELETE',
    data,
    ...config
  })
}