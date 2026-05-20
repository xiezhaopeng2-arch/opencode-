// 用户相关 API
import { get, post, put, del } from './request'

export interface UserInfo {
  id: number
  openid?: string
  phone?: string
  nickname?: string
  avatar?: string
  gender?: number
  birthday?: string
  email?: string
  points: number
  balance: string
}

export interface LoginResponse {
  token: string
  userInfo: UserInfo
}

export interface Address {
  id: number
  consignee: string
  phone: string
  province: string
  city: string
  district: string
  address: string
  isDefault: boolean
}

// 微信登录
export const wxLogin = (code: string) => {
  return post<LoginResponse>('/api/auth/wx-login', { code })
}

// 获取用户信息
export const getUserProfile = () => {
  return get<UserInfo>('/api/user/profile')
}

// 更新用户信息
export const updateUserProfile = (data: Partial<UserInfo>) => {
  return put<UserInfo>('/api/user/profile', data)
}

// 获取收货地址列表
export const getAddresses = () => {
  return get<Address[]>('/api/user/addresses')
}

// 新增收货地址
export const addAddress = (data: Omit<Address, 'id'>) => {
  return post<Address>('/api/user/addresses', data)
}

// 更新收货地址
export const updateAddress = (id: number, data: Partial<Address>) => {
  return put<Address>(`/api/user/addresses/${id}`, data)
}

// 删除收货地址
export const deleteAddress = (id: number) => {
  return del<void>(`/api/user/addresses/${id}`)
}

// 上传头像
export const uploadAvatar = (filePath: string): Promise<{ avatarUrl: string }> => {
  return new Promise((resolve, reject) => {
    const token = uni.getStorageSync('token')
    
    uni.uploadFile({
      url: '/api/user/avatar',
      filePath,
      name: 'avatar',
      header: {
        Authorization: `Bearer ${token}`
      },
      success: (res) => {
        if (res.statusCode === 200) {
          const data = JSON.parse(res.data)
          if (data.code === 0) {
            resolve(data.data)
          } else {
            reject(new Error(data.message || '上传失败'))
          }
        } else {
          reject(new Error('上传失败'))
        }
      },
      fail: (error) => {
        reject(new Error(error.errMsg || '上传失败'))
      }
    })
  })
}

// 获取资料完整性
export const getProfileCompleteness = () => {
  return get<{
    completeness: number
    missingFields: string[]
    suggestions: string[]
  }>('/api/user/profile/completeness')
}

// 邮箱密码登录
export const emailLogin = (data: { email: string; password: string }) => {
  return post<LoginResponse>('/api/auth/email-login', data)
}

// 邮箱密码注册
export const emailRegister = (data: { 
  email: string; 
  password: string; 
  nickname?: string;
}) => {
  return post<LoginResponse>('/api/auth/email-register', data)
}

// 发送密码重置验证码
export const sendResetCode = (data: { email: string }) => {
  return post<{ message: string }>('/api/auth/send-reset-code', data)
}

// 重置密码（需要验证码）
export const resetPassword = (data: {
  email: string;
  newPassword: string;
  verificationCode: string;
}) => {
  return post<{ message: string }>('/api/auth/reset-password', data)
}
