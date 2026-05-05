import request from '../request'

export interface AdminLoginParams {
  username: string
  password: string
}

export interface AdminLoginResponse {
  token: string
  admin: {
    id: number
    username: string
    nickname: string
    role: string
  }
}

export const adminLogin = (data: AdminLoginParams) => {
  return request.post<AdminLoginResponse>('/admin/login', data)
}

export const getAdminInfo = () => {
  return request.get<AdminLoginResponse['admin']>('/admin/profile')
}