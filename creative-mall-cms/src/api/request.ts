import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'
import router from '@/router'

// 1. 优化地址处理：确保环境变量生效，并处理末尾斜杠
let BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'
// 移除末尾的斜杠，防止与请求路径拼接出双斜杠 //
if (BASE_URL.endsWith('/')) {
  BASE_URL = BASE_URL.slice(0, -1)
}

const service: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// 请求拦截器
service.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const userStore = useUserStore()
    if (userStore.token) {
      config.headers.Authorization = `Bearer ${userStore.token}`
    }
    
    // 2. 规范化请求路径：确保 url 以 / 开头
    if (config.url && !config.url.startsWith('/') && !config.url.startsWith('http')) {
      config.url = `/${config.url}`
    }
    
    return config
  },
  (error) => {
    console.error('Request error:', error)
    return Promise.reject(error)
  }
)

// 响应拦截器
service.interceptors.response.use(
  (response: AxiosResponse) => {
    const { data } = response
    
    // 根据后端返回的 code 判断请求是否成功
    // 兼容 code 为 0 或 200 的情况
    // rawResponse: 为 true 时跳过 JSON 包装检查，直接返回原始响应数据
    if ((response.config as any).rawResponse) {
      return data
    }
    if (data.code === 0 || data.code === 200) {
      return data.data
    } else {
      // 3. 增强提示：如果后端返回了具体的业务错误信息，在这里统一拦截提示
      // 如果你希望某些特殊接口自己处理错误，可以在调用时传参控制，但通常全局提示更省心
      ElMessage.error(data.message || '业务请求失败')
      return Promise.reject(data)
    }
  },
  (error) => {
    const { response } = error
    
    if (response) {
      switch (response.status) {
        case 401: {
          const userStore = useUserStore()
          userStore.logout()
          if (!window.location.pathname.includes('/login')) {
            ElMessage.warning('登录已过期，请重新登录')
            router.push(`/login?redirect=${router.currentRoute.value.fullPath}`)
          }
          break
        }
        case 403:
          ElMessage.error('权限不足，禁止访问')
          break
        case 404:
          ElMessage.error('请求地址不存在 (404)')
          break
        case 500:
          ElMessage.error('服务器内部错误 (500)')
          break
        default:
          ElMessage.error(response.data?.message || '系统繁忙，请稍后再试')
      }
    } else {
      // 5. 处理断网或请求超时
      if (error.message.includes('timeout')) {
        ElMessage.error('网络请求超时，请检查服务器连接')
      } else {
        ElMessage.error('网络错误，无法连接到 API 服务器')
      }
    }
    
    return Promise.reject(error)
  }
)

// 封装请求方法
export const request = {
  get<T = any>(url: string, config?: AxiosRequestConfig): Promise<T> {
    return service.get(url, config) as unknown as Promise<T>
  },
  
  post<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    return service.post(url, data, config) as unknown as Promise<T>
  },
  
  put<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    return service.put(url, data, config) as unknown as Promise<T>
  },
  
  delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<T> {
    return service.delete(url, config) as unknown as Promise<T>
  },

  patch<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    return service.patch(url, data, config) as unknown as Promise<T>
  },
}

export { service }
export default request