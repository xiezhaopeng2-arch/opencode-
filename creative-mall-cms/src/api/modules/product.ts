import request from '../request'

export interface Product {
  id: number
  name: string
  subtitle?: string
  price: string
  salePrice: string
  stock: number
  sales: number
  images: string[]
  content?: string
  tags?: string
  categoryId: number
  categoryName?: string
  status: number
  createdAt: string
}

export interface ProductListParams {
  keyword?: string
  categoryId?: number
  status?: number
  page?: number
  pageSize?: number
}

export interface ProductListResponse {
  list: Product[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

// 获取商品列表
export const getProductList = (params: ProductListParams) => {
  return request.get<ProductListResponse>('/api/products', { params })
}

// 获取商品详情
export const getProductDetail = (id: number) => {
  return request.get<Product>(`/api/products/${id}`)
}

// 创建商品
export const createProduct = (data: Partial<Product>) => {
  return request.post<Product>('/api/admin/products', data)
}

// 更新商品
export const updateProduct = (id: number, data: Partial<Product>) => {
  return request.put<Product>(`/api/admin/products/${id}`, data)
}

// 删除商品
export const deleteProduct = (id: number) => {
  return request.delete<void>(`/api/admin/products/${id}`)
}

// 更新商品状态
export const updateProductStatus = (id: number, status: number) => {
  return request.put<void>(`/api/admin/products/${id}/status`, { status })
}