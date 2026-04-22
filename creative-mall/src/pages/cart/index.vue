<template>
  <view class="cart-page">
    <!-- 购物车列表 -->
    <scroll-view class="cart-list" scroll-y v-if="cartItems.length > 0">
      <CartItem
        v-for="item in cartItems"
        :key="item.id"
        :item="item"
        :selected="item.selected"
        @select="onSelectItem"
        @increase="onIncrease"
        @decrease="onDecrease"
      />
    </scroll-view>
    
    <!-- 空状态 -->
    <view class="empty-cart" v-else>
      <image src="/static/empty-cart.png" mode="aspectFit" />
      <text>购物车空空如也</text>
      <view class="go-shopping" @click="onGoShopping">去逛逛</view>
    </view>
    
    <!-- 底部结算栏 -->
    <view class="bottom-bar safe-area-bottom" v-if="cartItems.length > 0">
      <view class="select-all" @click="onSelectAll">
        <checkbox :checked="isAllSelected" />
        <text>全选</text>
      </view>
      <view class="total-info">
        <text class="total-label">合计:</text>
        <text class="total-price">¥{{ totalPrice }}</text>
      </view>
      <view class="checkout-btn" :class="{ disabled: selectedCount === 0 }" @click="onCheckout">
        结算({{ selectedCount }})
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import CartItem from '@/components/CartItem.vue'
import { getCart, addCart, updateCartQuantity, removeCartItem, toggleCartSelect, selectAllCart, clearSelectedCart } from '@/api/cart'
import { useCartStore } from '@/stores/cart'
import { storeToRefs } from 'pinia'

const cartStore = useCartStore()
const { items, totalPrice, selectedCount, isAllSelected } = storeToRefs(cartStore)
const loading = ref(false)
const editMode = ref(false)

// 加载购物车
const loadCart = async () => {
  loading.value = true
  try {
    const res = await getCart()
    // 更新本地 store
    cartStore.items = res.items.map((item: any) => ({
      id: item.id,
      productId: item.productId,
      skuId: item.skuId,
      name: item.productName,
      image: item.image,
      price: parseFloat(item.price),
      quantity: item.quantity,
      skuName: item.skuName,
      selected: item.selected,
      stock: item.stock
    }))
  } catch (e: any) {
    // 如果未登录，使用本地数据
    cartStore.init()
  } finally {
    loading.value = false
  }
}

// 选择商品
const onSelectItem = async (id: number) => {
  const item = items.value.find(i => i.id === id)
  if (item) {
    try {
      await toggleCartSelect(id, !item.selected)
      item.selected = !item.selected
    } catch {
      item.selected = !item.selected // 乐观更新
    }
  }
}

// 全选
const onSelectAll = async () => {
  const newSelected = !isAllSelected.value
  try {
    await selectAllCart(newSelected)
    items.value.forEach(i => i.selected = newSelected)
  } catch {
    items.value.forEach(i => i.selected = !newSelected)
  }
}

// 增加数量
const onIncrease = async (id: number) => {
  const item = items.value.find(i => i.id === id)
  if (item) {
    try {
      await updateCartQuantity(id, item.quantity + 1)
      item.quantity++
    } catch {
      uni.showToast({ title: '修改失败', icon: 'none' })
    }
  }
}

// 减少数量
const onDecrease = async (id: number) => {
  const item = items.value.find(i => i.id === id)
  if (item && item.quantity > 1) {
    try {
      await updateCartQuantity(id, item.quantity - 1)
      item.quantity--
    } catch {
      uni.showToast({ title: '修改失败', icon: 'none' })
    }
  }
}

// 删除商品
const onRemove = async (id: number) => {
  try {
    await removeCartItem(id)
    const index = items.value.findIndex(i => i.id === id)
    if (index > -1) items.value.splice(index, 1)
  } catch {
    uni.showToast({ title: '删除失败', icon: 'none' })
  }
}

// 编辑模式
const onEdit = () => {
  editMode.value = !editMode.value
}

// 结算
const onCheckout = () => {
  if (selectedCount.value === 0) {
    uni.showToast({ title: '请选择商品', icon: 'none' })
    return
  }
  uni.navigateTo({ url: '/pages/order/confirm' })
}

// 去购物
const onGoShopping = () => {
  uni.switchTab({ url: '/pages/index/index' })
}

onMounted(() => {
  loadCart()
})
</script>

<style lang="scss" scoped>
.cart-page {
  min-height: 100vh;
  background-color: $bg-color;
  padding-bottom: 120rpx;
  
  .cart-list {
    height: calc(100vh - 120rpx);
  }
  
  .empty-cart {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding-top: 200rpx;
    
    image {
      width: 300rpx;
      height: 300rpx;
      margin-bottom: $spacing-base;
    }
    
    text {
      font-size: $font-size-base;
      color: $text-light;
      margin-bottom: $spacing-lg;
    }
    
    .go-shopping {
      background-color: $primary-color;
      color: $text-white;
      padding: $spacing-sm $spacing-xl;
      border-radius: $radius-round;
      font-size: $font-size-base;
    }
  }
  
  .bottom-bar {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    display: flex;
    align-items: center;
    background-color: $bg-white;
    padding: $spacing-sm $spacing-base;
    box-shadow: 0 -2rpx 10rpx rgba(0, 0, 0, 0.05);
    
    .select-all {
      display: flex;
      align-items: center;
      
      text {
        margin-left: $spacing-xs;
        font-size: $font-size-base;
        color: $text-color;
      }
    }
    
    .total-info {
      flex: 1;
      text-align: right;
      margin-right: $spacing-base;
      
      .total-label {
        font-size: $font-size-base;
        color: $text-color;
      }
      
      .total-price {
        font-size: $font-size-xl;
        color: $price-color;
        font-weight: bold;
        margin-left: $spacing-xs;
      }
    }
    
    .checkout-btn {
      background-color: $primary-color;
      color: $text-white;
      padding: $spacing-sm $spacing-lg;
      border-radius: $radius-round;
      font-size: $font-size-base;
      
      &.disabled {
        opacity: 0.5;
      }
    }
  }
}
</style>
