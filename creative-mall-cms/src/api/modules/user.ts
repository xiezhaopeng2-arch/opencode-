import request from '../request'

export interface User {
  id: number
  openid?: string
  unionid?: string
  phone?: string
  nickname?: string
  avatar?: string
  gender: number
  points: number
  balance: number
  status: number
  birthday?: string
  email?: string
  loginType: string
  emailVerified: boolean
  createdAt: string
  updatedAt: string
}

export interface UserListParams {
  keyword?: string
  page?: number
  pageSize?: number
}

export interface UserListResponse {
  list: User[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

// 获取用户列表
export const getUserList = (params: UserListParams) => {
  return request.get<UserListResponse>('/admin/users', { params })
}

// 获取用户详情
export const getUserDetail = (id: number) => {
  return request.get<User>(`/admin/users/${id}`)
}