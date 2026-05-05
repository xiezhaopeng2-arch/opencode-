// 购物车状态管理

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import * as cartApi from '@/api/cart'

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

export const useCartStore = defineStore('cart', () => {
  const items = ref<CartItem[]>([])
  const loading = ref(false)
  const initialized = ref(false)

  const totalCount = computed(() => {
    return items.value.reduce((sum, item) => sum + item.quantity, 0)
  })

  const selectedItems = computed(() => {
    return items.value.filter(item => item.selected)
  })

  const selectedCount = computed(() => {
    return selectedItems.value.reduce((sum, item) => sum + item.quantity, 0)
  })

  const totalPrice = computed(() => {
    return selectedItems.value.reduce((sum, item) => sum + parseFloat(item.price) * item.quantity, 0).toFixed(2)
  })

  const isAllSelected = computed(() => {
    return items.value.length > 0 && items.value.every(item => item.selected)
  })

  const isEmpty = computed(() => items.value.length === 0)

  const fetchCart = async () => {
    loading.value = true
    try {
      const data = await cartApi.getCart()
      // 处理图片相对路径：拼接基础 URL
      const baseUrl = import.meta.env.VITE_API_BASE_URL || ''
      items.value = data.items.map(item => ({
        ...item,
        image: item.image && !item.image.startsWith('http') && baseUrl
          ? `${baseUrl.replace(/\/$/, '')}/${item.image.replace(/^\//, '')}`
          : item.image
      }))
      initialized.value = true
    } catch (e: any) {
      console.error('获取购物车失败:', e)
    } finally {
      loading.value = false
    }
  }

  const addItem = async (productId: number, skuId: number | null, quantity: number) => {
    try {
      await cartApi.addCart(productId, skuId, quantity)
      await fetchCart()
    } catch (e: any) {
      uni.showToast({ title: e.message || '加入购物车失败', icon: 'none' })
      throw e
    }
  }

  const updateQuantity = async (id: number, quantity: number) => {
    if (quantity <= 0) {
      await removeItem(id)
      return
    }
    try {
      await cartApi.updateCartQuantity(id, quantity)
      const item = items.value.find(i => i.id === id)
      if (item) {
        item.quantity = quantity
      }
    } catch (e: any) {
      uni.showToast({ title: e.message || '更新数量失败', icon: 'none' })
    }
  }

  const removeItem = async (id: number) => {
    try {
      await cartApi.removeCartItem(id)
      const index = items.value.findIndex(i => i.id === id)
      if (index > -1) {
        items.value.splice(index, 1)
      }
    } catch (e: any) {
      uni.showToast({ title: e.message || '删除失败', icon: 'none' })
    }
  }

  const toggleSelect = async (id: number) => {
    const item = items.value.find(i => i.id === id)
    if (!item) return
    
    const newSelected = !item.selected
    try {
      await cartApi.toggleCartSelect(id, newSelected)
      item.selected = newSelected
    } catch (e: any) {
      uni.showToast({ title: e.message || '操作失败', icon: 'none' })
    }
  }

  const toggleSelectAll = async () => {
    const newSelected = !isAllSelected.value
    try {
      await cartApi.selectAllCart(newSelected)
      items.value.forEach(item => {
        item.selected = newSelected
      })
    } catch (e: any) {
      uni.showToast({ title: e.message || '操作失败', icon: 'none' })
    }
  }

  const removeSelected = async () => {
    if (selectedItems.value.length === 0) return
    
    try {
      await cartApi.clearSelectedCart()
      items.value = items.value.filter(item => !item.selected)
    } catch (e: any) {
      uni.showToast({ title: e.message || '删除失败', icon: 'none' })
    }
  }

  const clearCart = () => {
    items.value = []
  }

  return {
    items,
    loading,
    initialized,
    totalCount,
    selectedItems,
    selectedCount,
    totalPrice,
    isAllSelected,
    isEmpty,
    fetchCart,
    addItem,
    updateQuantity,
    removeItem,
    toggleSelect,
    toggleSelectAll,
    removeSelected,
    clearCart
  }
})