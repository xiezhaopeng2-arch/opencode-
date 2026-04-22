// 购物车状态管理

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

// 购物车商品类型
export interface CartItem {
  id: string | number
  productId: string | number
  name: string
  image: string
  price: number
  quantity: number
  skuId?: string | number
  skuName?: string
  selected: boolean
}

const CART_STORAGE_KEY = 'cart_items'

export const useCartStore = defineStore('cart', () => {
  // 状态
  const items = ref<CartItem[]>([])
  
  // 计算属性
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
    return selectedItems.value.reduce((sum, item) => sum + item.price * item.quantity, 0)
  })
  
  const isAllSelected = computed(() => {
    return items.value.length > 0 && items.value.every(item => item.selected)
  })
  
  // 保存到本地存储
  const saveToStorage = () => {
    uni.setStorageSync(CART_STORAGE_KEY, items.value)
  }
  
  // 从本地存储加载
  const loadFromStorage = () => {
    const stored = uni.getStorageSync(CART_STORAGE_KEY)
    if (stored) {
      items.value = stored
    }
  }
  
  // 添加商品
  const addItem = (product: Omit<CartItem, 'id' | 'selected'>) => {
    const existIndex = items.value.findIndex(
      item => item.productId === product.productId && item.skuId === product.skuId
    )
    
    if (existIndex > -1) {
      items.value[existIndex].quantity += product.quantity
    } else {
      items.value.push({
        ...product,
        id: Date.now().toString(),
        selected: true
      })
    }
    
    saveToStorage()
  }
  
  // 更新数量
  const updateQuantity = (id: string | number, quantity: number) => {
    const item = items.value.find(item => item.id === id)
    if (item) {
      if (quantity <= 0) {
        removeItem(id)
      } else {
        item.quantity = quantity
        saveToStorage()
      }
    }
  }
  
  // 增加数量
  const increaseQuantity = (id: string | number) => {
    const item = items.value.find(item => item.id === id)
    if (item) {
      item.quantity++
      saveToStorage()
    }
  }
  
  // 减少数量
  const decreaseQuantity = (id: string | number) => {
    const item = items.value.find(item => item.id === id)
    if (item && item.quantity > 1) {
      item.quantity--
      saveToStorage()
    }
  }
  
  // 移除商品
  const removeItem = (id: string | number) => {
    const index = items.value.findIndex(item => item.id === id)
    if (index > -1) {
      items.value.splice(index, 1)
      saveToStorage()
    }
  }
  
  // 切换选中状态
  const toggleSelect = (id: string | number) => {
    const item = items.value.find(item => item.id === id)
    if (item) {
      item.selected = !item.selected
      saveToStorage()
    }
  }
  
  // 全选/取消全选
  const toggleSelectAll = () => {
    const newSelected = !isAllSelected.value
    items.value.forEach(item => {
      item.selected = newSelected
    })
    saveToStorage()
  }
  
  // 清空购物车
  const clearCart = () => {
    items.value = []
    saveToStorage()
  }
  
  // 清除已选商品
  const clearSelected = () => {
    items.value = items.value.filter(item => !item.selected)
    saveToStorage()
  }
  
  // 初始化
  const init = () => {
    loadFromStorage()
  }
  
  return {
    items,
    totalCount,
    selectedItems,
    selectedCount,
    totalPrice,
    isAllSelected,
    addItem,
    updateQuantity,
    increaseQuantity,
    decreaseQuantity,
    removeItem,
    toggleSelect,
    toggleSelectAll,
    clearCart,
    clearSelected,
    init
  }
})
