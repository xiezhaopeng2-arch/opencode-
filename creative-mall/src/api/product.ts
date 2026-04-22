// 商品相关 API
import { get } from './request'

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
  skus?: ProductSku[]
}

export interface ProductSku {
  id: number
  name: string
  price: string
  stock: number
  image?: string
  attributes?: Record<string, string>
}

export interface Category {
  id: number
  name: string
  icon?: string
  parentId?: number
  children?: Category[]
}

export interface Banner {
  id: number
  title: string
  image: string
  type: number
  linkType: number
  linkValue?: string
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

// 获取分类树
export const getCategories = () => {
  return get<Category[]>('/api/categories')
}

// 获取商品列表
export const getProducts = (params?: {
  categoryId?: number
  keyword?: string
  page?: number
  pageSize?: number
  sort?: string
}) => {
  return get<ProductListResponse>('/api/products', params)
}

// 获取商品详情
export const getProductDetail = (id: number) => {
  return get<Product>(`/api/products/${id}`)
}

// 获取SKU列表
export const getProductSkus = (productId: number) => {
  return get<ProductSku[]>(`/api/products/${productId}/skus`)
}

// 获取轮播图
export const getBanners = (type?: number) => {
  return get<Banner[]>('/api/banners', type ? { type } : undefined)
}

// 获取推荐商品
export const getRecommendProducts = (limit = 10) => {
  return get<Product[]>('/api/products/recommend', { limit })
}
