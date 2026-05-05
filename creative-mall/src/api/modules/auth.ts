import { post } from '../request'

export interface WxLoginParams {
  code: string
  encryptedData?: string
  iv?: string
}

export interface UserInfo {
  id: number
  nickname: string
  avatar: string
  points: number
}

interface WxLoginResponse {
  token: string
  userInfo: UserInfo
}

export const wxLogin = (data: WxLoginParams) => {
  return post<WxLoginResponse>('/api/auth/wx-login', data)
}