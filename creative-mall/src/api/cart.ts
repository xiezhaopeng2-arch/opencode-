// 购物车相关 API
import { get, post, put, del } from './request'

export interface CartItem {
  id: number
  productId: number
  skuId: number | null
  productName: string
  skuName: string | null
  image: string
  price: string
  stock: number
  quantity: number
  selected: boolean
}

export interface CartResponse {
  items: CartItem[]
  totalAmount: string
  totalCount: number
  selectedCount: number
  selectedAmount: string
}

// 获取购物车
export const getCart = () => {
  return get<CartResponse>('/api/cart')
}

// 加入购物车
export const addCart = (productId: number, skuId: number | null, quantity: number) => {
  return post<CartResponse>('/api/cart/items', { productId, skuId, quantity })
}

// 更新数量
export const updateCartQuantity = (id: number, quantity: number) => {
  return put<CartResponse>(`/api/cart/items/${id}`, { quantity })
}

// 删除购物车项
export const removeCartItem = (id: number) => {
  return del<CartResponse>(`/api/cart/items/${id}`)
}

// 切换选中
export const toggleCartSelect = (id: number, selected: boolean) => {
  return put<CartResponse>(`/api/cart/items/${id}/select`, { selected })
}

// 全选
export const selectAllCart = (selected: boolean) => {
  return put<CartResponse>('/api/cart/select-all', { selected })
}

// 清空已选
export const clearSelectedCart = () => {
  return del<CartResponse>('/api/cart/clear-selected')
}
