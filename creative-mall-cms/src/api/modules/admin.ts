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

// ==================== 管理员管理 ====================

export interface AdminUser {
  id: number
  username: string
  nickname: string | null
  role: string
  status: number
  createdAt: string
  updatedAt: string
}

export interface AdminListResponse {
  list: AdminUser[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

// 获取管理员列表
export const getAdminList = (params: {
  keyword?: string
  role?: string
  status?: number
  page?: number
  pageSize?: number
}) => {
  return request.get<AdminListResponse>('/admin/system/admins', { params })
}

// 创建管理员
export const createAdmin = (data: {
  username: string
  password: string
  nickname?: string
  role?: string
}) => {
  return request.post<AdminUser>('/admin/system/admins', data)
}

// 更新管理员
export const updateAdmin = (id: number, data: Partial<{
  nickname: string
  role: string
  status: number
  password: string
}>) => {
  return request.put<AdminUser>(`/admin/system/admins/${id}`, data)
}

// 删除管理员
export const deleteAdmin = (id: number) => {
  return request.delete<void>(`/admin/system/admins/${id}`)
}

// ==================== 操作日志 ====================

export interface OperationLog {
  id: number
  adminId: number
  adminName: string | null
  action: string
  resource: string
  resourceId: number | null
  details: string | null
  ip: string | null
  createdAt: string
}

export interface LogListResponse {
  list: OperationLog[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

// 获取操作日志列表
export const getOperationLogs = (params: {
  adminId?: number
  action?: string
  resource?: string
  page?: number
  pageSize?: number
}) => {
  return request.get<LogListResponse>('/admin/system/logs', { params })
}