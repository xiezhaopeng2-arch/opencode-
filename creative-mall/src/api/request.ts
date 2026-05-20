// API 请求封装

interface RequestConfig {
  url: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  data?: Record<string, any>
  header?: Record<string, string>
  showLoading?: boolean
  showError?: boolean
}

// 修复点：泛型 T 必须带 = any 默认值
interface Response<T = any> {
  code: number
  message: string
  data: T
}

// 1. 地址逻辑优化：确保环境变量生效，手动设置默认值作为兜底
let BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://47.99.34.110/api'

// 处理路径末尾的斜杠，防止拼接出 //
if (BASE_URL.endsWith('/')) {
  BASE_URL = BASE_URL.slice(0, -1)
}

// 请求计数器
let requestCount = 0

// 请求拦截器
const requestInterceptor = (config: RequestConfig): RequestConfig => {
  const token = uni.getStorageSync('token')
  if (token) {
    config.header = {
      ...config.header,
      Authorization: `Bearer ${token}`
    }
  }
  
  // 2. 自动修正 URL 开头的斜杠
  if (!config.url.startsWith('/')) {
    config.url = '/' + config.url
  }
  
  return config
}

// 响应拦截器
const responseInterceptor = <T>(response: UniApp.RequestSuccessCallbackResult): Response<T> => {
  if (response.statusCode !== 200) {
    throw new Error(`网络请求失败: ${response.statusCode}`)
  }

  const data = response.data as Response<T>

  // 兼容 code 为 0 或 200 的成功状态
  if (data.code === 0 || data.code === 200) {
    return data
  }

  if (data.code === 401) {
    uni.removeStorageSync('token')
    uni.navigateTo({ url: '/pages/user/login' })
  }
  
  if (data.code === 403) {
    uni.showToast({ title: '权限不足', icon: 'none' })
  }

  throw new Error(data.message || '业务逻辑错误')
}

// 封装核心请求方法
export const request = async <T = any>(config: RequestConfig): Promise<T> => {
  const { showLoading = true, showError = true } = config
  
  if (showLoading) {
    requestCount++
    uni.showLoading({ title: '加载中...', mask: true })
  }
  
  try {
    const processedConfig = requestInterceptor(config)
    
    const response = await new Promise<UniApp.RequestSuccessCallbackResult>((resolve, reject) => {
      console.log('[REQUEST]', processedConfig.method, BASE_URL + processedConfig.url, 'data:', JSON.stringify(processedConfig.data))
      uni.request({
        url: BASE_URL + processedConfig.url,
        method: processedConfig.method || 'GET',
        data: processedConfig.data,
        header: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          ...processedConfig.header
        },
        success: (res) => {
          console.log('[RESPONSE]', res.statusCode, res.data)
          resolve(res)
        },
        fail: (err) => {
          reject(new Error(err.errMsg || '无法连接到服务器'))
        }
      })
    })
    
    const result = responseInterceptor<T>(response)
    return result.data
  } catch (error: any) {
    if (showError) {
      uni.showToast({
        title: error.message || '网络繁忙',
        icon: 'none'
      })
    }
    throw error
  } finally {
    if (showLoading) {
      requestCount--
      if (requestCount <= 0) {
        requestCount = 0
        uni.hideLoading()
      }
    }
  }
}

// --- 以下是 user.ts 需要的导出方法 ---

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