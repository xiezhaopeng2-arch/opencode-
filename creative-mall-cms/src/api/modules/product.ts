import request from '../request'

export interface ProductSku {
  id?: number
  name: string
  price: number
  stock: number
  skuCode?: string
  image?: string
  attributes: Record<string, string> // 如 {"颜色": "红色", "尺寸": "L"}
  status?: number
}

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
  skus?: ProductSku[]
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
  return request.get<ProductListResponse>('/admin/products', { params })
}

// 获取商品详情
export const getProductDetail = (id: number) => {
  return request.get<Product>(`/admin/products/${id}`)
}

// 创建商品
export const createProduct = (data: Partial<Product> & { skus?: ProductSku[] }) => {
  return request.post<Product>('/admin/products', data)
}

// 更新商品
export const updateProduct = (id: number, data: Partial<Product> & { skus?: ProductSku[] }) => {
  return request.put<Product>(`/admin/products/${id}`, data)
}

// 删除商品
export const deleteProduct = (id: number) => {
  return request.delete<void>(`/admin/products/${id}`)
}

// 更新商品状态
export const updateProductStatus = (id: number, status: number) => {
  return request.put<void>(`/admin/products/${id}/status`, { status })
}

// ==================== SKU管理 ====================

export interface Sku {
  id: number
  productId: number
  name: string
  price: number
  stock: number
  skuCode?: string | null
  image?: string | null
  attributes?: string | null
  status: number
  createdAt: string
  updatedAt: string
}

// 获取商品SKU列表
export const getProductSkus = (productId: number) => {
  return request.get<Sku[]>(`/admin/products/${productId}/skus`)
}

// 创建商品SKU
export const createProductSku = (productId: number, data: {
  name: string
  price: number
  stock?: number
  skuCode?: string
  image?: string
  attributes?: string
  status?: number
}) => {
  return request.post<Sku>(`/admin/products/${productId}/skus`, data)
}

// 更新商品SKU
export const updateProductSku = (productId: number, skuId: number, data: Partial<{
  name: string
  price: number
  stock: number
  skuCode: string
  image: string
  attributes: string
  status: number
}>) => {
  return request.put<Sku>(`/admin/products/${productId}/skus/${skuId}`, data)
}

// 删除商品SKU
export const deleteProductSku = (productId: number, skuId: number) => {
  return request.delete<void>(`/admin/products/${productId}/skus/${skuId}`)
}