// 客服相关 API
import { get, post } from './request'

export interface CustomerServiceMessage {
  id: number
  userId: number
  content: string
  type: string // text / image
  status: string // pending / replied / read
  replyContent?: string | null
  replyTime?: string | null
  createdAt: string
}

export interface SendMessageParams {
  content: string
  type: string
  orderId?: number
}

// 发送客服消息
export const sendCustomerServiceMessage = (data: SendMessageParams) => {
  return post<CustomerServiceMessage>('/customer-service/messages', data)
}

// 获取客服消息列表
export const getCustomerServiceMessages = (params?: { page?: number; pageSize?: number }) => {
  return get<{
    list: CustomerServiceMessage[]
    pagination: { page: number; pageSize: number; total: number }
  }>('/customer-service/messages', params)
}

// 上传客服图片
export const uploadCustomerServiceImage = (filePath: string) => {
  return new Promise<{ url: string }>((resolve, reject) => {
    uni.uploadFile({
      url: (import.meta.env.VITE_API_BASE_URL || 'http://47.99.34.110/api') + '/customer-service/upload',
      filePath,
      name: 'file',
      header: {
        Authorization: `Bearer ${uni.getStorageSync('token')}`,
      },
      success: (res) => {
        try {
          const data = JSON.parse(res.data)
          if (data.code === 0) {
            resolve(data.data)
          } else {
            reject(new Error(data.message || '上传失败'))
          }
        } catch {
          reject(new Error('解析响应失败'))
        }
      },
      fail: (err) => {
        reject(new Error(err.errMsg || '上传失败'))
      },
    })
  })
}
