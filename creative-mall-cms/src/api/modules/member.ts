import request from '../request'

export interface MemberLevel {
  id: number
  name: string
  discount: number
  minPoints: number
  maxPoints: number
  benefits: string | null
  icon: string | null
  sort: number
  status: number
  createdAt: string
  updatedAt: string
}

export interface MemberLevelListResponse {
  list: MemberLevel[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

export interface MemberStats {
  levelCount: number
  activeLevelCount: number
  totalUsersWithPoints: number
  avgTotalPoints: number
  avgAvailablePoints: number
  maxTotalPoints: number
}

// 获取会员等级列表
export const getMemberLevels = (params: {
  keyword?: string
  status?: number
  page?: number
  pageSize?: number
}) => {
  return request.get<MemberLevelListResponse>('/admin/members/levels', { params })
}

// 获取启用的会员等级（下拉选择用）
export const getActiveMemberLevels = () => {
  return request.get<Pick<MemberLevel, 'id' | 'name' | 'discount'>[]>('/admin/members/levels/active')
}

// 创建会员等级
export const createMemberLevel = (data: {
  name: string
  discount?: number
  minPoints?: number
  maxPoints?: number
  benefits?: string
  icon?: string
  sort?: number
  status?: number
}) => {
  return request.post<MemberLevel>('/admin/members/levels', data)
}

// 更新会员等级
export const updateMemberLevel = (id: number, data: Partial<{
  name: string
  discount: number
  minPoints: number
  maxPoints: number
  benefits: string
  icon: string
  sort: number
  status: number
}>) => {
  return request.put<MemberLevel>(`/admin/members/levels/${id}`, data)
}

// 删除会员等级
export const deleteMemberLevel = (id: number) => {
  return request.delete<void>(`/admin/members/levels/${id}`)
}

// 获取会员统计
export const getMemberStats = () => {
  return request.get<MemberStats>('/admin/members/stats')
}
