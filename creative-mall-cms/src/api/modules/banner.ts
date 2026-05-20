import request from '../request'

export interface Banner {
  id: number
  title: string
  image: string
  type: number
  linkType: number
  linkValue: string | null
  sort: number
  status: number
  startTime: string | null
  endTime: string | null
  createdAt: string
  updatedAt: string
}

export interface BannerListParams {
  title?: string
  status?: number
  type?: number
  page?: number
  pageSize?: number
}

export interface BannerListResponse {
  list: Banner[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

// 获取轮播图列表
export const getBannerList = (params: BannerListParams) => {
  return request.get<BannerListResponse>('/admin/banners', { params })
}

// 创建轮播图
export const createBanner = (data: {
  title: string
  image: string
  type?: number
  linkType?: number
  linkValue?: string
  sort?: number
  status?: number
  startTime?: string
  endTime?: string
}) => {
  return request.post<Banner>('/admin/banners', data)
}

// 更新轮播图
export const updateBanner = (id: number, data: Partial<{
  title: string
  image: string
  type: number
  linkType: number
  linkValue: string
  sort: number
  status: number
  startTime: string
  endTime: string
}>) => {
  return request.put<Banner>(`/admin/banners/${id}`, data)
}

// 删除轮播图
export const deleteBanner = (id: number) => {
  return request.delete<void>(`/admin/banners/${id}`)
}

// 更新轮播图状态
export const updateBannerStatus = (id: number, status: number) => {
  return request.put<void>(`/admin/banners/${id}/status`, { status })
}

// 批量更新轮播图排序
export const updateBannerSort = (sortData: Array<{ id: number; sort: number }>) => {
  return request.put<void>('/admin/banners/sort', { sortData })
}
