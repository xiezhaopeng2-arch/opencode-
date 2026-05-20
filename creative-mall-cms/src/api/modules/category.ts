import request from '../request'

export interface Category {
  id: number
  name: string
  icon: string | null
  parentId: number | null
  sort: number
  status: number
  productCount: number
  createdAt: string
  updatedAt: string
}

export interface CategoryListParams {
  keyword?: string
  status?: number
  page?: number
  pageSize?: number
}

export interface CategoryListResponse {
  list: Category[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

// 获取分类列表
export const getCategoryList = (params: CategoryListParams) => {
  return request.get<CategoryListResponse>('/admin/categories', { params })
}

// 获取启用分类（下拉选择用）
export const getActiveCategories = () => {
  return request.get<Pick<Category, 'id' | 'name' | 'parentId'>[]>('/admin/categories/active')
}

// 创建分类
export const createCategory = (data: {
  name: string
  icon?: string
  parentId?: number | null
  sort?: number
  status?: number
}) => {
  return request.post<Category>('/admin/categories', data)
}

// 更新分类
export const updateCategory = (id: number, data: Partial<{
  name: string
  icon: string
  parentId: number | null
  sort: number
  status: number
}>) => {
  return request.put<Category>(`/admin/categories/${id}`, data)
}

// 删除分类
export const deleteCategory = (id: number) => {
  return request.delete<void>(`/admin/categories/${id}`)
}

// 更新分类状态
export const updateCategoryStatus = (id: number, status: number) => {
  return request.put<void>(`/admin/categories/${id}/status`, { status })
}

// 批量更新分类排序
export const updateCategorySort = (sortData: Array<{ id: number; sort: number }>) => {
  return request.put<void>('/admin/categories/sort', { sortData })
}
